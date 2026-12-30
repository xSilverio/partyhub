"""Test 3: yayındaki site, gerçek Firebase, görünür Chrome. TV ve telefonların her biri ayrı pencere, ayrı cihaz gibi.

    python tests/canli/firebase_olcum.py oyun     (ayar | oyun | gorev | zorluk | bosta | kalabalik | kopma)

dort_oyuncu.py'nin adımlarını oynar ve Firebase soketinden geçen her baytı cihaz, bölüm ve veri türüne göre sayar.
Firebase indirilen veriyi faturalar: buradaki "inen" sayısı odur (TLS ve TCP payı hariç).
Yayındaki siteye karşı koşmak için PH_URL verilmez; yerel derlemeyi ölçmek için PH_URL=http://localhost:5173.
"""
import collections, json, os, sys, time

os.environ.setdefault("PH_URL", "https://xsilverio.github.io/partyhub")
from ortak import *
import ortak
from dort_oyuncu import Four, NAMES

PHONES = int(os.environ.get("PH_PHONES", "4"))
size = lambda s: len(s if isinstance(s, bytes) else s.encode("utf-8"))


class Meter:
    """Bir cihazın Firebase soketi."""

    def __init__(self, wall, name, page):
        self.wall, self.name, self.parts, self.left, self.pub = wall, name, [], 0, None
        self.base = self.patch = None; self.fresh_base = False
        page.on("websocket", self.open)

    def open(self, ws):
        if "firebase" not in ws.url:
            return
        self.wall.sockets[self.name] += 1
        ws.on("framereceived", lambda data: self.read(data))
        ws.on("framesent", lambda data: self.sent(data))

    def add(self, way, kind, n):
        self.wall.bytes[(self.wall.section, self.name, way, kind)] += n
        self.wall.frames[(self.wall.section, self.name, way, kind)] += 1

    def sent(self, data):
        kind = "komut" if '"cmd/' in data or "/cmd/" in data else "yayın" if "public/" in data else "canlılık" if "presence/" in data else "diğer"
        self.add("çıkan", kind, size(data))
        if kind == "komut" and self.name != "tv":
            self.wall.asked = time.time()

    def read(self, data):
        # Uzun iletiler önce parça sayısı, sonra parçalar olarak gelir.
        if self.left:
            self.parts.append(data); self.left -= 1
            if self.left: return
            data, self.parts = "".join(self.parts), []
        elif data.isdigit() and int(data) > 0:
            self.left = int(data); self.add("inen", "diğer", size(data))
            return
        try:
            body = json.loads(data).get("d", {}).get("b", {})
        except Exception:
            body = {}
        path = body.get("p", "") if isinstance(body, dict) else ""
        kind = next((k for p, k in (("public/", "ortak"), ("private/", "özel"), ("cmd/", "komut"), ("presence/", "canlılık")) if path.startswith(p)), "diğer")
        self.add("inen", kind, size(data))
        if kind == "ortak" and isinstance(body.get("d"), str):
            if not body["d"].startswith("{"):
                return  # TV'nin durumu: 1, 0 ya da x
            text = json.loads(body["d"])
            if isinstance(text, dict) and "view" in text:
                self.base, self.fresh_base = text, True
            elif isinstance(text, dict) and "set" in text:
                self.patch = text
            elif isinstance(text, dict):
                return self.view(text)
            else:
                return
            if self.base and self.patch and self.base["id"] == self.patch["base"]:
                self.view({**self.base["view"], **self.patch["set"]}, size(body["d"]) if not self.fresh_base else None); self.fresh_base = False

    def view(self, pub, sent=None):
        w = self.wall
        old, self.pub = self.pub, pub
        if self.name != "p1":
            return
        w.latest = pub
        if getattr(w, "asked", 0):
            w.delays.append(time.time() - w.asked); w.asked = 0
        changed = [k for k in pub if k != "at" and (old or {}).get(k) != pub[k]]
        w.pushes += 1
        w.empty += not changed
        for k, v in pub.items():
            n = size(json.dumps(v, ensure_ascii=False, separators=(",", ":")))
            if sent is None or k in self.patch["set"]:
                w.fields[k] += n
            if k in changed:
                w.fresh[k] += n


class Live(Four):
    def __init__(self, p):
        head = os.environ.get("PH_HEADLESS") == "1"
        self.browser = p.chromium.launch(channel=os.environ.get("PH_CHANNEL", "chrome") or None, headless=head, args=["--mute-audio", "--autoplay-policy=no-user-gesture-required", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--disable-features=CalculateNativeWinOcclusion"])
        self.pages, self.errors, self.dialogs, self.found, self.n = {}, [], [], {}, PHONES
        self.seen, self.done, self.texts = {}, set(), set()
        self.bytes, self.frames, self.sockets = collections.Counter(), collections.Counter(), collections.Counter()
        self.fields, self.fresh, self.delays, self.times = collections.Counter(), collections.Counter(), [], collections.OrderedDict()
        self.pushes = self.empty = 0
        self.latest, self.section, self.code = None, "açılış", ""
        self.since = time.time()

    def add(self, name, src, x, y, scale, box):
        ctx = self.browser.new_context(viewport={"width": box[0], "height": box[1]}, locale="tr-TR", is_mobile=name != "tv")
        ctx.add_init_script(RECORD)
        page = ctx.new_page()
        self.pages[name] = page
        Meter(self, name, page)
        page.on("console", lambda m: self.errors.append(f"{name}: {m.text}") if m.type in ("error", "warning") else None)
        page.on("pageerror", lambda e: self.errors.append(f"{name}: {e}"))
        page.on("dialog", self._dialog)
        if os.environ.get("PH_HEADLESS") != "1":
            cdp = ctx.new_cdp_session(page)
            i = 0 if name == "tv" else int(name[1:])
            win = cdp.send("Browser.getWindowForTarget")["windowId"]
            left, top = (0, 0) if i == 0 else (520 + (i - 1) % 4 * 260, 60 + (i - 1) // 4 * 60)
            cdp.send("Browser.setWindowBounds", {"windowId": win, "bounds": {"left": left, "top": top}})
        page.goto(URL + src, wait_until="load")

    @property
    def page(self):
        return self.pages["tv"]

    def frame(self, name):
        page = self.pages.get(name)
        return page.main_frame if page else None

    def g(self):
        return self.latest or {}

    def state(self):
        look = "()=>location.hash+[...document.querySelectorAll('button,input,select,details')].map(b=>b.className+b.disabled+(b.value||'')+(b.checked||'')+(b.open||'')+b.innerText).join()+(document.querySelector('.phone,.join,.status')||document.body).innerText.replace(/\\d+ sn|\\d+/g,'')"
        return json.dumps({k: v for k, v in self.g().items() if k != "at"}, ensure_ascii=False) + "".join(p.evaluate(look) for p in self.pages.values()) + self.page.evaluate("(document.querySelector('.react-rain')||{}).innerHTML||''")

    def say(self, text):
        now = time.time()
        self.times[self.section] = self.times.get(self.section, 0) + now - self.since
        self.section, self.since = text, now
        print(text, flush=True)

    def shot(self, name, frame=None):
        OUT.mkdir(parents=True, exist_ok=True)
        for k, page in self.pages.items():
            if frame in (None, k):
                page.screenshot(path=str(OUT / f"{name}_{k}.png"), animations="allow")

    def wait(self, ms):
        self.page.wait_for_timeout(ms)

    def idle(self):
        """Kimse bir şeye dokunmazken bir dakikada harcanan veri."""
        self.say("Bekleme odası boşta 60 sn"); self.wait(60000)
        self.start("Ben Hiç"); self.phase("answer", "score")
        self.say("Oyun açık boşta 60 sn"); self.wait(60000); self.end()

    def crowd(self):
        """12 kişi, 4 tur: kalabalıkta bir turun harcadığı veri."""
        self.say("12 kişi katılıyor")
        for i in range(5, 13):
            self.add(f"p{i}", f"/#/phone?room={self.code}&p=x", 0, 0, 1, (360, 740)); f = self.frame(f"p{i}")
            f.get_by_placeholder("Adın").fill(f"Oyuncu {i}"); f.get_by_role("button", name="Katıl").click(); f.locator(".creator").wait_for(timeout=15000)
        until(lambda: len(self.g()["players"]) == 12) or self.problem("akış takıldı", "12 kişi", str(len(self.g()["players"])))
        for i in range(5, 13):
            self.press(i, "Avantaj seç", effect=False); self.press(i, css=".perk", nth=2, effect=False); self.press(i, "Hazırım", effect=False)
        self.start("En Çok Kim"); self.phase("vote")
        for n in range(4):
            self.say(f"12 kişi, tur {n + 1}"); self.phase("vote")
            for i in range(1, 13):
                self.frame(f"p{i}").locator(".dock .choice").nth(i % 5).click()
            self.phase("reveal"); self.press(1, "GM: sonraki ▶", effect=False)
        self.end()

    def breaks(self):
        """Gerçek partide olanlar: sayfa yenileme, kopma, TV'nin kapanması, yanlış kod, aynı ad, partinin silinmesi."""
        body = lambda k: re.sub(r"\s+", " ", self.pages[k].inner_text("body"))[:150]
        took = lambda t: f"{time.time() - t:.1f} sn"
        self.start("En Çok Kim"); self.phase("vote")
        self.say("Telefon yenileme"); t = time.time(); self.pages["p2"].reload()
        ok = until(lambda: self.frame("p2").locator(".dock .choice").count(), 15000); print("  p2 geri geldi:", bool(ok), took(t)); self.choice(2, None, 0)
        until(lambda: len(self.g()["game"].get("answered") or []) == 1) or self.problem("kopma", "telefon yenileme", "yenilenen telefonun oyu sayılmadı")

        self.say("TV yenileme"); t = time.time(); self.pages["tv"].reload()
        until(lambda: self.frame("tv").locator(".board-row").count() == 4, 15000); print("  TV geri geldi:", took(t), "·", self.g()["game"]["phase"])
        self.choice(3, None, 0)
        until(lambda: len(self.g()["game"].get("answered") or []) == 2) or self.problem("kopma", "TV yenileme", "yenilenen TV oyu saymadı")

        self.say("Telefon koptu"); off = lambda: self.frame("tv").locator(".board-row.off").count(); t = time.time()
        self.pages["p4"].context.set_offline(True)
        print("  TV'de soluk:", bool(until(off, 30000)), took(t), "· telefonda:", body("p4")); self.press(4, None, ".dock .choice", effect=False); self.wait(3000); print("  kopukken dokununca:", body("p4"))
        t = time.time(); self.pages["p4"].context.set_offline(False)
        print("  geri geldi:", bool(until(lambda: not off(), 30000)), took(t)); self.wait(1500)
        self.choice(4, None, 0); until(lambda: len(self.g()["game"].get("answered") or []) == 3) or self.problem("kopma", "telefon kopması", "geri gelen telefonun oyu sayılmadı")

        self.say("TV kapandı"); url = self.pages["tv"].url; ctx = self.pages["tv"].context; self.pages["tv"].close(); until.page = self.pages["p1"]; self.pages["tv"] = self.pages["p1"]
        until.page.wait_for_timeout(4000); print("  telefonda:", body("p1")); self.choice(1, None, 0, effect=False); until.page.wait_for_timeout(6000); print("  dokunduktan sonra:", body("p1"))
        self.pages["p2"].reload(); self.pages["p2"].wait_for_timeout(4500); print("  TV kapalıyken yenilenen telefon:", body("p2"))
        t = time.time(); page = ctx.new_page(); self.pages["tv"] = page; until.page = page; Meter(self, "tv", page); page.on("dialog", self._dialog); page.goto(url)
        print("  TV yeniden açıldı, bekleyen oy işlendi:", bool(until(lambda: self.g()["game"]["phase"] == "reveal", 15000)), took(t))
        print("  yenilenen telefon oyuna döndü:", bool(until(lambda: "TV bağlı değil" not in body("p2") and "bağlanılıyor" not in body("p2"), 10000)))

        self.say("Yanlış kod ve aynı ad")
        self.add("p5", "/#/phone?room=QQQQ&p=x", 0, 0, 1, (360, 740)); f = self.frame("p5"); f.get_by_placeholder("Adın").fill("Çağla"); f.get_by_role("button", name="Katıl").click(); self.wait(3000); print("  yanlış kod:", body("p5")); m = len(self.errors); self.wait(4000); print("  sonraki 4 sn yeni hata:", len(self.errors) - m)
        if f.get_by_role("button", name="Vazgeç").count(): f.get_by_role("button", name="Vazgeç").click()
        f.get_by_placeholder("Oda kodu").fill(self.code); f.get_by_placeholder("Adın").fill("çağla"); f.get_by_role("button", name="Katıl").click(); self.wait(3000)
        print("  aynı ad:", [p["name"] for p in self.g()["players"]])

        self.say("Parti silindi"); tv = self.frame("tv"); self.menu(1, "TV"); self.press(1, "Görünsün", ".pick-row button"); self.wait(1500); tv.locator("summary", has_text="Ayarlar").click()
        self.press("tv", "Partiyi sıfırla", effect=False); self.wait(9000); print("  telefonda:", body("p2"), "| p5:", body("p5"))
        self.pages["p3"].reload(); self.wait(5000); print("  yenileyince:", body("p3"))

    def summary(self):
        self.say("bitti")
        kb = lambda n: f"{n / 1024:8.1f} KB"
        total = lambda **q: sum(n for (s, d, w, k), n in self.bytes.items() if all({"s": s, "d": d, "w": w, "k": k}[a] == b for a, b in q.items()))
        secs = sum(self.times.values())
        out = [f"\n== Firebase ölçümü · {len(self.pages) - 1} telefon + TV · {secs / 60:.1f} dk =="]
        down = total(w="inen")
        out.append(f"inen {kb(down)} ({down / 1024 / secs * 60:.1f} KB/dk) · çıkan {kb(total(w='çıkan'))}")
        for d in self.pages:
            out.append(f"  {d}: inen {kb(total(d=d, w='inen'))} · çıkan {kb(total(d=d, w='çıkan'))} · bağlantı {self.sockets[d]}")
        out.append("türe göre inen: " + ", ".join(f"{k} {kb(total(w='inen', k=k)).strip()}" for k in ("ortak", "özel", "komut", "canlılık", "diğer")))
        out.append(f"telefon başına ortak yayın: {self.pushes} · yalnızca saati değişen: {self.empty}")
        if self.delays:
            d = sorted(self.delays); out.append(f"dokunuş → ekrana dönüş: ortanca {d[len(d) // 2] * 1000:.0f} ms · en yavaş %5 {d[int(len(d) * .95)] * 1000:.0f} ms ({len(d)} ölçüm)")
        out.append("bölüm: süre, inen toplam, KB/dk")
        for s, t in self.times.items():
            n = total(s=s, w="inen"); out.append(f"  {s:34} {t:5.0f} sn {kb(n)} {n / 1024 / max(t, 1) * 60:7.1f}")
        out.append("ortak görünümün alanları: gönderilen / gerçekten değişen")
        for k, n in self.fields.most_common(14):
            out.append(f"  {k:14}{kb(n)} / {kb(self.fresh[k])}")
        text = "\n".join(out); print(text)
        (OUT / f"olcum_{self.part}.txt").write_text(text, "utf-8")

    def close(self, name):
        for k, page in self.pages.items():
            for text, how in page.evaluate("window.__yazi||{}").items():
                if RAW.search(text) and not text.startswith("http"):
                    self.problem("ham yazı (anlık)", how, text[:120])
        for e, n in collections.Counter(self.errors).items():
            self.problem("konsol", "tarayıcı", f"{n}× {e[:260]}")
        (OUT / f"{name}.json").write_text(json.dumps(self.found, ensure_ascii=False, indent=1), "utf-8")
        print(f"\n{name}: {len(self.found)} bulgu")
        for k, v in self.found.items():
            print(f" - [{v}] {k}")
        self.browser.close()


def main():
    part = sys.argv[1] if len(sys.argv) > 1 else "oyun"
    with sync_playwright() as p:
        w = Live(p); w.part = part
        OUT.mkdir(parents=True, exist_ok=True)
        steps = {"ayar": [w.open, w.tv_settings, w.creator, w.gm_menu, w.pairs, w.jukebox, w.finish], "oyun": [w.open, w.quick, w.games], "gorev": [w.open, w.quick, w.tasks], "zorluk": [w.open, w.quick, w.levels], "bosta": [w.open, w.quick, w.idle], "kalabalik": [w.open, w.quick, w.crowd], "kopma": [w.open, w.quick, w.breaks]}[part]
        for s in steps:
            until.page = w.pages.get("tv") or until.__dict__.get("page")
            if until.page is None: del until.page
            try:
                s()
            except Exception as e:
                w.problem("test durdu", s.__name__, repr(e)[:300]); w.shot(f"canli_hata_{s.__name__}")
                import traceback; traceback.print_exc()
        w.summary(); w.report(); w.close(f"canli_{part}")


if __name__ == "__main__":
    main()

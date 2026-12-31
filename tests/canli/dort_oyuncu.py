"""Test 2: 4 oyuncu; görünen her yazı düzgün mü, her tuş gerçekten basılabiliyor ve bir şey yapıyor mu?

Tuşlara fareyle basılır: üstü örtülü, ekran dışı ya da etkisiz tuş bulgu olarak yazılır.
Sonda, görülüp hiç basılmayan tuşlar listelenir.
"""
import sys
from ortak import *

NAMES = ["Tarık", "Ayşegül", "İbrahim", "Çağla"]

# Telefonda ve TV'de yazı düzeni
TEXT = r"""()=>{const out=[],R=e=>e.getBoundingClientRect(),W=innerWidth,phone=!!document.querySelector('.phone,.join');
 const name=e=>(e.innerText||e.ariaLabel||e.className).toString().trim().replace(/\s+/g,' ').slice(0,60);
 if(phone&&document.documentElement.scrollWidth>W+1)out.push('sayfa yana kayıyor: '+document.documentElement.scrollWidth);
 for(const e of document.querySelectorAll('body *')){const r=R(e);if(!r.width||!r.height||e.closest('canvas,svg,.countdown,.react-rain,.pixel-bg,video,iframe')||(e.closest('details:not([open])')&&!e.closest('summary')))continue;
  const c=getComputedStyle(e);if(c.visibility==='hidden'||c.opacity==='0')continue;
  const own=[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim());
  if(own&&(r.left<-1||r.right>W+1)&&phone&&!e.closest('.gm-tab'))out.push('ekrandan taşan yazı: '+name(e));
  if(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+2)out.push('tuştan taşan yazı: '+name(e));
  if(own&&e.closest('button')){const b=R(e.closest('button'));if(r.right>b.right+1||r.left<b.left-1||r.bottom>b.bottom+2)out.push('tuştan taşan yazı: '+name(e))}
  if(e.tagName==='BUTTON'&&!e.innerText.trim()&&!e.ariaLabel&&!e.querySelector('canvas,svg'))out.push('boş tuş: '+e.className)}
 return [...new Set(out)]}"""

BUTTONS = """()=>[...document.querySelectorAll('button,summary,select,input[type=checkbox]')].filter(b=>b.offsetParent&&!b.disabled).map(b=>(b.innerText.trim()||b.ariaLabel||b.tagName).replace(/\\s+/g,' '))"""


class Four(Wall):
    def __init__(self, p):
        super().__init__(p, 4)
        self.seen, self.done, self.texts = {}, set(), set()

    # --- okuma ---
    def norm(self, label):
        for n in NAMES:
            label = label.replace(n, "KİŞİ")
        return re.sub(r"\d+", "N", label).strip()

    def scan(self, where):
        for name in ["tv", "p1", "p2", "p3", "p4"]:
            f = self.frame(name)
            if not f:
                continue
            at = f"{where} · {name}"
            text = f.evaluate("document.body.innerText + '\\n' + [...document.querySelectorAll('[aria-label],[placeholder],[title]')].map(e=>[e.ariaLabel,e.placeholder,e.title].join('\\n')).join('\\n')")
            self.texts.update(l.strip() for l in text.split("\n") if l.strip())
            self.check_text(at, text)
            for o in f.evaluate(TEXT):
                if self.problem("yazı düzeni", at, o):
                    self.shot(re.sub(r"\W+", "_", f"4_{at}_{o}")[:90], name)
            for b in f.evaluate(BUTTONS):
                self.seen.setdefault(self.norm(b), at)

    def g(self):
        return self.page.evaluate("c=>JSON.parse(localStorage.getItem('ph:pub:'+c)||'null')", self.code)

    def phase(self, *want, ms=9000):
        ok = until(lambda: (self.g().get("game") or {}).get("phase") in want, ms)
        if not ok:
            self.problem("akış takıldı", str(want), str((self.g().get("game") or {}).get("phase")))
        self.wait(1000)
        self.scan(f"{(self.g().get('game') or {}).get('id')}/{'/'.join(want)}")
        return ok

    # --- dokunma ---
    def state(self):
        return self.page.evaluate("""c=>{const v=JSON.parse(localStorage.getItem('ph:pub:'+c)||'{}');delete v.at;
          return JSON.stringify(v)+[...document.querySelectorAll('iframe')].map(f=>{try{const d=f.contentDocument;return d.location.hash+[...d.querySelectorAll('button,input,select,details')].map(b=>b.className+b.disabled+(b.value||'')+(b.checked||'')+(b.open||'')+b.innerText).join()+(d.querySelector('.phone,.join,.status')||d.body).innerText.replace(/\\d+ sn|\\d+/g,'')+(d.querySelector('.react-rain')?.innerHTML||'')}catch{return ''}}).join()+Object.keys(localStorage).filter(k=>k.startsWith('ph:priv')).map(k=>localStorage[k]).join()}""", getattr(self, "code", ""))

    def press(self, who, label=None, css="button", nth=0, effect=True, exact=False, why=""):
        """Gerçek fare tıklaması; basılamazsa ya da ekranda hiçbir şey değişmezse bulgu."""
        name = who if isinstance(who, str) else f"p{who}"
        f = self.frame(name)
        loc = f.locator(css).filter(has_text=label) if label and not exact else f.get_by_role("button", name=label, exact=True) if label else f.locator(css)
        loc = loc.nth(nth)
        try:
            loc.wait_for(state="visible", timeout=4000)
            text = loc.evaluate("b=>(b.innerText.trim()||b.ariaLabel||b.tagName).replace(/\\s+/g,' ')")
            before, asks = self.state(), len(self.dialogs)
            loc.click(timeout=3000)
        except Exception as e:
            self.problem("tuşa basılamadı", f"{name} {why}", f"{label or css}#{nth}: {str(e).splitlines()[0][:80]} {'örtülü' if 'intercepts' in str(e) else ''}")
            self.shot(re.sub(r"\W+", "_", f"4_basilamadi_{name}_{label or css}")[:80])
            return False
        self.done.add(self.norm(text))
        if effect and not until(lambda: len(self.dialogs) > asks or self.state() != before, 3000):
            self.problem("tuş bir şey yapmıyor", name, f"{text} {why}")
        return True

    def aria(self, who, label, effect=True):
        return self.press(who, css=f'button[aria-label="{label}"]', effect=effect)

    def menu(self, i, tab=None):
        f = self.frame(f"p{i}")
        if not f.locator(".gm-panel").count():
            f.locator(".gm-tab").click(timeout=3000)
            self.done.add(self.norm(f.locator(".gm-tab").inner_text() if f.locator(".gm-tab").count() else "GM"))
            f.wait_for_selector(".gm-panel")
        if tab:
            self.press(i, tab, ".pick-tabs button", effect=False)
            self.wait(150)
            self.scan(f"menü/{tab}")

    def shut(self, i):
        if self.frame(f"p{i}").locator(".gm-panel").count():
            self.aria(i, "Menüyü kapat")

    def pick(self, i, name):
        """Menüdeki kişi karesi; zaten seçiliyse yeniden basılmaz."""
        if self.frame(f"p{i}").locator(".gm-panel .pick-people button", has_text=name).get_attribute("aria-pressed") != "true":
            self.press(i, name, ".gm-panel .pick-people button")

    def accept_ice(self):
        for i in range(1, 5):
            if self.frame(f"p{i}").locator(".popup .choice", has_text="Kabul").count():
                self.press(i, "Kabul", ".popup .choice"); self.wait(1300)
                return

    def popups(self):
        """Oyun sonu skor penceresi açıldıysa kapatılır."""
        for i in range(1, 5):
            f = self.frame(f"p{i}")
            if f.locator(".popup").count():
                self.scan("pencere")
                self.press(i, "Kapat", ".popup-actions button")

    def start(self, name):
        self.say(f"Oyun: {name}")
        self.popups()
        self.menu(1, "Oyun")
        self.press(1, name, ".pick-games button")
        until(lambda: self.g().get("game"))
        self.shut(1)

    def end(self):
        self.popups()
        self.menu(1, "Oyun")
        self.press(1, "Oyunu bitir", ".gm-panel button")
        until(lambda: not self.g().get("game"))
        self.shut(1)
        self.wait(900)
        self.scan("oyun özeti")
        self.popups()

    def choice(self, i, label=None, nth=0, **k):
        return self.press(i, label, ".dock .choice", nth, **k)

    def write(self, i, text):
        f = self.frame(f"p{i}")
        f.locator(".dock form input").fill(text)
        return self.press(i, "Gönder", ".dock form button")

    def active(self):
        g = self.g()
        name = next(p["name"] for p in g["players"] if p["id"] == g["game"]["activeId"])
        return NAMES.index(name) + 1

    # --- bölümler ---
    def open(self):
        self.code = ""
        w, h = map(int, os.environ.get("PH_TV", "1280x720").split("x"))
        self.add("tv", "/#/", 0, 0, 768 / w, (w, h))
        self.wait(1500)
        self.scan("ana sayfa")
        self.press("tv", "Telefonla katıl")
        self.wait(400); self.scan("katılma")
        self.frame("tv").evaluate("location.hash='#/'")
        self.press("tv", "Bu ekran TV")
        self.wait(400); self.scan("partiler")
        self.press("tv", "Geri")
        self.press("tv", "Bu ekran TV")
        self.press("tv", "Yeni parti")
        tv = self.frame("tv")
        tv.wait_for_selector(".code")
        self.press("tv", "Partiler / yeni parti")
        self.press("tv", css="button.party")
        tv.wait_for_selector(".code")
        self.code = tv.locator(".code").first.inner_text().strip()
        for i in range(1, 5):
            self.add(f"p{i}", f"/#/phone?room={self.code}&p=d{i}", 780 + (i - 1) * 227, 0, 0.62, (360, 740))
        for i in range(1, 5):
            f = self.frame(f"p{i}")
            f.get_by_placeholder("Adın").fill(NAMES[i - 1])
            self.press(i, "Katıl", effect=False)
            f.wait_for_selector(".creator", timeout=15000)

    def tv_settings(self):
        self.say("TV ayarları")
        for l in ("Sahne sesini kıs", "Sahne sesini aç", "Yazıları küçült", "Yazıları büyüt"):
            self.aria("tv", l)
        tv = self.frame("tv")
        for d in tv.locator("summary").all():
            d.click()
            self.done.add(self.norm(re.sub(r"\s+", " ", d.inner_text().strip())))
        self.wait(300); self.scan("TV ayarları")
        for l in ("Tablet", "Bilgisayar", "Orta", "Zor", "Ekstrem", "Hafif", "Hafif", "Orta", "Zor", "Ekstrem"):
            self.press("tv", l, ".status button")
        sel = tv.locator(".status select")
        for t in ("christmas", "halloween", "obsidian", "neon"):
            sel.select_option(t); self.wait(900); self.scan(f"tema {t}")
        self.done.add(self.norm(sel.inner_text().replace("\n", " ")))
        box = tv.locator(".status input[type=checkbox]").first
        box.click(); self.wait(300); box.click(); self.done.add("INPUT")
        self.press("tv", "Dışa aktar", ".status button", effect=False)
        for d in tv.locator("summary").all():
            d.click()

    def creator(self):
        self.say("Karakter penceresi")
        f = self.frame("p1")
        for t in range(f.locator(".creator-tabs button").count()):
            self.press(1, css=".creator-tabs button", nth=t, effect=False)
            for c in range(f.locator(".creator-chips button").count()):
                self.press(1, css=".creator-chips button", nth=c, effect=False)
                self.wait(60)
                self.scan("karakter penceresi")
                for s in range(max(1, f.locator(".creator-sets button").count())):
                    if f.locator(".creator-sets button").count():
                        self.press(1, css=".creator-sets button", nth=1 - s, effect=False)
                        self.scan("saç listesi")
                    grid = ".creator-shapes button, .creator-colors button"
                    n = f.locator(grid).count()
                    for k in {n - 1, n // 2, 1}:
                        before = f.evaluate("JSON.stringify(Object.entries(localStorage).filter(([k])=>k.startsWith('ph.draft')))")
                        on = f.locator(grid).nth(k).get_attribute("aria-pressed") == "true"
                        self.press(1, css=grid, nth=k, effect=False)
                        self.wait(40)
                        if not on and before == f.evaluate("JSON.stringify(Object.entries(localStorage).filter(([k])=>k.startsWith('ph.draft')))"):
                            self.problem("tuş bir şey yapmıyor", "karakter penceresi", f.locator(grid).nth(k).inner_text() or "renk")
                    for l in f.locator(grid).evaluate_all("bs=>bs.map(b=>(b.innerText.trim()||b.ariaLabel||b.tagName).replace(/\\s+/g,' '))"):
                        self.done.add(self.norm(l))
        self.aria(1, "Son değişikliği geri al"); self.aria(1, "Rastgele karakter")
        for i in range(1, 5):
            self.press(i, "Avantaj seç"); self.scan("avantaj")
            if i == 1:
                self.press(1, "Karakter", ".popup-actions button"); self.press(1, "Avantaj seç")
                for k in range(f.locator(".perk").count()):
                    self.press(1, css=".perk", nth=k)
            else:
                self.press(i, css=".perk", nth=i)
            self.press(i, "Hazırım")
        self.wait(1200); self.scan("bekleme odası")

    def gm_menu(self):
        self.say("GM menüsü")
        self.press(1, "Oyunu başlat", ".dock button"); until(lambda: self.g()["started"]); self.wait(900)
        self.scan("oyun bekleniyor")
        self.menu(2); self.scan("oyuncu menüsü"); self.shut(2)
        self.menu(1, "Oyun"); self.menu(1, "Ayar")
        f = self.frame("p1")
        for tab in ("Ayar", "TV"):
            self.menu(1, tab)
            for r in range(f.locator(".pick-row").count()):
                if f.locator(".pick-row").nth(r).get_attribute("aria-label") == "Ceza zorluğu": continue  # birden çok seçilir: ceza.py
                chips = f".pick-row >> nth={r} >> button"
                first = f.locator(chips).evaluate_all("bs=>bs.findIndex(b=>b.className==='on')")
                order = [k for k in range(f.locator(chips).count()) if k != first] + [first]
                for k in order:
                    self.press(1, css=chips, nth=k)
                    until(lambda: f.locator(chips).nth(k).get_attribute("aria-pressed") == "true", 2500) or self.problem("tuş bir şey yapmıyor", f"menü/{tab}", f.locator(chips).nth(k).inner_text())
        self.press(1, "Karekodu TV"); self.wait(900); self.scan("karekod açık")
        self.menu(1, "TV"); self.press(1, "Karekodu gizle"); self.wait(700)
        for d in ("Orta", "Zor", "Ekstrem", "Hafif", "Hafif", "Orta", "Zor", "Ekstrem"):
            self.press(1, d, ".band button")
        self.press(2, "Karakterim"); self.wait(200); self.scan("karakter düzenle")
        self.press(2, "Avantaj seç"); self.press(2, "Hazırım")

    def pairs(self):
        self.say("Düello ve Ice Breaker")
        self.press(1, "Düello", ".topbar button"); self.wait(200); self.scan("düello penceresi")
        self.press(1, "Kapat", ".popup-actions button")
        for end in ("Vazgeç", "Reddet", "Kabul"):
            self.press(1, "Düello", ".topbar button")
            self.press(1, "Ayşegül", ".popup .pick-people button"); self.wait(1200); self.scan("düello isteği")
            if not self.frame("p1").locator(".popup").count():
                self.press(1, "Düello", ".topbar button")
            self.press(1 if end == "Vazgeç" else 2, end, ".popup .choice"); self.wait(1200)
            if end != "Kabul":
                for i in (1, 2):
                    if self.frame(f"p{i}").locator(".popup").count(): self.press(i, "Kapat", ".popup-actions button")
        self.wait(6000); self.scan("düello seçimi")
        self.press(1, "Taş", ".popup .choice"); self.wait(700); self.scan("düello bekliyor")
        self.press(2, "Kağıt", ".popup .choice"); self.wait(1500); self.scan("düello sonucu")
        self.popups()
        self.menu(3); self.pick(3, "Çağla"); self.press(3, "Düello", ".gm-panel button.primary"); self.scan("düello ayarı")
        self.press(3, "Geri", ".gm-panel button"); self.press(3, "Düello", ".gm-panel button.primary"); self.press(3, "İsteği gönder", ".gm-panel button.primary")
        self.wait(1200); self.press(4, "Kabul", ".popup .choice"); self.wait(6000)
        self.shut(3)
        self.press(4, "Makas", ".popup .choice"); self.press(3, "Makas", ".popup .choice"); self.wait(1200); self.scan("düello berabere"); self.popups()
        # Refleks, 3 tur; istek üst menüden, seçenekler tek tek denenir
        self.press(1, "Düello", ".topbar button")
        for name in ("1 tur", "5 tur", "7 tur", "3 tur", "Refleks"): self.press(1, name, ".popup .pick-chips button", effect=False)
        self.scan("düello ayarı"); self.press(1, "Çağla", ".popup .pick-people button"); self.wait(1200)
        self.press(4, "Kabul", ".popup .choice"); self.wait(6200); self.scan("refleks hazır")
        for turn in range(3):
            for i in (1, 4):
                pad = self.frame(f"p{i}").locator("button.reflex"); pad.click(); self.wait(200)
                if turn == 1 and i == 4: pad.click(); continue  # erken dokunuş
                until(lambda: "go" in pad.get_attribute("class").split(), 6000); pad.click()
            self.wait(1000); self.scan(f"refleks {turn + 1}. tur")
        self.popups()
        # Ice Breaker
        self.menu(2); self.pick(2, "İbrahim"); self.press(2, "Ice Breaker", ".gm-panel button.primary"); self.shut(2) if self.frame("p2").locator(".gm-panel").count() else None
        self.wait(1300); self.scan("ice isteği")
        self.press(3, css=".popup .choice", nth=0); self.wait(1200)
        self.menu(2); self.pick(2, "İbrahim"); self.press(2, "Ice Breaker", ".gm-panel button.primary"); self.shut(2) if self.frame("p2").locator(".gm-panel").count() else None
        self.wait(1300); self.press(3, "Kabul", ".popup .choice"); self.wait(1500); self.scan("ice breaker")
        for i in (2, 3): self.press(i, "Sonraki soru", ".dock button"); self.wait(900)
        self.scan("ice breaker 2")
        self.menu(2); self.press(2, "sohbetini bitir", ".gm-panel button"); self.wait(900); self.shut(2)
        for m in ("Rastgele", "Az tanışanlar", "Henüz eşleşmeyenler"):
            self.menu(2); self.press(2, m, ".gm-panel button"); self.wait(1800); self.scan("ice eşleşme isteği"); self.accept_ice(); self.shut(2); self.scan("ice eşleşti")
            find = lambda: next((i for i in range(1, 5) if self.frame(f"p{i}").locator(".dock button", has_text="Bitir").count()), None)
            until(find, 6000); who = find()
            if who: self.press(who, "Bitir", ".dock button"); self.wait(900)
            else: self.problem("akış takıldı", "ice breaker", f"{m} eşleştirmedi")
        self.menu(1, "İkili")
        f = self.frame("p1")
        for m in ("Rastgele", "Az tanışanlar", "Henüz eşleşmeyenler"):
            self.menu(1, "İkili")
            until(lambda: f.locator(".gm-panel button", has_text=m).count() == 2, 6000)
            self.press(1, m, ".gm-panel button", nth=1)
            until(lambda: len(self.g()["ices"]) == 2, 6000) or self.problem("akış takıldı", "ice breaker", f"herkes: {m}")
            self.scan("ice herkes")
            if m == "Rastgele":
                self.shut(1); self.press(1, css=".how summary"); self.menu(1, "İkili")
            self.wait(900); self.menu(1, "İkili"); self.press(1, "Tüm ikilileri bitir", ".gm-panel button")
            until(lambda: not self.g()["ices"], 6000); self.wait(1000)
        self.shut(1)

    def levels(self):
        """Zorluk: iki sohbet ve grup oyunu birbirinden bağımsız; sohbetin iki kişisi de değiştirebilir."""
        self.say("Zorluk")
        LV = ("Hafif", "Orta", "Zor", "Ekstrem")
        on = lambda i, css: self.frame(f"p{i}").locator(f"{css} button[aria-pressed=true]").all_inner_texts()
        def expect(what, **want):
            read = lambda: {k: on(int(k[1]), ".ice-levels" if k[0] == "s" else ".band") for k in want}
            if not until(lambda: read() == {k: list(v) for k, v in want.items()}, 5000):
                self.problem("zorluk yanlış", what, f"beklenen {want}, görülen {read()}")
        for i, name in ((1, "Ayşegül"), (3, "Çağla")):
            self.menu(i, "İkili" if i == 1 else None); self.pick(i, name); self.press(i, "Ice Breaker", ".gm-panel button.primary"); self.shut(i)
            f = self.frame(f"p{i + 1}")
            until(lambda: f.locator(".popup .choice", has_text="Kabul").count()); self.press(i + 1, "Kabul", ".popup .choice")
        until(lambda: all(self.frame(f"p{i}").locator(".ice-levels").count() for i in range(1, 5)))
        self.scan("iki sohbet"); self.shot("4_zorluk_sohbet")
        for i in range(1, 5):
            if self.frame(f"p{i}").locator(".band").is_visible(): self.problem("zorluk yanlış", f"p{i}", "sohbette ikinci zorluk sırası görünüyor")
        self.press(1, "Zor", ".ice-levels button"); self.press(2, "Hafif", ".ice-levels button"); self.press(4, "Ekstrem", ".ice-levels button")
        expect("sohbetler ayrı", s1=["Zor"], s2=["Zor"], s3=["Hafif", "Ekstrem"], s4=["Hafif", "Ekstrem"])
        self.press(2, "Sonraki soru", ".dock button"); self.press(3, "Sonraki soru", ".dock button"); self.wait(1200)
        self.start("Ben Hiç"); self.phase("answer", "score")
        self.press(1, "Orta", ".band button")
        expect("oyun ayrı", b1=["Hafif", "Orta"], b2=["Hafif", "Orta"], s1=["Zor"], s4=["Hafif", "Ekstrem"])
        self.scan("oyun ve sohbet"); self.shot("4_zorluk_oyun")
        self.end(); self.press(1, "Bitir", ".ice-levels ~ .popup-actions button"); self.press(4, "Bitir", ".ice-levels ~ .popup-actions button"); self.wait(1200)
        expect("oyun bitince", b1=["Hafif"])
        if self.g()["ices"]: self.problem("akış takıldı", "zorluk", "sohbetler bitmedi")

    def jukebox(self):
        self.say("Jukebox")
        self.press(2, "Jukebox", ".drawer-handle"); self.wait(300); self.scan("jukebox")
        f = self.frame("p2")
        for u in ("https://youtu.be/dQw4w9WgXcQ", "https://youtu.be/9bZkp7q19f0"):
            f.locator(".drawer form input").fill(u); self.press(2, "Ekle", ".drawer form button"); self.wait(900)
        self.wait(1500); self.scan("jukebox sırası")
        if f.locator(".drawer .row.between button").count(): self.press(2, "✕", ".drawer button")
        self.press(2, "Jukebox", ".drawer-handle")
        self.press(1, "Jukebox", ".drawer-handle"); self.scan("jukebox gm")
        if self.frame("p1").locator(".drawer button", has_text="Atla").count(): self.press(1, "Atla", ".drawer button")
        self.press(1, "Jukebox", ".drawer-handle")

    def games(self):
        four = range(1, 5)
        self.start("Ben Hiç"); self.phase("answer", "score")
        if self.g()["game"]["phase"] == "score": self.choice(1); self.phase("answer")
        for r in range(6): self.press(2, css=".react-bar button", nth=r, effect=False); self.wait(1300)
        self.press(2, css=".how summary")
        self.menu(1, "Oyun"); self.press(1, "Süreyi durdur"); self.wait(900); self.scan("durduruldu"); self.press(1, "Süreyi sürdür"); self.shut(1)
        for i in four: self.choice(i, ["Yaptım", "Yapmadım"][i % 2])
        self.phase("reveal", "result")
        self.menu(1, "Oyun")
        if self.frame("p1").locator("button", has_text="Son puanı geri al").count(): self.press(1, "Son puanı geri al")
        else: self.problem("tuş yok", "GM menüsü", "Son puanı geri al görünmüyor")
        self.press(1, "Sonraki", ".gm-panel button"); self.shut(1); self.wait(900); self.end()

        self.start("En Çok Kim"); self.phase("vote")
        for i in four: self.choice(i, None, 1)
        self.phase("reveal", "result"); self.press(1, "GM: sonraki", ".dock button"); self.phase("vote"); self.end()

        self.start("Doğruluk")
        for kind in ("Doğruluk", "Cesaret", "Cesaret", "Doğruluk"):
            self.phase("choose"); a = self.active(); self.choice(a, kind)
            self.phase("perform", "partner", "score")
            if self.g()["game"]["phase"] == "score": self.choice(1, None, 1); self.phase("perform")
            if self.g()["game"]["phase"] == "partner":
                self.choice(1, None, 0); self.phase("perform")
                mate = next((i for i in four if self.frame(f"p{i}").locator(".choice", has_text="Ben yokum").count()), None)
                if mate: self.choice(mate, "Ben yokum"); self.wait(900)
                if self.g()["game"]["phase"] == "partner": self.choice(1, None, 0); self.phase("perform")
            self.choice(a, "Yaptım" if kind == "Cesaret" else None, 0 if kind == "Cesaret" else 1)
            self.phase("result"); self.press(a, "Sırayı ver", ".dock button"); self.wait(900)
        self.phase("choose"); self.press(1, "Sırayı atla", ".dock button"); self.wait(1200)
        self.choice(self.active(), "Cesaret"); self.wait(1500)
        while self.g()["game"]["phase"] in ("partner", "score"): self.choice(1); self.wait(1500)
        self.press(1, "Pas say", ".dock button"); self.wait(900); self.end()

        self.start("Beni Tanıyor"); self.phase("ask")
        for i in four: self.choice(i, None, i % 2)
        self.phase("reveal"); self.press(1, "GM: sonraki", ".dock button"); self.phase("ask")
        self.end()

        self.start("Kim Yazdı"); self.phase("write")
        for i in four: self.write(i, f"Gizli cevabım {i}: çilekli süt")
        self.phase("guess")
        for i in four:
            if self.frame(f"p{i}").locator(".dock .choice").count(): self.choice(i, None, 0)
        self.wait(900)
        if self.g()["game"]["phase"] == "guess": self.press(1, "GM: sonraki", ".dock button")
        self.phase("reveal"); self.end()

        self.start("İki Doğru"); self.phase("write")
        self.write(1, "Yanlışlıkla yazdım"); self.wait(1000); self.choice(1, "Baştan yaz"); self.wait(1000)
        for s in range(3):
            for i in four: self.write(i, f"Hayatımda {i + s * 4} kez uçağa bindim"); self.wait(300)
            self.wait(900); self.scan("iki doğru yazma")
        self.phase("guess")
        for i in four:
            if self.frame(f"p{i}").locator(".dock .choice").count(): self.choice(i, None, i % 3)
        self.phase("reveal"); self.end()

        self.start("Tabu"); self.phase("ready"); a = self.active(); self.choice(a, "Başla"); self.phase("play")
        rival = next((i for i in four if i != a and self.frame(f"p{i}").locator(".choice", has_text="Yasak").count()), None)
        self.choice(a, "Bildi"); self.wait(900); self.choice(a, "Pas"); self.wait(1200)
        self.choice(rival, "Yasak") if rival else self.problem("tuş yok", "tabu", "Rakipte Yasak! tuşu görünmedi")
        self.wait(900); self.press(1, "Turu bitir", ".dock button"); self.phase("result"); self.end()

        self.start("Aynı Dalga"); self.phase("write")
        for i in four: self.write(i, ["Elma", "Kiraz"][i % 2])
        self.phase("check"); self.choice(1, None, 0); self.wait(900); self.choice(1, "Onayla"); self.phase("reveal"); self.end()

        self.start("Sessiz Sinema"); self.phase("ready"); a = self.active()
        self.choice(a, "Değiştir"); self.wait(900); self.choice(a, "Başla"); self.phase("play")
        self.choice(a, "Kimse"); self.phase("result"); self.press(1, "GM: sonraki", ".dock button"); self.phase("ready")
        a = self.active(); self.choice(a, "Başla"); self.phase("play"); self.choice(a, None, 0); self.phase("result"); self.end()

        for mode in ("Tıpkısının", "Tipe Bak"):
            self.start(mode)
            if mode == "Tipe Bak":
                self.phase("create")
                for i in four: self.aria(i, "Rastgele karakter", effect=False); self.press(i, "Hazırım")
                self.wait(300) if self.g()["game"]["phase"] == "vote" else None
            for _ in range(5):
                self.phase("vote", "reveal")
                if self.g()["game"]["phase"] == "vote":
                    for i in four:
                        if self.g()["game"]["phase"] == "vote" and self.frame(f"p{i}").locator(".dock .choice").count(): self.choice(i, None, 0)
                    self.wait(900)
                    if self.g()["game"]["phase"] == "vote": self.press(1, "Oylamayı bitir", ".dock button")
                    self.phase("reveal")
                if not self.g().get("game"): break
                s = self.g()["game"]["steps"]
                if s["at"] == len(s["names"]) - 1: break
                self.press(1, "GM: sonraki", ".dock button"); self.wait(900)
            self.press(1, "Oyunu bitir", ".dock button") if self.g().get("game") else None; until(lambda: not self.g().get("game")); self.wait(900); self.popups()

        self.start("Vampir"); self.phase("roles")
        for i in four: self.press(i, css=".card.role", effect=False); self.wait(80)
        self.scan("vampir rolleri")
        for i in four: self.press(i, css=".card.role", effect=False)
        self.press(1, "GM: sonraki", ".dock button"); self.phase("night")
        for i in four: self.choice(i, None, 0)
        self.phase("dawn", "end", ms=33000)
        if self.g()["game"]["phase"] == "dawn":
            self.press(1, "GM: sonraki", ".dock button"); self.phase("day"); self.press(1, "GM: sonraki", ".dock button"); self.phase("vote")
            living = [i for i in four if self.frame(f"p{i}").locator(".dock .choice").count()]
            target = NAMES[living[-1] - 1]
            for i in living:
                self.choice(i, None if i == living[-1] else target, 0)
            self.phase("verdict", "night", "end")
            if self.g()["game"]["phase"] == "verdict":
                for i in living: self.choice(i, ["Onayla", "Boz"][i % 2])
                self.phase("night", "end", ms=12000)
        if self.g()["game"]["phase"] == "end": self.press(1, "Oyunu bitir", ".dock button"); self.wait(1000); self.popups()
        else: self.end()

    def finish(self):
        self.say("GM devri, çıkarma, final")
        self.menu(1, "Kişi"); self.pick(1, "İbrahim"); self.press(1, "GM yap"); self.wait(1200); self.shut(1)
        self.menu(3, "Kişi"); self.pick(3, "Tarık"); self.press(3, "GM yap"); self.wait(1200); self.shut(3)
        self.menu(1, "Kişi"); self.pick(1, "Çağla"); self.press(1, "Çıkar"); self.wait(1500); self.shut(1); self.scan("çıkarılan oyuncu")
        self.press(2, "Ayrıl", ".topbar button"); self.wait(200); self.scan("ayrılma penceresi"); self.press(2, "Kapat", ".popup-actions button")
        self.press(2, "Ayrıl", ".topbar button"); self.press(2, "Başka partiye geç"); self.wait(500); self.scan("başka parti")
        f = self.frame("p2"); f.get_by_placeholder("Oda kodu").fill(self.code); f.get_by_placeholder("Adın").fill(NAMES[1]); self.press(2, "Katıl"); self.wait(1500)
        self.menu(1, "Oyun"); self.press(1, "Partiyi bitir"); self.shut(1); self.wait(1200)
        for k in range(5):
            self.scan(f"final {k + 1}"); self.shot(f"4_final_{k + 1}", "tv")
            self.press(2, css=".react-bar button", nth=k); self.wait(1300)
            if k < 4: self.press(1, "Final: sonraki", ".dock button"); self.wait(1300)
        self.press(2, "Gece hatırasını kaydet", effect=False)
        self.menu(1, "Oyun"); self.press(1, "Yeni parti", ".gm-panel button"); self.wait(1200); self.shut(1); self.scan("yeni parti")
        self.press(3, "Ayrıl", ".topbar button"); self.press(3, "Ayrıl", ".popup-actions button"); self.wait(700); self.scan("ayrıldı")
        self.menu(1, "TV"); self.press(1, "Görünsün", ".pick-row button"); self.wait(1200)
        tv = self.frame("tv"); tv.locator("summary", has_text="Ayarlar").click()
        self.press("tv", "Partiyi sıfırla"); self.wait(1200); self.scan("parti silindi")
        self.press("tv", "Yeni parti"); tv.wait_for_selector(".code")
        self.press("tv", "Ana sayfa"); self.wait(500)

    def tasks(self):
        """Doğruluk mu Cesaret mi: bütün zorluklarda uzun tur; eşli, özel ve pas geçilen görevler dahil."""
        for d in ("Orta", "Zor", "Ekstrem"): self.press(1, d, ".band button")
        self.start("Doğruluk")
        for n in range(24):
            if not self.phase("choose"): break
            a = self.active(); self.choice(a, ["Cesaret", "Doğruluk", "Cesaret"][n % 3]); self.phase("perform", "partner", "score")
            for _ in range(3):
                ph = self.g()["game"]["phase"]
                if ph not in ("partner", "score"): break
                until(lambda: self.frame("p1").locator(".dock .choice").count()); self.choice(1, None, n % 2)
                until(lambda: self.g()["game"]["phase"] != ph, 4000)
            self.phase("perform"); self.choice(a, None, int(n % 4 == 3))
            self.phase("result"); self.press(a, "Sırayı ver", ".dock button"); self.wait(500)
        self.end()

    def report(self):
        missed = {k: v for k, v in self.seen.items() if k not in self.done}
        print(f"\nGörülen farklı tuş: {len(self.seen)}, basılan: {len(self.done)}, basılmayan: {len(missed)}")
        for k, v in missed.items():
            print(f"   basılmadı: {k[:80]}  [{v}]")
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / f"yazilar_{self.part}.txt").write_text("\n".join(sorted(self.texts)), "utf-8")
        print("Onay pencereleri:", *dict.fromkeys(self.dialogs), sep="\n   ")


def main():
    # dort_oyuncu.py [ayar|oyun|gorev|zorluk]: parçalar aynı anda çalıştırılabilir
    part = sys.argv[1] if len(sys.argv) > 1 else "hepsi"
    with sync_playwright() as p:
        w = Four(p)
        w.part = part
        until.page = w.page
        steps = [w.open]
        if part not in ("oyun", "gorev", "zorluk"): steps += [w.tv_settings, w.creator, w.gm_menu, w.pairs, w.jukebox]
        else: steps += [w.quick]
        if part == "zorluk": steps += [w.levels]
        elif part == "gorev": steps += [w.tasks]
        elif part != "ayar": steps += [w.games]
        if part not in ("oyun", "gorev", "zorluk"): steps += [w.finish]
        for s in steps:
            try:
                s()
            except Exception as e:
                w.problem("test durdu", s.__name__, repr(e)[:300]); w.shot(f"4_hata_{s.__name__}")
                import traceback; traceback.print_exc()
        w.report()
        w.close(f"dort_oyuncu_{part}")


def quick(self):
    for i in range(1, 5):
        self.press(i, "Avantaj seç", effect=False); self.press(i, css=".perk", nth=2, effect=False); self.press(i, "Hazırım", effect=False)
    self.wait(1200); self.press(1, "Oyunu başlat", ".dock button"); until(lambda: self.g()["started"]); self.wait(900)
    self.page.evaluate("localStorage.setItem('ph.intro','off')")


Four.quick = quick
if __name__ == "__main__":
    main()

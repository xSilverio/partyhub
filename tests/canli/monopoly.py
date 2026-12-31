"""Test 3: Monopoly — 4 telefon ve tam ekran TV; her aşamanın yazısı, düğmesi ve görüntüsü.

PH_SURE: oyunun kaç saniye oynatılacağı (varsayılan 40).
PH_TV: TV ölçüsü (1024x768 gibi). PH_BOLUM=son: TV yenilenip son ele atlanır; oyun kendi sonuna kadar gider. Arkada Jukebox çalar.
"""
from dort_oyuncu import *
from collections import Counter


class Monopoly(Four):
    def setup(self):
        self.open()
        for i in range(1, 5):
            self.press(i, "Avantaj seç"); self.press(i, css=".perk", nth=i); self.press(i, "Hazırım")
        self.wait(900)
        self.press(1, "Oyunu başlat", ".dock button")
        until(lambda: self.g()["started"])
        self.wait(700)

    def fits(self, where):
        """TV'de tahtanın hiçbir parçası ekrandan taşmaz; Jukebox satırı ve üst şerit hep görünür."""
        bad = self.frame("tv").evaluate("""()=>{const out=[],z=+getComputedStyle(document.documentElement).zoom||1,W=innerWidth,H=innerHeight;
          if(document.documentElement.scrollHeight>H+1||document.documentElement.scrollWidth>W+1)out.push('TV kayıyor');
          for(const s of ['.es-strip','.es-board','.es-panel','.estate > .now-bar']){const e=document.querySelector(s);if(!e){if(s!=='.es-panel')out.push('yok: '+s);continue}
            const r=e.getBoundingClientRect();if(r.left<-1||r.top<-1||r.right>W+1||r.bottom>H+1)out.push('taşıyor: '+s);if(e.scrollHeight>e.clientHeight+2)out.push('kesiliyor: '+s+' '+e.scrollHeight+'/'+e.clientHeight)}
          for(const e of document.querySelectorAll('.es-plate b,.es-plate span'))if(e.scrollWidth>e.parentElement.clientWidth+1)out.push('şeride sığmıyor: '+e.innerText);
          return out}""")
        for b in bad:
            if self.problem("TV düzeni", where, b): self.shot(f"monopoly_sorun_{len(self.found)}", "tv")

    def last_lap(self):
        """Kayıtlı oyunu son ele getirip TV'yi yeniler: kaldığı yerden sürmeli."""
        ok = self.frame("tv").evaluate("""()=>{for(const k of Object.keys(localStorage)){let v;try{v=JSON.parse(localStorage[k])}catch{continue}
          const s=v?.game?v:v?.state;if(s?.game?.id==='estate'&&s.game.data){window.top.__son=[k,()=>{s.game.data.lap=s.game.data.laps;localStorage[k]=JSON.stringify(v)}];return k}}}""")
        if not ok: return self.problem("test", "son el", "kayıt bulunamadı")
        self.page.evaluate("document.getElementById('tv').contentWindow.location.replace('about:blank')"); self.wait(500)
        self.page.evaluate("window.__son[1]()")
        self.page.evaluate("()=>{document.getElementById('tv').contentWindow.location.replace(location.origin+'/#/tv')}")
        self.press("tv", self.code, "button.party", effect=False)
        until(lambda: self.frame("tv").locator(".es-board").count(), 15000) or self.problem("akış takıldı", "TV yenilendi", "tahta geri gelmedi")
        self.wait(1500)

    def play(self, seconds, opening=True):
        if opening:
            self.start("Monopoly")
            for k in range(6):
                self.wait(850); self.shot(f"monopoly_acilis_{k}", "tv")
        phases, shots, end = Counter(), set(), time.time() + seconds
        last = None
        while time.time() < end:
            g = self.g().get("game") or {}
            key = (g.get("round"), g.get("phase"))
            if key == last: self.wait(120); continue
            heap = self.page.evaluate("performance.memory.usedJSHeapSize/1e6|0"); self.heap = max(getattr(self, 'heap', 0), heap)
            last = key; phase = g.get("phase"); phases[phase] += 1
            self.wait(600 if phase == "move" else 450)
            tag = phase + ("_" + g["kind"] if phase == "card" else "")
            if phase != "move" or shots.isdisjoint({tag}): self.fits(tag)
            if phases[phase] <= 2:
                shots.add(tag); self.shot(f"monopoly_{tag}_{phases[phase]}", "tv"); self.scan(f"monopoly/{tag}")
            if phase in ("roll", "buy", "card"):
                who = self.active()
                if phases[phase] <= 2: self.shot(f"monopoly_{tag}_{phases[phase]}_telefon", f"p{who}")
                if phase == "roll": self.choice(who, nth=0)
                elif phase == "buy": self.choice(who, "Kalsın" if phases[phase] % 4 == 0 else None, 0)
                else: self.choice(who, "Pas" if phases[phase] % 3 == 0 else "Yaptım")
            if phase == "end": break
        print("aşamalar:", dict(phases), "en çok bellek:", getattr(self, "heap", 0), "MB")
        return phases

    def run(self):
        self.setup()
        if os.environ.get("PH_BOLUM") == "son":
            self.jukebox()
            self.page.evaluate("localStorage.setItem('ph.intro','off')")
            self.start("Monopoly"); self.wait(1500); self.shot("monopoly_muzik", "tv")
            self.last_lap()
            if not self.play(75, False)["end"]: self.problem("akış takıldı", "son el", "oyun bitmedi")
            self.press(1, "Oyunu bitir", ".dock button"); until(lambda: not self.g().get("game")); self.wait(900)
            self.scan("oyun özeti"); self.shot("monopoly_son_ozet", "tv"); self.shot("monopoly_son_telefon", "p2")
            return self.close("monopoly_son")
        self.play(int(os.environ.get("PH_SURE", "40")))
        # karekod tahtanın üstünde açılıp kapanır
        self.menu(1, "TV"); self.press(1, "Karekodu TV"); self.wait(900); self.shot("monopoly_karekod", "tv")
        self.menu(1, "TV"); self.press(1, "Karekodu gizle"); self.shut(1)
        self.end()
        self.shot("monopoly_ozet", "tv"); self.shot("monopoly_ozet_telefon", "p1")
        self.close("monopoly")


if __name__ == "__main__":
    with sync_playwright() as p:
        w = Monopoly(p); until.page = w.page
        try: w.run()
        except Exception:
            w.shot("monopoly_hata"); raise

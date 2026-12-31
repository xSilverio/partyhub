"""Test 5: GM'in "Soruyu oyuncular sorsun" tuşu — altı oyunda basılır, çarpan girilir, tur sonuna kadar oynanır."""
from dort_oyuncu import *

ASK, QUEUED, ASKING = "Soruyu oyuncular sorsun", "Sıradaki soru oyunculardan", "Soruyu oyuncular soruyor"


class Ask(Four):
    def now(self):
        return self.g()["game"]

    def ask(self, want, label=ASK):
        """GM menüsünden basılır; menü kapanır ve oyun beklenen aşamaya geçer."""
        self.menu(1, "Oyun"); self.press(1, label, ".gm-panel button")
        until(lambda: (self.now()["phase"], self.now().get("ask")) == want, 4000) or self.problem("tuş", self.now()["id"], f"{want} bekleniyordu: {self.now()['phase']}, {self.now().get('ask')}")
        if self.frame("p1").locator(".gm-panel").count(): self.problem("tuş", self.now()["id"], "menü açık kaldı")
        self.wait(1100); tag = f"soru_{self.now()['id']}_{want[0]}"; self.scan(tag); self.shot(tag + "_tv", "tv"); self.shot(tag + "_tel", "p1")

    def label(self, text, disabled):
        self.menu(1, "Oyun"); b = self.frame("p1").locator(".gm-panel button", has_text=text)
        if not b.count() or b.is_disabled() != disabled: self.problem("tuş", self.now()["id"], f"“{text}” yazısı ya da kilidi yanlış")
        self.shut(1)

    def factor(self, phase):
        self.press(1, "×1.2", ".dock .choice"); until(lambda: self.now()["phase"] == phase) or self.problem("tuş", self.now()["id"], "çarpandan sonra ilerlemedi")
        self.wait(700)

    def write(self, text):
        for i in range(1, 5):
            f = self.frame(f"p{i}"); f.locator("input[name=answer]").fill(text(i)); f.locator("form button").first.click(); self.wait(150)

    def game(self, name):
        self.start(name); until(lambda: self.now()["phase"] != "roles"); self.wait(6000)  # TV açılış sahnesi bitsin
        gid = self.now()["id"]
        if self.now().get("ask") == "asking": self.menu(1, "Oyun"); self.press(1, "Sonraki", ".gm-panel button"); self.shut(1); self.wait(600)  # rastgele çıkan oyuncu sorusu atlanır, havuzdan gelir
        if gid == "nhie":
            self.press(2, css=".dock .choice"); self.wait(400); self.ask(("score", "asking")); self.label(ASKING, True); self.factor("answer")
            for i in range(1, 5): self.press(i, css=".dock .choice", nth=i % 2)
            until(lambda: self.now()["phase"] == "reveal"); self.wait(600); self.ask(("score", "asking"))
        elif gid == "most_likely":
            self.ask(("score", "asking")); self.factor("vote")
            for i in range(1, 5): self.press(i, css=".dock .choice", nth=1)
            until(lambda: self.now()["phase"] == "reveal"); self.wait(600); self.scan("en çok kim sonucu")
        elif gid == "truth_or_dare":
            self.ask(("choose", "queued")); self.label(QUEUED, False); who = 1 + NAMES.index(next(p["name"] for p in self.g()["players"] if p["id"] == self.now()["activeId"]))
            self.press(who, "Cesaret", ".dock .choice"); until(lambda: self.now()["phase"] == "score") or self.problem("tuş", gid, "oyunculara sorulmadı")
            self.wait(900); self.scan("cesaret oyunculardan"); self.shot("soru_cesaret_tv", "tv"); self.factor("perform"); self.press(who, "Yaptım", ".dock .choice")
        elif gid == "whowrote":
            self.ask(("score", "asking")); self.factor("write"); self.write(lambda i: f"cevap {i}")
            until(lambda: self.now()["phase"] == "guess"); self.wait(600); self.ask(("guess", "queued")); self.ask(("guess", "open"), QUEUED)
        elif gid == "wavelength":
            self.ask(("score", "asking")); self.factor("write"); self.write(lambda i: "elma")
            until(lambda: self.now()["phase"] == "check"); self.wait(500); self.press(1, "Onayla", ".dock .choice"); self.wait(700); self.scan("aynı dalga sonucu")
        elif gid == "know":
            self.ask(("ask", "asking"))
            for i in range(1, 5): self.press(i, "B", ".dock .choice")
            until(lambda: self.now()["phase"] == "reveal"); self.wait(700); self.scan("tanıyor musun sonucu")
        self.end()

    def run(self, games):
        self.open()
        for i in range(1, 5): self.press(i, "Avantaj seç"); self.press(i, css=".perk", nth=i); self.press(i, "Hazırım")
        self.wait(900); self.press(1, "Oyunu başlat", ".dock button"); until(lambda: self.g()["started"]); self.wait(700)
        for g in games: self.game(g)
        self.close("soru")


if __name__ == "__main__":
    PARTS = {"1": ["Ben Hiç", "En Çok Kim", "Doğruluk mu"], "2": ["Kim Yazdı", "Aynı Dalga", "Beni Tanıyor"]}
    with sync_playwright() as p:
        w = Ask(p); until.page = w.page
        try: w.run(PARTS[sys.argv[1] if len(sys.argv) > 1 else "1"])
        except Exception: w.shot("soru_hata" + "".join(sys.argv[1:])); raise

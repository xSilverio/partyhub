"""Test 4: ceza zorluğu — GM panelindeki seçici ve oyunda çıkan cezalar; her görev havuzda ve seçili zorlukta olmalı.

Bölümler ayrı ayrı çalışır: python ceza.py orta_zor | ekstrem | ekstrem_kapali
"""
from dort_oyuncu import *

POOL = json.loads((Path(__file__).parents[2] / "data" / "penalties.json").read_text("utf-8"))
NAMES_TR = {"soft": "Hafif", "medium": "Orta", "bold": "Zor", "extreme": "Ekstrem"}


class Penalty(Four):
    def levels(self, *want):
        """GM panelinden yalnızca istenen zorluklar açık kalır."""
        self.menu(1, "Ayar")
        row = '.pick-row[aria-label="Ceza zorluğu"] button'
        for turn_on in (True, False):
            for k, name in NAMES_TR.items():
                if (k in want) == turn_on and (k in self.g()["penaltyLevels"]) != turn_on:
                    self.press(1, name, row); until(lambda: (k in self.g()["penaltyLevels"]) == turn_on)
        if self.g()["penaltyLevels"] != list(want): self.problem("ceza zorluğu", str(want), str(self.g()["penaltyLevels"]))
        lit = lambda: self.frame("p1").locator(row + '[aria-pressed="true"]').all_inner_texts()
        if not until(lambda: lit() == [NAMES_TR[k] for k in want], 3000): self.problem("ceza zorluğu", str(want), f"telefonda yanan düğmeler: {lit()}")
        if bool(self.frame("p1").locator('[aria-label="Ekstremde cinsel görevler"]').count()) != ("extreme" in want): self.problem("ceza zorluğu", str(want), "cinsel görev seçimi yanlış zamanda görünüyor")

    def interval(self, tag, pools):
        """Beş soruluk Ben Hiç: 1. oyuncu hep yapmış, 4. oyuncu hiç yapmamış."""
        self.start("Ben Hiç")
        for q in range(1, 6):
            until(lambda: self.g()["game"]["round"] == q and self.g()["game"]["phase"] != "reveal", 9000)
            if self.g()["game"]["phase"] == "score": self.press(1, css=".dock .choice"); until(lambda: self.g()["game"]["phase"] == "answer"); self.wait(500)
            for i in range(1, 5): self.press(i, css=".dock .choice", nth=0 if i == 1 or (q == 1 and i < 4) else 1)
            self.wait(900)
            if q < 5: self.menu(1, "Oyun"); self.press(1, "Sonraki", ".gm-panel button"); self.shut(1); self.wait(500)
        got = self.g()["penalties"]
        print("  ", tag, [p["text"] for p in got], flush=True)
        if len(got) != 2: self.problem("ceza", tag, f"{len(got)} ceza çıktı")
        for p in got:
            if p["text"][2:] not in sum((POOL[k] for k in pools), []): self.problem("ceza", tag, "seçili zorlukta değil: " + p["text"])
        self.wait(3500)
        self.scan(f"ceza/{tag}"); self.shot(f"ceza_{tag}_tv", "tv"); self.shot(f"ceza_{tag}_tel", "p1")
        for name in ("tv", "p1", "p4"):
            if not self.frame(name).locator(".card", has_text="Ceza zamanı").count(): self.problem("ceza", f"{tag} · {name}", "ceza kartı görünmüyor")

    def run(self, part):
        self.open()
        for i in range(1, 5):
            self.press(i, "Avantaj seç"); self.press(i, css=".perk", nth=i); self.press(i, "Hazırım")
        self.wait(900); self.press(1, "Oyunu başlat", ".dock button"); until(lambda: self.g()["started"]); self.wait(700)
        self.menu(1, "Ayar"); self.press(1, "Görev", ".pick-row button")
        if part == "orta_zor": self.levels("medium", "bold")
        else: self.levels("extreme")
        if part == "ekstrem_kapali": self.press(1, "Çıkmasın", '[aria-label="Ekstremde cinsel görevler"] button')
        self.wait(300); self.scan("ceza paneli"); self.shot(f"ceza_{part}_panel", "p1"); self.shut(1)
        self.interval(part, {"orta_zor": ["medium", "bold"], "ekstrem": ["extreme", "spicy"], "ekstrem_kapali": ["extreme"]}[part])
        self.end()
        self.close(f"ceza_{part}")


if __name__ == "__main__":
    with sync_playwright() as p:
        w = Penalty(p); until.page = w.page
        try:
            w.run(sys.argv[1] if len(sys.argv) > 1 else "ekstrem")
        except Exception:
            w.shot("ceza_hata_" + "_".join(sys.argv[1:])); raise

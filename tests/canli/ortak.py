"""Görünür (headed) tarayıcı testlerinin ortak parçaları.

Bütün ekranlar tek pencerededir: gerçek uygulama, localhost üzerinde, yerel mod.
Önce sunucu açılır:  npm run dev -- --port 5174 --strictPort --mode yerel
"""
import json, os, re, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
URL = os.environ.get("PH_URL", "http://localhost:5174")
OUT = Path(os.environ.get("PH_OUT", "test-results/canli"))

# Oyuncuya hiç görünmemesi gereken yazılar: ham anahtar, boş değer, bozuk karakter.
RAW = re.compile(
    r"::|\bundefined\b|\bnull\b|\bNaN\b|\[object|\$\{|[{}]|�|Ã.|Å.|&[a-z]+;|\b[a-z]+_[a-z_]+\b"
    r"|\b(truth|dare|nhie|taboo|charades|whowrote|twotruths|wavelength|lookalike|vampire|estate|penalty|jail|luck|debt|soft|medium|bold|extreme|villager|seer|judge|mayor|funny|skip|pending|picking)\b"
)

# Bir an bile görünen her yazıyı toplar: sayfa metni, etiketler ve tuvale çizilen yazı.
RECORD = """(()=>{if(location.origin!==location.ancestorOrigins[0]&&window!==window.top)return;const all=(window.top.__yazi??={});
 const add=(s,how)=>{s=(s||'').trim();if(s&&!(s in all))all[s]=how+' '+location.hash};
 const F=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){add(String(t),'tuval');return F.call(this,t,...a)};
 const read=(n)=>{if(n.nodeType===3){if(!n.parentElement?.closest('script,style'))add(n.data,'metin');return}
  if(n.nodeType!==1||n.matches('script,style'))return;for(const k of ['aria-label','title','alt','placeholder'])add(n.getAttribute(k),k);n.childNodes.forEach(read)};
 new MutationObserver(ms=>{for(const m of ms){if(m.type==='childList')m.addedNodes.forEach(read);else read(m.target)}}).observe(document,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','alt','placeholder']})})()"""

WALL = """<!doctype html><meta charset=utf-8><title>Party Hub canlı test</title>
<style>body{margin:0;background:#15121f;overflow:hidden;color:#fff;font:14px sans-serif}
.f{position:absolute;overflow:clip;outline:1px solid #554}iframe{border:0;transform-origin:0 0;display:block}
#say{position:absolute;right:8px;bottom:4px;background:#000a;padding:4px 10px;font-size:16px}</style><div id=say></div>"""


class Wall:
    """TV solda, telefonlar yanında; `n` telefon sığacak ölçüde küçülür."""

    def __init__(self, p, n, tv=(1280, 720), phone=(360, 740), cols=8, width=1690, height=940, phones_beside=False):
        self.browser = p.chromium.launch(headless=os.environ.get("PH_HEADLESS") == "1", args=["--window-position=0,0", f"--window-size={width + 16},{height + 95}", "--autoplay-policy=no-user-gesture-required", "--mute-audio"])
        self.ctx = self.browser.new_context(viewport={"width": width, "height": height}, locale="tr-TR")
        self.ctx.add_init_script(RECORD)
        self.page = self.ctx.new_page()
        self.errors, self.dialogs, self.found, self.n = [], [], {}, n
        self.page.on("console", lambda m: self.errors.append(m.text) if m.type == "error" else None)
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.on("dialog", self._dialog)
        self.page.route("**/__duvar", lambda r: r.fulfill(content_type="text/html", body=WALL))
        self.page.goto(URL + "/__duvar")
        self.tv_size, self.phone_size, self.cols, self.beside = tv, phone, cols, phones_beside
        self.width, self.height = width, height

    def _dialog(self, d):
        self.dialogs.append(d.message)
        self.check_text("pencere", d.message)
        d.accept()

    def add(self, name, src, x, y, scale, size):
        self.page.evaluate(
            """([n,s,x,y,k,[w,h]])=>{const d=document.createElement('div');d.className='f';d.style.cssText=`left:${x}px;top:${y}px;width:${w*k}px;height:${h*k}px`;
            const f=document.createElement('iframe');f.name=f.id=n;f.src=s;f.style.cssText=`width:${w}px;height:${h}px;transform:scale(${k})`;d.append(f);document.body.append(d)}""",
            [name, src, x, y, scale, list(size)],
        )
        # Bilgisayar yoğunken pencere hemen oluşmayabilir.
        until(lambda: self.page.frame(name=name), 15000)

    def frame(self, name):
        return self.page.frame(name=name)

    def say(self, text):
        print(text, flush=True)
        self.page.evaluate("t=>{document.getElementById('say').textContent=t}", text)

    def problem(self, kind, where, detail):
        key = f"{kind} | {detail}"
        if key not in self.found:
            self.found[key] = where
            print(f"  !! {kind} [{where}] {detail}", flush=True)
            return True
        return False

    def check_text(self, where, text):
        for m in RAW.finditer(text):
            line = next((l for l in text.split("\n") if m.group(0) in l), m.group(0))
            self.problem("ham yazı", where, line.strip()[:120])

    def shot(self, name, frame=None):
        OUT.mkdir(parents=True, exist_ok=True)
        target = self.page.locator(f"#{frame}") if frame else self.page
        target.screenshot(path=str(OUT / f"{name}.png"), animations="allow")

    def wait(self, ms):
        self.page.wait_for_timeout(ms)

    def close(self, name):
        flashed = self.page.evaluate("window.__yazi||{}")
        for text, how in flashed.items():
            if RAW.search(text) and not text.startswith("http"):
                self.problem("ham yazı (anlık)", how, text[:120])
        print(f"Bir an bile görünen {len(flashed)} farklı yazı tarandı.")
        if self.errors:
            for e in dict.fromkeys(self.errors):
                self.problem("konsol hatası", "tarayıcı", e[:300])
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / f"{name}.json").write_text(json.dumps(self.found, ensure_ascii=False, indent=1), "utf-8")
        print(f"\n{name}: {len(self.found)} bulgu")
        for k, v in self.found.items():
            print(f" - [{v}] {k}")
        self.browser.close()


def until(fn, ms=8000, step=0.1):
    end = time.time() + ms / 1000
    while time.time() < end:
        v = fn()
        if v:
            return v
        time.sleep(step) if not hasattr(until, "page") else until.page.wait_for_timeout(int(step * 1000))
    return fn()

"""Test 1: 16, 12 ve 8 oyuncuyla her oyunun TV sahnesi; en uç karakterler sığıyor mu, üst üste biniyor mu?"""
import json, sys
from ortak import *

NAMES = ["Abdurrahman Çağlayan", "Ayşe", "Muhammed Mustafa Gü", "İrem", "Şükrü Ğ. Öztürkoğlu", "Ece", "Can", "Zeynep Sultan Yıldız", "Bora", "Derya", "Fatmanur Hacıosmanlı", "Kaan", "Lale", "Mert", "Nil", "Oğuzhan Büyükkarakaş"]

# Kimin hangi uç parçaları taşıdığı; kalan seçenekler oyuncuya göre değişir.
PICK = """async ([n])=>{const A=await import('/src/avatar.ts');const O=A.OPTIONS;const out=[];
for(let i=0;i<n;i++){out.push(A.encodeAvatar(O.map((o,r)=>{const plain=o.values.map((v,k)=>k).filter(k=>!o.values[k].silly);return plain[(i*(r%5+3)+r*7+(o.key==='hair'?i*5:0))%plain.length]})))}
return out}"""

LAYOUT = r"""()=>{
 const out=[],R=e=>e.getBoundingClientRect(),box=document.querySelector('.stage'),sc=document.querySelector('.stage-scroll');
 if(!box||!sc)return {out:['sahne yok'],over:0};
 const b=R(box),name=e=>(e.innerText||e.className||e.tagName).toString().trim().replace(/\s+/g,' ').slice(0,40);
 const over=sc.scrollHeight-sc.clientHeight;
 const seen=e=>{const r=R(e);return r.width>0&&r.height>0};
 const figs=[...document.querySelectorAll('.stage .cast-one,.stage .faces figure,.stage .roster figure,.stage .mirror figure,.stage .podium .step')].filter(seen);
 for(const f of figs){const r=R(f);if(r.left<b.left-1||r.right>b.right+1)out.push('yandan taşan karakter: '+name(f))}
 for(let i=0;i<figs.length;i++)for(let j=i+1;j<figs.length;j++){if(figs[i].contains(figs[j])||figs[j].contains(figs[i]))continue;const p=R(figs[i].querySelector('canvas')||figs[i]),q=R(figs[j].querySelector('canvas')||figs[j]);
  const w=Math.min(p.right,q.right)-Math.max(p.left,q.left),h=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top);if(w>p.width*.12&&h>p.height*.12)out.push('üst üste binen karakterler: '+name(figs[i])+' / '+name(figs[j]))}
 // yazı üst üste: karakter adı başka bir adın ya da komşu karakterin üstünde mi
 const caps=[...document.querySelectorAll('.stage figcaption')].filter(seen);
 for(let i=0;i<caps.length;i++)for(let j=i+1;j<caps.length;j++){const p=R(caps[i]),q=R(caps[j]);const w=Math.min(p.right,q.right)-Math.max(p.left,q.left),h=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top);if(w>3&&h>3)out.push('üst üste binen adlar: '+name(caps[i])+' / '+name(caps[j]))}
 for(const e of document.querySelectorAll('.stage *,.status *')){if(!seen(e)||e.closest('canvas,svg,.countdown'))continue;const own=[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim());if(!own)continue;const r=R(e),s=e.closest('.status')?R(document.querySelector('.status')):b;
  if(r.right>s.right+2||r.left<s.left-2)out.push('yandan taşan yazı: '+name(e));
  const c=getComputedStyle(e);if(c.overflowX!=='visible'&&e.scrollWidth>e.clientWidth+1&&c.display!=='inline')out.push('kesilen yazı: '+name(e))}
 const st=document.querySelector('.status');if(st&&st.scrollHeight-st.clientHeight>2)out.push('durum sütunu taşıyor: '+(st.scrollHeight-st.clientHeight)+'px');
 const cv=[...document.querySelectorAll('.stage canvas.avatar')].filter(seen).filter(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=3;i<d.length;i+=4)if(d[i])return false;return true});
 if(cv.length)out.push('boş çizilen karakter: '+cv.length);
 const fig=document.querySelector('.stage-inner')?.style.getPropertyValue('--fig'),small=Math.min(...figs.map(f=>R(f.querySelector('canvas')||f).height/(R(document.querySelector('.tv')).height/720)));
 return {out:[...new Set(out)],over,zoomH:sc.clientHeight,fig,small:Math.round(small),n:figs.length}}"""

# 1920x1080 ve 4K, 1280x720 ile aynı orandadır: arayüz tümüyle büyür, düzen değişmez.
SIZES = {"1280x720": (1280, 720), "1024x768": (1024, 768)}


class Party(Wall):
    def __init__(self, p, n):
        super().__init__(p, n, width=1690, height=930)
        k = 1
        self.ids = list(range(1, n + 1))
        self.log = []

    def open(self):
        w = self
        w.add("tv", "/#/tv?p=k", 0, 0, 0.92, (1280, 720))
        tv = w.frame("tv") or until(lambda: w.frame("tv"))
        tv.get_by_role("button", name="Yeni parti").click()
        tv.wait_for_selector(".code")
        w.code = tv.locator(".code").first.inner_text().strip()
        codes = w.page.evaluate("(a)=>import('/src/avatar.ts').then(()=>(" + PICK + ")(a))", [len(w.ids)])
        k = 0.29
        for i in w.ids:
            c, r = (i - 1) % 4, (i - 1) // 4
            w.add(f"p{i}", f"/#/phone?room={w.code}&p=k{i}", 1185 + c * 122, r * 220, k, (360, 740))
        for i in w.ids:
            f = w.frame(f"p{i}")
            f.get_by_placeholder("Adın").fill(NAMES[i - 1])
            f.get_by_role("button", name="Katıl").click()
            f.wait_for_selector(".creator", timeout=15000)
            # Karakter taslağı uygulamanın kendi kaydına yazılır, sayfa yenilenince oluşturucu oradan sürdürür.
            f.evaluate("""async([c,s])=>{const {playerIdFor}=await import('/src/net/ids.ts');const t=JSON.parse(localStorage.getItem('ph.session.'+s)||localStorage.getItem('ph.session:'+s)||Object.entries(localStorage).find(([k])=>k.startsWith('ph.session')&&k.endsWith(s))[1]).sessionToken;
              localStorage.setItem('ph.draft.'+await playerIdFor(t),c+'|open');location.reload()}""", [codes[i - 1], f"k{i}"])
        for i in w.ids:
            f = w.frame(f"p{i}")
            f.wait_for_selector(".creator button.primary", timeout=15000)
            w.wait(80)
            f.get_by_role("button", name="Avantaj seç").click()
            f.get_by_role("button", name="Hazırım").click()
        until(lambda: tv.evaluate("document.body.innerText.includes('%d/%d oyuncu hazır')" % (len(w.ids), len(w.ids))))

    def tap(self, i, text=None, css="button", nth=0):
        """Kalabalıkta hız için doğrudan tıklanır; tuşların gerçekten basılabilirliği 4 kişilik testte."""
        return self.frame(f"p{i}").evaluate(
            "([c,t,n])=>{const b=[...document.querySelectorAll(c)].filter(b=>!b.disabled&&b.offsetParent&&(!t||(b.innerText+' '+(b.ariaLabel||'')).includes(t)))[n];if(!b)return false;b.click();return true}",
            [css, text, nth])

    def everyone(self, pick):
        """Yeni soru bütün telefonlara ulaşınca herkes `pick(i)` sıradaki şıkka dokunur."""
        can = lambda i: self.frame(f"p{i}").evaluate("!!document.querySelector('.dock .choice')")
        until(lambda: sum(map(can, self.ids)) >= len(self.ids) - 2, 3000)
        press = lambda i: self.tap(i, None, ".dock .choice", pick(i)) or self.tap(i, None, ".dock .choice", 0)
        late = [i for i in self.ids if not press(i)]
        # Soru bazı telefonlara geç ulaşabilir; hedef oyuncu gibi hiç şıkkı olmayanlar da burada kalır.
        self.wait(1200)
        for i in late:
            press(i)

    def type(self, i, text):
        until(lambda: self.frame(f"p{i}").evaluate("!!document.querySelector('.dock form')"), 3000)
        return self.frame(f"p{i}").evaluate("t=>{const f=document.querySelector('.dock form');if(!f)return false;f.answer.value=t;f.requestSubmit();return true}", text)

    def g(self):
        v = self.page.evaluate("c=>JSON.parse(localStorage.getItem('ph:pub:'+c)||'null')", self.code)
        return v

    def phase(self, *want, ms=9000):
        ok = until(lambda: (self.g().get("game") or {}).get("phase") in want, ms)
        if not ok:
            self.problem("akış takıldı", str(want), str((self.g().get("game") or {}).get("phase")))
        self.wait(350)
        return ok

    def look(self, label, sizes=("1280x720", "1024x768")):
        tv = self.frame("tv")
        for s in sizes:
            w, h = SIZES[s]
            self.page.evaluate("([w,h])=>{const f=document.getElementById('tv');f.style.width=w+'px';f.style.height=h+'px';f.style.transform=`scale(${Math.min(1178/w,880/h)})`;f.parentNode.style.width='1180px';f.parentNode.style.height='890px'}", [w, h])
            self.wait(420)
            r = tv.evaluate(LAYOUT)
            who = f"{len(self.ids)} kişi · {label} · {s}"
            for o in r["out"]:
                self.problem("düzen", who, o)
            if r["over"] > 2:
                self.problem("aşağı taşma", who, f"{label}: {r['over']}px (görünen {r.get('zoomH')}px)")
            self.log.append((who, r))
            print(f"   {who}: karakter {r.get('n')}, en küçüğü {r.get('small')}px, ölçek {r.get('fig')}, taşma {r['over']}", flush=True)
            if s == sizes[0] or r["out"] or r["over"] > 2:
                self.shot(re.sub(r"\W+", "_", who), "tv")
        self.check_text(label, tv.evaluate("document.querySelector('.tv').innerText"))
        self.page.evaluate("()=>{const f=document.getElementById('tv');f.style.width='1280px';f.style.height='720px';f.style.transform='scale(.92)'}")

    def start(self, name):
        self.say(f"{len(self.ids)} kişi: {name}")
        self.menu("🎮", "Oyun")
        until(lambda: self.tap(1, name, ".pick-games button"))
        until(lambda: self.g().get("game"))
        self.tap(1, "Menüyü kapat")
        self.wait(500)

    def menu(self, icon, tab):
        f = self.frame("p1")
        if not f.evaluate("!!document.querySelector('.gm-panel')"):
            f.evaluate("""()=>{const t=document.querySelector('.gm-tab');t.setPointerCapture=()=>{};for(const n of ['pointerdown','pointerup'])t.dispatchEvent(new PointerEvent(n,{bubbles:true,pointerId:1,clientX:300,clientY:300}))}""")
            self.wait(80)
        self.tap(1, tab, ".pick-tabs button")
        self.wait(60)

    def end(self):
        self.menu("🎮", "Oyun")
        if not self.tap(1, "Oyunu bitir", ".gm-panel button"):
            self.problem("tuş", "GM", "Oyunu bitir bulunamadı")
        until(lambda: not self.g().get("game"))
        self.tap(1, "Menüyü kapat")
        self.wait(300)

    def nxt(self):
        self.menu("🎮", "Oyun")
        self.tap(1, "Sonraki", ".gm-panel button")
        self.tap(1, "Menüyü kapat")
        self.wait(300)


def play(w, full, part, parts):
    look = w.look
    ids = w.ids
    name_of = {p["id"]: p["name"] for p in w.g()["players"]}
    phone = {NAMES[i - 1]: i for i in ids}
    active = lambda: phone[name_of[w.g()["game"]["activeId"]]]
    look("Oyun seçimi bekleniyor")

    def nhie():
        w.start("Ben Hiç"); w.phase("answer", "score")
        if w.g()["game"]["phase"] == "score": w.tap(1, None, ".dock .choice", 0)
        w.phase("answer"); look("Ben Hiç: cevap")
        w.everyone(lambda i: i % 2)
        w.phase("reveal", "result"); look("Ben Hiç: sonuç"); w.end(); look("Oyun özeti")

    def most():
        w.start("En Çok Kim"); w.phase("vote"); look("En Çok Kim: oylama")
        w.everyone(lambda i: i % 3)
        w.phase("reveal", "result"); look("En Çok Kim: 3 kişi birinci")
        w.nxt(); w.phase("vote")
        w.everyone(lambda i: i - 1)
        w.phase("reveal", "result"); look("En Çok Kim: herkese birer oy"); w.end()

    def tod():
        w.start("Doğruluk"); w.phase("choose"); look("Doğruluk mu Cesaret mi: seçim")
        w.tap(active(), "Cesaret", ".dock .choice"); w.phase("perform", "partner", "score")
        if w.g()["game"]["phase"] == "partner": look("Doğruluk mu Cesaret mi: eş seçimi"); w.tap(1, None, ".dock .choice", 2)
        if w.g()["game"]["phase"] == "score": w.tap(1, None, ".dock .choice", 0)
        w.phase("perform"); look("Doğruluk mu Cesaret mi: görev")
        w.tap(active(), "Yaptım", ".dock .choice"); w.phase("result"); look("Doğruluk mu Cesaret mi: sonuç"); w.end()

    def know():
        w.start("Beni Tanıyor"); w.phase("ask"); look("Beni Tanıyor musun: soru")
        w.everyone(lambda i: i % 2)
        w.phase("reveal"); look("Beni Tanıyor musun: cevap")
        if full:
            # Sorular kişi sayısıyla çoğalır; tabloyu görmek için kayıtlı partide yalnızca bu soru bırakılır (TV yenilenince oradan sürer).
            w.frame("tv").evaluate("""c=>{const k='ph.party.'+c,p=JSON.parse(localStorage.getItem(k)),d=p.state.game.data;d.turns=d.turns.slice(0,d.at+1);window.addEventListener('pagehide',()=>localStorage.setItem(k,JSON.stringify(p)));location.reload()}""", w.code)
            w.wait(1500); w.nxt(); w.phase("result"); look("Beni Tanıyor musun: tablo")
        w.end()

    def who():
        w.start("Kim Yazdı"); w.phase("write"); look("Kim Yazdı: yazma")
        for i in ids: w.type(i, f"Çok gizli bir cevap yazıyorum, numaram {i}")
        w.phase("guess"); look("Kim Yazdı: tahmin")
        w.everyone(lambda i: i % 3)
        w.wait(900)
        if w.g()["game"]["phase"] == "guess": w.nxt()
        w.phase("reveal"); look("Kim Yazdı: sonuç"); w.end()

    def two():
        w.start("İki Doğru"); w.phase("write"); look("İki Doğru Bir Yalan: yazma")
        for s in range(3):
            for i in ids: w.type(i, f"Ben {i} numarayım ve {s + 3} kez yurt dışına çıktım")
            w.wait(900)
        w.phase("guess"); look("İki Doğru Bir Yalan: tahmin")
        w.everyone(lambda i: i % 3)
        w.phase("reveal"); look("İki Doğru Bir Yalan: sonuç"); w.end()

    def taboo():
        w.start("Tabu"); w.phase("ready"); look("Tabu: hazırlık")
        w.tap(active(), "Başla", ".dock .choice"); w.phase("play"); look("Tabu: anlatım")
        for _ in range(4): w.tap(active(), "Bildi", ".dock .choice"); w.wait(500)
        w.nxt(); w.phase("result"); look("Tabu: sonuç"); w.end()

    def wave():
        w.start("Aynı Dalga"); w.phase("write"); look("Aynı Dalga: yazma")
        for i in ids: w.type(i, ["Elma", "Armut", "Karpuz"][i % 3])
        w.phase("check"); look("Aynı Dalga: kontrol")
        w.tap(1, "Onayla", ".dock .choice"); w.phase("reveal"); look("Aynı Dalga: sonuç"); w.end()

    def charades():
        w.start("Sessiz Sinema"); w.phase("ready"); look("Sessiz Sinema: hazırlık")
        w.tap(active(), "Başla", ".dock .choice"); w.phase("play"); look("Sessiz Sinema: oyun")
        w.tap(active(), None, ".dock .choice", 1); w.phase("result"); look("Sessiz Sinema: sonuç"); w.end()

    def mirror():
        for mode in ("Tıpkısının", "Tipe Bak"):
            w.start(mode)
            if mode == "Tipe Bak":
                w.phase("create"); look("Tipe Bak: yapım")
                for i in ids:
                    for _ in range(2): w.tap(i, "Rastgele")
                w.wait(200)
                for i in ids: w.tap(i, "Hazırım")
            step = 0
            while w.g().get("game") and step < 6:
                w.phase("vote", "reveal")
                g = w.g()["game"]
                if g["phase"] == "vote":
                    look(f"{mode}: {g['title']} oylaması")
                    w.everyone(lambda i: i % 2)
                    w.phase("reveal", ms=5000)
                g = w.g()["game"]
                look(f"{mode}: {g['title']} sonucu")
                step += 1
                if g["steps"]["at"] == len(g["steps"]["names"]) - 1: break
                w.nxt()
            w.end()

    def vampire():
        w.start("Vampir"); w.phase("roles"); look("Vampir Köylü: roller")
        w.nxt(); w.phase("night"); look("Vampir Köylü: gece")
        w.everyone(lambda i: 1)
        w.phase("dawn", ms=34000); look("Vampir Köylü: sabah")
        w.nxt(); w.phase("day"); look("Vampir Köylü: tartışma")
        w.nxt(); w.phase("vote"); look("Vampir Köylü: oylama")
        alive = [i for i in ids if w.frame(f"p{i}").evaluate("!!document.querySelector('.dock .choice')")]
        target = w.frame(f"p{alive[0]}").evaluate("document.querySelectorAll('.dock .choice')[0].innerText.trim()")
        for i in alive:
            if not w.tap(i, target, ".dock .choice"): w.tap(i, None, ".dock .choice", 0)
        if w.phase("verdict", ms=5000): look("Vampir Köylü: karar anı")
        w.end()

    games = [nhie, most, tod, know, who, two, taboo, wave, charades, mirror, vampire]
    for run in games[part::parts]:
        run()


def main():
    # kalabalik.py 16 0/3 : 16 kişi, oyunların üçte biri (parçalar aynı anda çalıştırılabilir)
    counts = [int(sys.argv[1])] if len(sys.argv) > 1 else [16, 12, 8]
    part, parts = map(int, sys.argv[2].split("/")) if len(sys.argv) > 2 else (0, 1)
    with sync_playwright() as p:
        for n in counts:
            w = Party(p, n)
            until.page = w.page
            try:
                w.say(f"{n} oyuncu katılıyor")
                w.open()
                w.look("Bekleme odası")
                w.tap(1, "Oyunu başlat"); until(lambda: w.g().get("started"))
                w.menu("", "TV"); w.tap(1, "Kapalı", ".gm-panel .pick-row:nth-of-type(4) button"); w.wait(700); w.tap(1, "Menüyü kapat")
                w.frame("tv").evaluate("localStorage.setItem('ph.intro','off')")
                w.menu("", "Ayar"); w.tap(1, "Kapalı", ".gm-panel button"); w.wait(500); w.tap(1, "Menüyü kapat")
                play(w, n == 16, part, parts)
                w.menu("", "Oyun"); w.tap(1, "Partiyi bitir", ".gm-panel button"); w.tap(1, "Menüyü kapat")
                until(lambda: w.g().get("final"))
                for name in ("Özet", "Düello", "Zaman çizgisi", "Ödüller", "Podyum"):
                    w.wait(500); w.look(f"Final: {name}", ("1280x720",)); w.tap(1, "Final: sonraki")
            except Exception as e:
                w.problem("test durdu", "betik", repr(e)[:400]); w.shot(f"hata_{n}")
                import traceback; traceback.print_exc()
            w.close(f"kalabalik_{n}_{part}")


main()

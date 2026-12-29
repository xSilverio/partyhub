# Kart, TV oyun akışı ve açılış sahnesi planı

Mevcut dosyalara dokunulmadan önce çıkarıldı. Motor kuralları, komutlar, puanlar, soru verisi ve oyun kimlikleri (ID) değişmez.

## 1. Bileşen planı

| Parça | Dosya | Görevi |
|---|---|---|
| Oyun kimlik kartları | `src/games.ts` | Ad, kısa ad, simge ve kural özeti için tek kaynak |
| Kart iskeleti | `src/ui/cards/frame.tsx` | Üst: oyun adı + zorluk/süre/tur. Orta: odak alanı. Alt: kural ya da gizlilik notu |
| Tabu kartı | `src/ui/cards/taboo.tsx` | Hedef kelime + yasaklı kelimeler |
| Oyun gövdeleri | `src/ui/cards/body.tsx` | Her oyunun odak alanı (telefon ve TV ortak) |
| TV oyun akışı | `src/ui/flow.tsx`, `src/ui/flow-moves.ts` | Son hamle büyük, öncekiler küçük |
| Açılış sahneleri | `src/ui/scenes/pixel/*.ts` | Ortak sahneyi kullanan 6 oyuna kendi sahnesi |
| Oyun akışı | `src/ui/flow-moves.ts`, `src/ui/flow.tsx` | TV'de son hamle büyük, öncekiler tek satır |
| Önizleme | `#/sahne` | Açılış sahnelerini ve arka planları oyun kurmadan gösterir |

Telefona giden görünüme yalnızca isteğe bağlı alanlar eklenir; eski alanlar durur. Yeni alanlar ya zaten herkese açık olan bilgiyi ayrı taşır (Doğruluk/Cesaret türü, sorunun kimin hakkında olduğu) ya da kartı zaten gören oyuncunun özel görünümüne gider.

## 2. Tabu kartı taslağı

```
┌──────────────────────────────┐
│ ⛔ TABU            ⏱ 42  Zor │  üst: oyun, süre, zorluk rozeti
├──────────────────────────────┤
│          ANLAT               │
│     Kabin memuru             │  açık zemin, koyu yazı, tek satıra sığdırılır
├──────────────────────────────┤
│ ⛔ YASAKLI KELİMELER         │  kırmızı çerçeveli ayrı blok
│ [✖ uçak]  [✖ hostes]         │
│ [✖ servis] [✖ kemer]         │
│ [✖ üniforma]                 │
├──────────────────────────────┤
│ 🔒 Kartı takımına gösterme   │
└──────────────────────────────┘
  [   ⏭ Pas   ] [  ✔ Bildi    ]   ekranın altında, başparmak hizasında
```

- Kart kendi renklerini taşır (açık kâğıt + koyu mürekkep, koyu kırmızı + beyaz). Bu yüzden kontrast temaya bağlı değildir. Projede açık tema yok; ileride eklenirse kart yine okunur.
- Rakip takım aynı kartı görür, yalnızca başlık "DİNLE" ve düğme "Yasak!" olur.

## 3. TV oyun akışı yerleşimi

```
┌───────────── 2/3 sahne ─────────────┐┌── 1/3 durum ──┐
│  Oyun kartı (soru, süre, sonuç)     ││ Oyuncu panosu │
│                                     ││               │
├─────────────────────────────────────┤│               │
│ SON HAMLE  [simge] büyük, 2 satır   ││               │
│ önceki · önceki  küçük, tek satır   ││               │
└─────────────────────────────────────┘└───────────────┘
```

Tespit (1280×720 tasarım ölçüsünde, en küçük yazılar):

| Yer | Şimdi | Hedef |
|---|---|---|
| "Beni Tanıyor musun?" sonuç tablosu | ~13-15 px | en az 20 px |
| Tur sonucu kutuları (`.reveal`) | ~15 px | en az 20 px |
| Süren düello / Ice Breaker satırları | ~14 px | en az 20 px |
| 11+ oyuncuda pano | ~16 px | en az 18 px |
| Oyun adı, tur, "x/y cevapladı" | 17 px | en az 20 px |

- Akış yalnızca herkese açık görünümden üretilir; TV'ye rol, yazar ya da kart bilgisi ulaşmaz.
- Uzun kayıt: son hamle 2 satırda, eskiler tek satırda kısalır. Sonuç ekranında şerit küçülür.
- Ekran 1280×720'de tasarlanıp tümüyle ölçeklendiği için 4K'da oran korunur.

## 4. Açılış sahneleri

| Oyun | Durum | Karar |
|---|---|---|
| Tabu, Sessiz Sinema, Kim Yazdı?, Aynı Dalga, Tıpkısının Aynısı, İki Doğru Bir Yalan | Altısı da aynı sahne: iki simge çarpışır, cam kırılır | Her birine kendi sahnesi |
| Vampir Köylü | Kendine özgü, gece-gündüz geçişi yok | Başına gün batımı eklenir |
| Düello | İki kılıç çarpışır; başlık eski adla "1V1" | Başlık düzelir, "VS" eklenir |
| Ice Breaker, Ben Hiç, Doğruluk mu Cesaret mi, En Çok Kim, Beni Tanıyor musun | Kendine özgü | Kalır |

Yeni sahneler mevcut seslerle uyumlu olsun diye aynı zamanlamayı korur (vuruş 1,4 sn, geçiş 2,8 sn, toplam 4,3 sn).
`prefers-reduced-motion` açıksa sahne oynamaz; başlıklı tek kare kısa süre görünür.

## 5. Eski / yeni isimler

| ID (değişmez) | Güncel ad | Eski ad | Eski adın kaldığı yer |
|---|---|---|---|
| `duel` | Düello | 1v1 | Açılış başlığı, kod açıklamaları |
| `lookalike` | Tıpkısının Aynısı | Kim Kendine Benziyor? | Açılış başlığı, kod açıklamaları |

Diğer oyunların adı değişmemiş. Adlar ayrıca süre ayarları, avantaj açıklamaları, ödüller ve olay kayıtlarında elle yazılı; hepsi `src/games.ts` dosyasından beslenecek.

## 6. Taşma ve hareket notları

- Hedef kelime uzunluğa göre küçülür; en küçük boyda da sığmazsa iki satıra iner.
- Telefon denemesi: 320×568, 375×812, 430×932. TV denemesi: 1280×720, 1920×1080, 3840×2160, 1024×768.
- Sahneler saniyede 15 kare, 320×180 tuvalde çizilir.

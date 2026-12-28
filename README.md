# Party Hub

TV + telefonlarla oynanan parti oyunları. Statik site (GitHub Pages) + Supabase senkronu.

## Geliştirme

```
npm install
npm run dev
npm run check   # tip kontrolü, testler, build
```

Supabase ayarı yoksa **yerel mod** çalışır: TV ve telefonlar aynı tarayıcının sekmeleridir.
Birden çok oyuncu için adrese `p` ekleyin: `#/phone?room=KOD&p=1`, `&p=2`…

## Yayına alma

1. Supabase projesi açın, `supabase/schema.sql` dosyasını SQL Editor'de çalıştırın.
2. GitHub deposunda Actions değişkenlerine `VITE_SUPABASE_URL` ve `VITE_SUPABASE_ANON_KEY` ekleyin
   (yerelde `.env.local`, örnek: `.env.example`). `service_role` anahtarını **asla** kullanmayın.
3. Pages > Source = GitHub Actions; `main` dalına birleştirince yayınlanır.

## İsteğe bağlı

- **Gemini:** anahtar TV > Ayarlar'dan girilir; yalnızca TV tarayıcısında 12 saat tutulur.
- **Spotify:** developer.spotify.com'da uygulama açın, TV'de gösterilen Redirect URI'yi ekleyin,
  Client ID'yi TV > Jukebox > Kaynaklar'a girin. Oynatma Premium ve açık bir Spotify cihazı ister.

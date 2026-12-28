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

Supabase, GitHub Actions ve Pages adımları: [DEPLOY.md](DEPLOY.md).

## İsteğe bağlı

- **Gemini:** anahtar TV > Ayarlar'dan girilir; yalnızca TV tarayıcısında 12 saat tutulur.
- **Spotify:** developer.spotify.com'da uygulama açın, TV'de gösterilen Redirect URI'yi ekleyin,
  Client ID'yi TV > Jukebox > Kaynaklar'a girin. Oynatma Premium ve açık bir Spotify cihazı ister.

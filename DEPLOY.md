# Kurulum ve yayın

## 1. Supabase

1. <https://supabase.com> üzerinde yeni proje açın (ücretsiz plan yeterli).
2. **SQL Editor > New query**: `supabase/schema.sql` dosyasının tamamını yapıştırıp **Run** deyin.
   Tekrar çalıştırmak güvenlidir.
3. **Project Settings > API Keys** (ve Data API) bölümünden iki değeri alın:
   - Project URL: `https://<proje>.supabase.co`
   - **Publishable** anahtar (`sb_publishable_...`) veya eski **anon** anahtarı.
   - `service_role` / `sb_secret_` anahtarını **kullanmayın**; build bilerek durur.
4. Depoda `.env.local` oluşturun (git'e girmez):

   ```
   Copy-Item .env.example .env.local
   ```

   İçine `VITE_SUPABASE_URL` ve `VITE_SUPABASE_ANON_KEY` değerlerini yazın.
5. Gerçek projeyi doğrulayın:

   ```
   npm run verify:supabase
   ```

   İki test de geçmeli: tablolar anahtarla okunamıyor ve oda/komut/gizli durum akışı çalışıyor.
6. `npm run dev` ile açın. TV'deki "Yerel mod" yazısı kaybolmuş olmalı.

Ücretsiz planda uzun süre kullanılmayan proje duraklatılır; partiden önce panelden kontrol edin.

## 2. GitHub Actions ve Pages

Sıra önemli: Pages'i `main` varsayılan dal olduktan **sonra** açın.

1. `main` dalını oluşturun (yayınlanacak sürüm):

   ```
   git push origin feat/phase-1:main
   ```

2. GitHub'da **Settings > General > Default branch**: `main` seçin.
3. **Settings > Pages > Build and deployment > Source**: **GitHub Actions**.
4. **Settings > Secrets and variables > Actions > Variables** sekmesi (Secrets değil):

   | Ad | Değer |
   |---|---|
   | `VITE_SUPABASE_URL` | Project URL |
   | `VITE_SUPABASE_ANON_KEY` | publishable / anon anahtarı |
   | `VITE_SPOTIFY_CLIENT_ID` | isteğe bağlı |

   Bu değerler yayınlanan sitede görünür; bu yüzden güvenlik `schema.sql`'deki erişim kurallarındadır.
5. **Actions > CI ve Pages > Run workflow** (dal: `main`). Sonraki her `main` push'u kendiliğinden yayınlar.
6. Site: `https://<kullanıcı>.github.io/<depo>/`. TV için sonuna `#/tv` ekleyin.

Diğer dallara yapılan push'larda yalnızca tip kontrolü, testler ve build koşar; yayın yapılmaz.

## 3. İsteğe bağlı

- **Spotify:** developer.spotify.com'da uygulama açın. Redirect URI olarak site adresini sondaki `/`
  dahil ekleyin (TV > Jukebox > Kaynaklar'da aynen yazar). Premium ve açık bir Spotify cihazı gerekir.
- **Gemini:** anahtar yalnızca TV > Ayarlar'dan girilir; GitHub'a veya `.env` dosyasına yazılmaz.

## Sorun giderme

| TV'de görünen | Çözüm |
|---|---|
| "Supabase fonksiyonları yok" | `schema.sql` çalıştırılmamış |
| "Supabase anahtarı reddedildi" | URL veya anahtar yanlış |
| "Sunucuya ulaşılamıyor" | İnternet, proje duraklatılmış veya URL hatalı |
| Yayında "Yerel mod" | Actions değişkenleri eklendikten sonra iş akışını yeniden çalıştırın |

## Firebase ile çalıştırma (isteğe bağlı, daha düşük gecikme)

Firebase ayarı doluysa oyun Supabase yerine Realtime Database kullanır.

1. [console.firebase.google.com](https://console.firebase.google.com): proje açın (ücretsiz Spark planı yeterli).
2. Realtime Database oluşturun (konum `europe-west1`, kilitli mod).
3. **Rules** sekmesine `firebase/database.rules.json` dosyasının tamamını yapıştırıp **Publish** deyin.
4. Authentication > Sign-in method: **Anonymous** girişini açın.
5. Web uygulaması ekleyin; `apiKey` ve `databaseURL` değerlerini `.env.local` dosyasına
   (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_DATABASE_URL`) ve yayın için Actions değişkenlerine yazın.
6. `npm run verify:firebase` ile kuralları ve bağlantıyı doğrulayın.

Supabase'e dönmek için iki Firebase değişkenini silmek yeterli. Eski odalar otomatik silinmez;
gerekirse konsoldan silinebilir.

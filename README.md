# Kentcati.online

Çatı, oluk ve sac sistemleri için kurumsal web sitesi ve yönetim paneli.

- **Site:** `https://kentcati.online`
- **Yönetim paneli:** `https://kentcati.online/admin`
- **Altyapı:** Cloudflare Workers (site ve panel) + Cloudflare D1 (yazılar ve fotoğraflar). Başka servis yoktur. Derleme adımı yoktur.

Yazı, fotoğraf, hizmet, proje, telefon ve SEO ayarlarının tümü panelden değişir. Bunun için GitHub'a girmek veya anahtar kullanmak gerekmez.

## Kurulum

### 1. Dosyaları GitHub'a yükleyin
`kentcati06-prog/kentcati` deposunda **Add file → Upload files** deyin. ZIP'i bilgisayarda açın ve içindeki tüm dosya ve klasörleri sürükleyip bırakın. **Commit changes** ile kaydedin.

### 2. Cloudflare'a bağlayın
1. Cloudflare hesabınızda **Workers & Pages → Create application → Import a repository → Get started** yolunu izleyin.
2. GitHub hesabınızı bağlayın, yalnızca `kentcati` deposuna izin verin.
3. Proje adı: `kentcati`. Build command: boş. Deploy command: `npx wrangler deploy`.
4. **Deploy** deyin. `kentcati-db` veritabanı kendiliğinden oluşur.

Bundan sonra GitHub'daki her değişiklik otomatik yayınlanır.

### 3. Yönetici şifresini tanımlayın
`kentcati` projesinde **Settings → Variables and Secrets → Add**:

| Tür | Ad | Değer |
|---|---|---|
| Secret | `ADMIN_PASSWORD` | En az 12 karakterli, başka yerde kullanmadığınız bir şifre |

Tek ortam değişkeni budur. İlk girişten sonra şifreyi panelden değiştirebilirsiniz: **Şifre** bölümü. Unutursanız Cloudflare'da `ADMIN_PASSWORD` değerini yenileyin; panelden belirlenen şifre silinir ve yeni değerle girersiniz.

### 4. Alan adını bağlayın (GoDaddy → Cloudflare)
1. Cloudflare'da **Add a domain** ile `kentcati.online` ekleyin, ücretsiz planı seçin.
2. Alan adında e-posta kullanıyorsanız MX ve TXT kayıtlarının Cloudflare'a aktarıldığını kontrol edin.
3. Cloudflare iki ad sunucusu verir. GoDaddy'de **Domain → DNS → Nameservers → Change → kendi ad sunucularımı kullanacağım** bölümüne bu ikisini yazın. GoDaddy'de DNSSEC açıksa önce kapatın.
4. Cloudflare'da alan adı **Active** olunca (genellikle birkaç saat, en fazla 24-48 saat) `kentcati` projesinde **Settings → Domains & Routes → Add → Custom domain** ile önce `kentcati.online`, sonra `www.kentcati.online` ekleyin. Aynı adlarda eski A veya CNAME kaydı varsa önce silin.
5. Alan adının **SSL/TLS → Edge Certificates** sayfasında **Always Use HTTPS** seçeneğini açın.

| Ad | Hedef | Kim oluşturur |
|---|---|---|
| `kentcati.online` | kentcati (Worker) | Custom domain adımı |
| `www` | kentcati (Worker), ana adrese yönlenir | Custom domain adımı |

SSL sertifikası otomatik gelir.

### 5. Google
1. [Search Console](https://search.google.com/search-console)'da **Alan adı** seçip `kentcati.online` yazın.
2. Verilen TXT kaydını Cloudflare'da **DNS → Records** bölümüne ekleyip **Doğrula** deyin. Bu kaydı silmeyin.
3. **Sitemaps** bölümüne `sitemap.xml` yazıp gönderin.
4. [Google İşletme Profili](https://business.google.com) açın. Ad, adres ve telefon sitedekiyle birebir aynı olsun. Gerçek iş fotoğrafları ekleyin ve müşterilerinizden yorum isteyin. "Ankara çatı ustası" gibi yerel aramalarda en etkili adım budur.

Yeni bir sitenin Google'da görünmesi birkaç günden birkaç haftaya sürebilir. Sıralamayı Google belirler, garanti edilemez.

## Yayından sonra yapılacaklar
- Instagram kullanıcı adınızı ekleyin: **Panel → İletişim**. Eklenene kadar Instagram düğmesi gizlidir.
- Örnek projeleri silip kendi işlerinizin fotoğraflarını koyun. Hazır görseller bilgisayar çizimidir, gerçek bir işi göstermez.
- Çalışma saatlerini ve yazıları kontrol edin.

## Bilgisayarda çalıştırma
```
npm install
cp .dev.vars.example .dev.vars     # içine bir deneme şifresi yazın
npm run dev                        # http://localhost:8787
ADMIN_PASSWORD="deneme-şifreniz" npm test
```

## Güvenlik
- İlk şifre yalnızca Cloudflare'da gizli değişken olarak durur. Panelden belirlenen şifre veritabanında tuzlanmış özet olarak saklanır; açık hali hiçbir yerde yoktur.
- Oturum çerezi `HttpOnly`, `Secure`, `SameSite=Strict`; 7 gün geçerlidir. Veritabanında yalnızca özeti saklanır.
- 15 dakikada 5 yanlış denemeden sonra giriş kilitlenir.
- Bütün panel istekleri oturum ve kaynak kontrolünden geçer. Yüklenen dosyanın gerçekten fotoğraf olduğu doğrulanır.
- Sıkı içerik güvenlik politikası (CSP), HSTS ve çerçeve engeli açıktır.

## Dosyalar
| Yol | İçerik |
|---|---|
| `src/index.js` | Adresler ve yönlendirmeler |
| `src/render.js` | Sayfa şablonları, SEO, sitemap |
| `src/admin-api.js`, `src/auth.js` | Panel işlemleri ve giriş |
| `src/db.js`, `src/defaults.js` | Veritabanı ve ilk içerik |
| `public/` | Stil, betik, yazı tipi, görseller |
| `test/smoke.mjs` | Uçtan uca test |

Yazı tipi: Noto Sans (SIL Open Font License, `public/fonts/LICENSE.txt`).

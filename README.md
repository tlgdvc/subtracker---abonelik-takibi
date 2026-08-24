# Subly — Evinizin Dijital Hafızası

Subly; evdeki ürünleri, belgeleri, garantileri, bakım geçmişini, faturaları ve abonelikleri tek bir sade hafızada toplar.

## Mevcut durum

Bu sürüm Supabase Auth, PostgreSQL ve özel Storage ile çalışan mobil öncelikli bir MVP'dir. Supabase ortam değişkenleri yoksa yalnızca geliştirme amacıyla yerel demo moduna geçer. Türkçe, İngilizce ve İspanyolca desteklenir; tarayıcı dili otomatik algılanır.

### Çalışan özellikler

- Birden fazla ev ve evler arasında kayıt taşıma
- Ürün pasaportu, garanti, belge ve bakım geçmişi
- Fatura, abonelik, tekrarlayan ödeme ve ödeme geçmişi
- TRY, USD ve EUR tutarlarını birbirine karıştırmadan gösterme
- Yaklaşan ve geciken işlem gündemi
- JSON yedekleme/geri yükleme ve CSV envanter
- Mobil alt navigasyon ve erişilebilir form pencereleri
- Production ortamında ana ekrana kurulabilen PWA kabuğu
- PWA, bildirim, giriş ve uygulama başlığında tutarlı Subly marka simgesi
- Güvenli Supabase istemci anahtarı kontrolü

### Henüz canlı olmayan özellikler

- Aile daveti ve gerçek zamanlı paylaşım
- Push/e-posta bildirimlerinin gönderilmesi
- OCR/AI ile belge okuma

## Yerel kurulum

Gereksinim: Node.js 22 veya üzeri.

```bash
npm install
npm run dev
```

Varsayılan adres `http://localhost:3000` olur. Farklı bir port kullanılıyorsa terminalde gösterilen adres açılmalıdır.

Kontroller:

```bash
npm run lint
npm run test
npm run build
npm audit
```

## Supabase hazırlığı

Canlı Supabase projesi bağlanmadan önce `.env.example` dosyası `.env` olarak kopyalanır. Yalnız publishable key kullanılmalıdır; secret veya `service_role` anahtarı frontend'e konulmaz.

Gerçek şema taslağı [supabase/migrations](supabase/migrations) içindeki `digital_home_memory` migration'ıdır. Şema; household üyelikleri, owner/editor/viewer rolleri, ürünler, belgeler, bakım, faturalar, ödeme geçmişi, abonelikler, bildirim teslimatları, RLS politikaları ve özel Storage bucket'ı içerir.

Migration'lar canlı `subly` Supabase projesine uygulanmıştır. Tüm uygulama tablolarında RLS açıktır, anonim tablo erişimi kapalıdır ve belgeler private `asset-documents` bucket'ında saklanır.

Canlıya çıkmadan önce Supabase panelinde şu ayarlar tamamlanmalıdır:

- Authentication → URL Configuration altında Site URL `https://setsubly.com`, yönlendirme adresleri `https://setsubly.com/**` ve yerel geliştirme için `http://localhost:3000/**` ile `http://localhost:3003/**` olmalıdır.
- Authentication → Sign In / Providers → Email bölümünde sızdırılmış parola koruması etkinleştirilmelidir.
- Authentication → Sign In / Providers → Google bölümüne Google Cloud Web Client ID ve Client Secret girilmelidir. Google tarafındaki yetkili yönlendirme adresi `https://rchiunaarctxbhkeowqd.supabase.co/auth/v1/callback`; yetkili kaynaklar `http://localhost:3003` ve `https://setsubly.com` olmalıdır.
- Gerçek kullanıcılara doğrulama ve şifre yenileme e-postası göndermek için Authentication → Email → SMTP Settings altında özel SMTP kurulmalıdır. Gönderici alan adı doğrulanmadan e-posta teslimatı güvenilir kabul edilmemelidir.

Varsayılan Supabase e-posta servisi yalnızca geliştirme ve sınırlı test içindir. Üretimde özel SMTP olmadan “hesap oluştur” akışı tamamlanmış sayılmaz.

### Yayın öncesi e-posta kontrol listesi

Resend üzerinde `auth.setsubly.com` alan adı ve yalnızca gönderim yetkili `Subly Supabase SMTP` anahtarı hazırlanmıştır. Anahtar repoya veya `.env` dosyasına yazılmaz. Cloudflare erişimi sonraya bırakıldığı için aşağıdaki DNS adımları hâlâ beklemektedir:

- Resend panelindeki DKIM kaydını `resend._domainkey.auth` TXT kaydı olarak ekle.
- `send.auth` için MX kaydını `feedback-smtp.ap-northeast-1.amazonses.com` hedefine, öncelik `10` ile ekle.
- `send.auth` için `v=spf1 include:amazonses.com ~all` TXT kaydını ekle.
- İsteğe bağlı fakat önerilen `_dmarc` TXT kaydı: `v=DMARC1; p=none;`.
- Resend alan adını **Verified** durumuna getir; ardından Supabase özel SMTP'yi `smtp.resend.com`, port `587`, kullanıcı `resend`, gönderici `no-reply@auth.setsubly.com` ve ad `Subly` ile etkinleştir.
- Gerçek bir kayıt, doğrulama ve şifre sıfırlama e-postasını uçtan uca test et.

Cloudflare/DNS tamamlanmadan Google ile giriş ve uygulamanın ana işlevleri kullanılabilir. Ancak genel kullanıcılara doğrulama ve şifre sıfırlama e-postası gönderen e-posta/parola akışı canlıya hazır kabul edilmez.

## Teknik yapı

- Vite + React 19 + TypeScript
- Tailwind CSS 4
- Motion
- Lucide React
- Supabase JS ve Supabase CLI
- Node test runner

PWA service worker yalnız aynı origin'deki uygulama kabuğunu ve statik dosyaları önbelleğe alır. Supabase, kimlik doğrulama, belge ve diğer kullanıcı verisi istekleri service worker önbelleğine alınmaz. Arka planda gerçek Web Push gönderimi henüz canlı değildir; bunun için VAPID anahtarları, kullanıcı abonelik tablosu ve sunucu tarafı zamanlanmış gönderim gerekir.

## Güvenlik

- `.env` commit edilmez.
- Frontend secret veya `service_role` anahtarı kabul etmez.
- Belgeler canlı aşamada private Storage bucket'ında tutulur.
- Public tablolarda RLS ve household üyelik kontrolü zorunludur.
- Kullanıcı verileri için dışa aktarma ve silme akışları korunmalıdır.

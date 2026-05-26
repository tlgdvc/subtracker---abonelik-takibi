# ⚡ Subly — Abonelik Takip Uygulaması

Tüm dijital aboneliklerini tek bir panelden yönet, ödeme takvimini takip et, harcamalarını analiz et.

## Özellikler

- 📊 **Dashboard** — Aylık/yıllık toplam harcama özeti
- 📅 **Ödeme Takvimi** — Hangi gün hangi abonelik yenileniyor
- 💰 **Çoklu Para Birimi** — TRY, USD, EUR desteği
- 🔐 **Supabase Auth** — Google OAuth ile güvenli giriş
- 📱 **Responsive** — Mobil uyumlu tasarım
- 🌍 **Çoklu Dil** — Türkçe, İngilizce, İspanyolca

## Kurulum

### Gereksinimler
- Node.js 18+
- Supabase hesabı

### Adımlar

1. Bağımlılıkları yükle:
   ```bash
   npm install
   ```

2. `.env` dosyası oluştur:
   ```bash
   cp .env.example .env
   ```
   Supabase Dashboard'dan **Project URL** ve **anon key** bilgilerini `.env` dosyasına ekle.

3. Supabase'de tabloyu oluştur:
   `supabase/migrations/20240101000000_init_schema.sql` dosyasındaki SQL'i Supabase SQL Editor'da çalıştır.

4. Uygulamayı başlat:
   ```bash
   npm run dev
   ```

## Teknolojiler

| Teknoloji | Kullanım |
|-----------|----------|
| React 19 | UI Framework |
| Vite | Build Tool |
| Supabase | Auth & Database |
| TailwindCSS 4 | Styling |
| Framer Motion | Animasyonlar |
| Recharts | Grafikler |
| Lucide React | İkonlar |

## Proje Yapısı

```
src/
├── components/
│   ├── Auth.tsx          # Giriş ekranı
│   ├── Dashboard.tsx     # Ana panel
│   └── CalendarWidget.tsx # Ödeme takvimi
├── lib/
│   └── supabase.ts       # Supabase client
├── types.ts              # TypeScript tipleri
├── index.css             # Global stiller
├── App.tsx               # Root component
└── main.tsx              # Entry point
```

## Lisans

MIT

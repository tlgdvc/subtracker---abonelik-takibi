# AGENTS.md — Subly Project Rules

## 🏗️ Proje Yapısı
- **Framework**: Vite + React 19 + TypeScript
- **Styling**: TailwindCSS v4
- **Backend**: Supabase (Auth + PostgreSQL)
- **Animations**: Framer Motion (motion/react)
- **Charts**: Recharts
- **Icons**: Lucide React

## 🌿 Branch Stratejisi
- `main` → Production branch (sadece owner merge eder)
- `dev` → Development branch (tüm geliştirmeler buraya push edilir)
- Feature branch açılmaz, doğrudan `dev`'e push edilir
- `dev` → `main` merge sadece Ahmet (owner) tarafından yapılır

## 📝 Commit Standartları
```
feat: yeni özellik
fix: hata düzeltme
refactor: kod iyileştirme
docs: dokümantasyon
chore: bakım/temizlik
security: güvenlik düzeltmesi
```

## 🔐 Güvenlik Kuralları
- `.env` dosyaları asla commit edilmez
- Supabase `service_role` key frontend'de kullanılmaz
- Sadece `anon` key kullanılır (RLS ile güvence altında)
- API key'ler environment variables üzerinden yönetilir

## 🚫 Yasaklar
- `console.log` production'da bırakılmaz
- `any` type kullanımından kaçınılır
- Hardcoded credentials yasak
- Feature branch açılmaz, doğrudan `dev`'e push edilir

## 📁 Dosya Yapısı
```
src/
├── components/     # React components
├── lib/            # Utilities & clients
├── types.ts        # TypeScript types
├── index.css       # Global styles
├── App.tsx         # Root component
└── main.tsx        # Entry point
supabase/
└── migrations/     # SQL migration files
```

## 🌍 Dil Desteği
- Türkçe (varsayılan)
- İngilizce
- İspanyolca
- Tarayıcı dili otomatik algılanır

## 🚀 Deploy
- Domain: setsubly.com
- Hosting: Vercel
- Environment: Supabase env vars Vercel'de tanımlanır

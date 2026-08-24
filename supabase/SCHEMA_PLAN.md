# Subly Supabase şema hazırlığı

Bu belge uygulanacak veritabanı göçünün sözleşmesidir; henüz uzak projeye veya yerel veritabanına uygulanmamıştır.

## Tablolar

- `households`: ev/iş yeri üst kaydı
- `household_members`: kullanıcı–ev üyeliği ve `owner | editor | viewer` rolü
- `assets`: ürün pasaportu
- `asset_documents`: özel Storage nesnesi metadatası
- `maintenance_records`: bakım ve servis geçmişi
- `bills`: faturalar ve tekrar kuralı
- `subscriptions`: abonelikler ve ödeme periyodu
- `reminder_preferences`: kullanıcıya özel uyarı eşikleri

Her kullanıcı verisi `uuid` birincil anahtar, `created_at`, `updated_at` ve gerekli tablolarda `household_id` taşır. Para alanları kayan nokta yerine `numeric(14,2)`, para birimi ISO kodu olarak saklanır.

## Yetkilendirme

Tüm `public` tablolarında RLS zorunludur. Erişim, `auth.uid()` ile `household_members.user_id` eşleşmesine ve üyelik rolüne dayanır. Yalnız `owner` ev silebilir veya üyelikleri yönetebilir; `editor` kayıt ekleyip değiştirebilir; `viewer` sadece okuyabilir. `TO authenticated` tek başına hiçbir politikada yeterli kabul edilmez. Güncelleme politikaları hem `USING` hem `WITH CHECK` içerir.

## Belgeler

Belgeler `asset-documents` adlı özel bucket'ta tutulur. Nesne yolu `household_id/asset_id/document_id` olur. İndirme ve yükleme politikaları üyeliği doğrular; upsert için `SELECT`, `INSERT` ve `UPDATE` politikaları birlikte hazırlanır. Frontend hiçbir zaman `service_role` anahtarı kullanmaz.

## Göç sırası

1. Supabase CLI kurulup sürümü doğrulanır.
2. `supabase migration new digital_home_memory` ile gerçek göç dosyası oluşturulur.
3. Tipler, indeksler, tablolar ve `updated_at` tetikleyicisi eklenir.
4. RLS ve rol bazlı politikalar eklenir.
5. Özel bucket ve Storage politikaları eklenir.
6. Yerel veritabanında owner/editor/viewer senaryoları test edilir.
7. Database advisors çalıştırılır; uyarılar kapatılır.
8. Tipler üretilip React veri adaptörü bağlanır.

## Kritik indeksler

- `household_members (user_id, household_id)`
- `assets (household_id, created_at desc)`
- `bills (household_id, due_date) where is_paid = false`
- `subscriptions (household_id, next_payment_date) where active = true`
- `maintenance_records (asset_id, next_date) where next_date is not null`

Canlı bağlantı aşamasında bu plan güncel Supabase dokümantasyonu ve changelog ile tekrar doğrulanacaktır.

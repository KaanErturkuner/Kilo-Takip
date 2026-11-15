# Kilo Takip: Uygulama Spesifikasyonu (Ücret Kurulu)

Tarih: 2026-11-06. Durum: spesifikasyon. Kod, `package.json`, `app.json` ve App Store Connect değişmedi.
Etiketler: [D] kod ya da belgeyle doğrulandı, [K] çelişkili, [T] tahmin, [doğrula] yayından önce resmi kaynakla teyit edilmeli.

## 0. Kodlamadan önce kapanacak kararlar

1. **Model.** Dört oy (TR, US, AB, Asya) abonelik öneriyor; `token.md` coin'i Faz 1'e koyuyor [K]. Bu spesifikasyon abonelik öncelikli. Coin tablosu §1'de ertelenmiş olarak tanımlı.
2. **Hesap.** Kota kullanıcıya bağlanır. Anonim oturum sınırsız hesap açtırıp kotayı aşındırır [K]. Öneri: kota ve satın alma gerçek hesaba bağlı olsun. `src/auth.tsx` mevcut oturum modelini bu spesifikasyonda henüz doğrulanmadı.
3. **Fiyat.** TR Pro için ₺249,99 (`tr-oy`) ile ₺299,99 (`abonelik.md`) çelişiyor; kur 45 ile 47,2 çelişiyor [K]. Fiyat App Store Connect'te girilir; kodda sabit fiyat olmaz.
4. **Kota dönemi.** Aylık (`abonelik.md`) ya da günlük (`token.md`) [K]. Bu spesifikasyon aylık alır.
5. **`ANALYZE_MODEL` ve Mini canlılığı.** `akis.md` Mini'nin kapalı olduğunu yazıyor; `src/mini.ts:332` `EdgeProvider` kullanıyor [K].
6. **Native paket.** §8.

## 1. Veri modeli

Yeni dosya `supabase/subscription.sql`, `schema.sql` ile aynı desende. Tüm tablolarda RLS açık.

| Tablo | Alanlar (anahtar) | İstemci erişimi |
|---|---|---|
| `entitlements` | user_id (pk, auth.users cascade), plan (free/plus/pro), status (trial/active/grace/expired/revoked), product_id, original_transaction_id, period_start, expires_at, trial_ends_at, verified_at | Yalnız SELECT, kendi satırı |
| `purchases` | transaction_id (pk), original_transaction_id, user_id, product_id, environment, purchase_date, expires_date, revocation_date, offer_type | Yok, yalnız servis rolü |
| `store_events` | notification_uuid (pk), type, subtype, received_at | Yok; tekrar eden bildirimleri eler |
| `usage_counters` | (user_id, feature, period_key) pk, used | Yalnız SELECT, kendi satırı |
| `plan_limits` | (plan, feature) pk, monthly_limit | Yalnız SELECT |
| `app_config` | key (pk), value jsonb | Yalnız SELECT (paywall bayrağı, §8) |
| `coin_ledger` (ertelendi) | id, user_id, delta, reason, ref (unique), created_at; bakiye = toplam | Yalnız SELECT |

Kurallar:
- Yazma yalnızca Edge Function'lar (servis rolü) ile yapılır. `app_data` istemcinin yazabildiği bir jsonb satırıdır; entitlement ya da kota oraya **yazılmaz**.
- İstemci okuması yalnızca gösterim içindir. Kapı sunucudadır.
- `delete-account`: `entitlements` ve `usage_counters` cascade ile silinir. `purchases` silinmez, `user_id` boşa çekilir (muhasebe kaydı) [T, hukuk kontrolü]. Aktif abonelik hesap silmeyle durmaz; Apple'da sürer. Silme metni bunu söylemeli.

Atomik kota fonksiyonları (plpgsql):
- `consume_usage(p_user, p_feature, p_limit, p_period) returns int`: `insert ... on conflict (user_id, feature, period_key) do update set used = usage_counters.used + 1 where usage_counters.used < p_limit returning used`. Satır dönmezse `-1` (kota dolu).
- `release_usage(...)`: upstream hatasında `used = greatest(used - 1, 0)`.
- `period_key`: ücretsiz ve deneme için `YYYY-MM` (Europe/Istanbul) [T]; ücretli planda abonelik döneminin başlangıcı (`period_start`). `DID_RENEW` ile değişir.

Coin (ertelendi): her satın alma `ref` ile tek kez krediye çevrilir. Bakiye negatife düşerse AI kilitlenir (`token.md` §3). Faz 2 migrasyonu.

## 2. Kota kontrolü

- **Sunucu zorunlu.** Akış: JWT → kullanıcı → entitlement → `plan_limits` → `consume_usage` → upstream. Upstream hatasında `release_usage`. Kota doluysa HTTP 402: `{error:'quota_exceeded', feature, used, limit, resetsAt}`.
- **Başarılı yanıtta** `quota: {feature, used, limit, resetsAt}` eklenir. Eklemedir; eski istemci bunu görmez.
- **İstemci yalnızca gösterir.** Kamera açılmadan önce (`akis.md` Anı 3) `usage` okunur. Dolu ise kamera ve rıza ekranı açılmaz. 402 gelirse aynı paywall/sheet açılır. İstemci yerel sayaç tutmaz.

| feature | Ücretsiz | Deneme | Plus | Pro |
|---|---|---|---|---|
| food_photo | 5 | 10 | 100 | 200 |
| mini | 10 | 20 | 100 | 200 |
| lab_analysis | 0 | 1 | 4 | 15 |
| food_text (ad + miktar) | [karar] | [karar] | [karar] | [karar] |

Sayılar `abonelik.md` §1 ve §3'ten. `plan_limits` tablosunda tutulur; değiştirmek için deploy gerekmez.

`food_text` abonelik belgesinde yok. Öneri: ayrı feature, kişi başı günlük tavan, foto kotasını tüketmez [karar]. Sakatlık çağrısı kotanın dışında (`tr-oy` §6); yalnızca günlük tavan [T, 20].

## 3. Edge fonksiyon değişiklikleri

- **`mini`:** `consume_usage('mini')`, 402, `quota` alanı. Sistem istemi istemciden alınmaz; `miniSystemPrompt` sunucuya taşınır, istemci yalnızca `lang` gönderir. `context` 1500 karakter, toplam mesaj 8000 karakter ile sınırlanır. Gerekçe: bugün istemci 20 × 4000 karakter (~20k token) gönderebiliyor [D: `index.ts` 293–313].
- **`food-photo`:** Fotoğraf modu `food_photo`; ad modu `food_text`; 402.
- **`mini-analyze`:** `injury` kotasız, günlük tavanlı. `lab` için `lab_analysis` ve 402.
- **`delete-account`:** `purchases.user_id` boşa çekme ve cascade doğrulaması.
- **`iap-verify` (yeni):** JWT zorunlu. JWS doğrulanır (x5c zinciri, Apple Root CA), `purchases` upsert (`on conflict do nothing`), `entitlements` güncellenir. Yanıt: entitlement.
- **`iap-notify` (yeni):** `verify_jwt` kapalı, çünkü Apple çağırır. `signedPayload` JWS doğrulanır; `notification_uuid` önce `store_events`'e yazılır, çakışırsa çıkılır.

Edge bağımlılıkları (örneğin `npm:jose`) Deno tarafında kalır. `package.json` değişmez, OTA'ya etkisi yoktur.

**`ANALYZE_MODEL` doğrulaması.** Kod varsayılanı `claude-sonnet-5-5` (`mini-analyze/index.ts:24`). `supabase secrets list` yalnızca ad ve özet gösterir, değeri göstermez [T]. Adımlar:
1. Test ortamında tek çağrı yapılır. Geçici `model` yanıt alanıyla dönen model kaydedilir.
2. Karar koda yazılır. Haiku ise varsayılan değiştirilir ve secret silinir. Sonnet ise tahlil başına $0,015 (`maliyet.md` §4) hesaplanır; Plus 4 tahlil ≈ $0,06/ay.
3. Sakatlık ücretsiz kalacaksa Sonnet çağrısı $0,0042; kalite testinden sonra Haiku'ya çekilebilir (`maliyet.md` §8).

`MINI_MODEL` ve `FOOD_MODEL` de aynı kuralla kodda sabitlenir.

## 4. Satın alma akışı

Ürün kimlikleri (öneri): `com.kaanerturkuner.kilotakip.plus.monthly`, `.plus.yearly`, `.pro.monthly`, `.pro.yearly`. Fiyat StoreKit'ten okunur.

1. **Satın alma.** `iap.ts` `purchase(productId)` çağırır, gelen `signedTransactionInfo` `iap-verify`'a gider. Sunucu onayı gelmeden `finishTransaction` çağrılmaz; aksi halde işlem kaybolur.
2. **Doğrulama.** Yerel JWS imzası ve App Store Server API (`GET /inApps/v1/transactions/{id}`) ek kontrol olarak. Secret'lar: `APPLE_ISSUER_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`, `APPLE_BUNDLE_ID`, `APPLE_ENVIRONMENT`. Değerler yalnızca Supabase secret'ında durur.
3. **Bildirimler (`iap-notify`).**
   - `SUBSCRIBED`, `DID_RENEW`: `active`; `expires_at` ve `period_start` güncellenir.
   - `DID_FAIL_TO_RENEW` ve grace: `grace`; erişim sürer.
   - `EXPIRED`: `expired`; kotalar Ücretsiz'e düşer, veri kalır.
   - `REFUND`, `REVOKE`: `revoked`; `revocation_date` yazılır.
   - `CONSUMPTION_REQUEST`: 12 saat içinde yanıt [doğrula]. Coin açılırsa da geçerli.
4. **Geri yükleme.** `getAvailablePurchases` sonuçları her JWS için `iap-verify`'a gider. Faz 1'de tüketilebilir ürün yok; geri yükleme yalnızca aboneliği kapsar.
5. **Çevrimdışı.** Son doğrulanmış entitlement `AsyncStorage` cache'inde tutulur (`verified_at`), 72 saat [T] geçerli. Sonrası Ücretsiz. Cache `app_data`'ya yazılmaz.
6. **Deneme.** 7 gün intro teklifi; `offer_type = 1` [doğrula]; `trial_ends_at` kaydedilir.
7. **İptal.** Uygulama iptal yapmaz. Ayarlar'dan App Store abonelik ekranına bağlantı verilir (`itms-apps://apps.apple.com/account/subscriptions` [doğrula]).

## 5. Ekran ve bileşen listesi

- **Paywall** (Anı 1–5 ortak): `src/screens/PaywallScreen.tsx` (yeni). `akis.md` §1 sırası; `Screen` iskeleti.
- **Deneme şeridi** (Anı 4): `src/components/TrialStripe.tsx` (yeni). Kapatılınca bir daha çıkmaz; bayrak AsyncStorage'da.
- **Kota göstergesi:** `src/components/QuotaBadge.tsx` (yeni). Örnek: "Bu dönem 2/5".
- **Kota alt sayfası** (Anı 3): `src/components/QuotaSheet.tsx` (yeni). Elle ekle ve yenilenme tarihi; coin seçeneği ertelendi.
- **Ayarlar:** `src/screens/SettingsScreen.tsx` (değişir). Abonelik satırı, geri yükleme, kullanım (Anı 5).
- **Entitlement okuma ve cache:** `src/entitlements.ts` (yeni). Gösterim için; kapı değildir.
- **StoreKit sarmalayıcı:** `src/iap.ts` (yeni). Native import'un tek yeri (§8).
- **Kamera öncesi kontrol:** `src/screens/HomeScreen.tsx`, `src/screens/DietScreen.tsx` (`onOpenPhoto`).
- **402 yolu:** `src/foodPhoto.ts`, `src/mini.ts`, `src/miniAnalyze.ts`. Hata nedenlerine `quota` eklenir.
- **Tipler:** `src/types.ts` (`Entitlement`, `Usage`).
- **Çeviriler:** `src/i18n/locales/subscription.ts` (yeni) ve `locales/index.ts` kaydı.

Entitlement `store.tsx` ayarlarına konmaz; ayarlar istemci tarafından yazılabilir. Tasarım CLAUDE.md kurallarıyla (`colors.*`, `themedStyles`, `Field`, `Screen`) yazılır. Paywall'da plan kartı tek erişilebilir etiket taşır, dokunma alanı en az 44 pt olur, hareket azaltma açıksa animasyon kapanır, iki ikincil düğme eşit ağırlıkta olur (`akis.md` §1, §4).

## 6. i18n anahtarları

Önekler: `paywall.`, `sub.`, `quota.`, `trial.`, `restore.`. TR ve EN tam. DE, ES, AR, ZH, JA geçici: EN metni kopyalanır, "çeviri bekliyor" notu düşülür.

- `paywall.`: title, freeKeeps, paidItems({n}), plusTitle, proTitle, monthly, yearly, perMonthEq({price}), trialDays({n},{price}), start, notNow, continueFree, restore, terms, privacy, renewalNotice (`abonelik.md` §5 metni), selected
- `trial.`: ended, dismiss
- `quota.`: reached({feature},{date}), keepManual, renewsOn({date}), badge({used},{limit})
- `sub.`: planFree, planRenews({plan},{date}), manage, cancelNote, pending, failed, cancelled
- `restore.`: success, none, network

Yasak kelime testi: `paywall.*` içinde "son fırsat", "kaçırıyorsun", "garantili", "bugün" ve geri sayım metni olmaz (`akis.md` §1). Kota rozeti paywall dışında olduğundan bu kuralın kapsamında değildir.

## 7. Test planı

Ortam: Apple sandbox hesabı (App Store Connect tarafı insan işi), TestFlight build, Supabase staging projesi.

1. Sandbox Plus aylık satın alma: `purchases` satırı, entitlement `active`, `finishTransaction` yalnızca sunucu onayından sonra.
2. Aynı işlemin ikinci kez gönderilmesi: tek kayıt, tek hak.
3. Başka kullanıcının JWS'i: reddedilir (`original_transaction_id` sahibi eşleşmez).
4. Sahte JWS ya da sahte bildirim: 400/401, kayıt yok.
5. Foto kotası 5/5 iken altıncı çağrı: 402; kamera açılmaz.
6. Upstream 503: `release_usage` çalışır, sayaç geri iner.
7. Dönem geçişi (staging'de tarih ayarı): yeni `period_key`, sayaç sıfır.
8. Sandbox hızlandırılmış yenileme: `DID_RENEW`, `period_start` değişir.
9. Ayarlardan iptal: dönem sonuna kadar Plus; sonra `expired` ve Ücretsiz; veriler durur.
10. İade: sandbox iade bildirimi [doğrula]. `revoked` olur, Ücretsiz'e geçilir. Tekrar gelen bildirim yok sayılır.
11. Grace (`DID_FAIL_TO_RENEW`): erişim sürer.
12. Yeniden kurulum, aynı Apple Kimliği: geri yükleme çalışır. Farklı kimlik: "etkin abonelik bulunamadı".
13. Geri yükleme sırasında ağ hatası: "App Store'a şu an ulaşılamadı"; paywall yeniden açılmaz.
14. Çevrimdışı 72 saat sınırı: içinde erişim, sonra Ücretsiz.
15. Deneme: `offer_type` 1; bitişte Anı 4 şeridi bir kez.
16. Rıza reddi: paywall açılmaz. Kota doluyken rıza hiç sorulmaz.
17. İstemcinin `usage_counters` yazmayı denemesi: RLS reddeder.
18. Mini gövdesi 10.000 karakter: 400.
19. Ücretsiz kullanıcı tahlil yorumu: 402.
20. Aktif abonelikle hesap silme: hesap silinir, Apple'da abonelik sürer, uyarı metni görünür.

Ayrıca: `npx tsc --noEmit`, değişen dosyalarda `npx eslint`.

## 8. Native build ve yayın

**Paket seçimi.** StoreKit'e JS'den erişilmez. IAP native kod gerektirir ve Expo Go'da denenemez.

| Seçenek | Native | Maliyet | Veri |
|---|---|---|---|
| `expo-iap` | Evet | Açık kaynak, ücretsiz | Doğrulama bizde (Supabase) |
| `react-native-iap` | Evet | Açık kaynak, ücretsiz | Aynı |
| RevenueCat SDK | Evet | Gelir eşiğinden sonra ücret [doğrula] | Satın alma verisi üçüncü tarafa gider; gizlilik metni güncellenir |
| Özel Expo modülü (StoreKit 2) | Evet | En çok geliştirme | En az bağımlılık |

Öneri: `expo-iap` ve Supabase'de doğrulama. Sunucu doğrulaması RevenueCat seçilse de gerekir, çünkü webhook'lar sunucuda işlenir. Paket kararı kullanıcıya aittir; bu spesifikasyon `package.json`'a dokunmaz.

**Maliyet kalemi.** Her native değişiklik EAS build ve TestFlight/App Review turu demektir [T, birkaç gün]. Android için Google Play Billing ayrı kurulur ve bu planın kapsamında değildir.

**OTA riski (en pahalı hata).** `runtimeVersion` `sdkVersion` olduğundan yeni build ile eski build aynı runtime'ı (`exposdk:58.0.0`) paylaşır. IAP içeren JS, native modülü olmayan eski binary'e OTA ile giderse import sırasında çöker. Önlemler:
- `src/iap.ts` native modül yoksa yüklenmez (lazy require, try/catch).
- Paywall bayrağı `app_config` satırında kapalı başlar. Yeni build yaygınlaşıp ürünler onaylanınca OTA ile açılır.
- Alternatif olarak `runtimeVersion` açık bir sürüme sabitlenebilir. Bu eski binary'lere OTA'yı keser ve store güncellemesini zorunlu kılar; sahada en az iki sürüm kuralıyla çeliştiği için önerilmez.

**Yayın sırası.**
1. §0 kararları kapanır. App Store Connect ürünleri ve sözleşmeler insan işidir.
2. Supabase: `subscription.sql` migrasyonu, secret'lar, `mini`, `food-photo`, `mini-analyze` gölge modda deploy edilir (kota sayılır, reddedilmez, yaklaşık iki hafta [T]). `iap-verify` normal, `iap-notify` `--no-verify-jwt` ile deploy edilir.
3. Native build: `package.json` ve eklenti değişikliği. `app.json` sürümü `1.1.0` → `1.2.0`. `npx tsc --noEmit`, sonra `eas build --platform ios --profile production` ve Android. Build numarası EAS autoIncrement ile [`eas.json` doğrulanmalı].
4. TestFlight'ta §7 sandbox senaryoları.
5. App Store gönderimi: IAP ürünleri ilk sürümle birlikte gönderilir [doğrula].
6. Onaydan sonra paywall bayrağı açılır ve JS, OTA ile yayınlanır. `release.md` runtime kontrolü uygulanır.
7. Gölge modundan enforce moduna geçiş. Maliyet telemetrisine göre kotalar yeniden ayarlanır.

# Kilo Takip

Kişisel kilo, diyet ve antrenman takip uygulaması. Expo SDK 58 + React Native 0.88 +
TypeScript. Arka uç Supabase. Android (APK) ve iOS (TestFlight) olarak dağıtılıyor,
güncellemeler çoğunlukla OTA (EAS Update) ile gidiyor.

Arayüz dili **Türkçe**. Kod tanımlayıcıları İngilizce, yorumlar Türkçe — bu ayrımı koru.

## Komutlar

```bash
npx tsc --noEmit                    # tip kontrolü — her işin sonunda çalıştır
npx eslint src/<dosya>              # yalnızca dokunduğun dosyalar için
node scripts/test.cjs               # hesap ve eşitleme testleri (tests/*.test.ts)
npx expo start --web                # tarayıcı önizlemesi (.claude/launch.json)
tools/telefon.ps1                   # Android emülatörünü başlatır
```

Depoda hâlihazırda ~64 lint hatası var; onları düzeltmeye çalışma, yalnızca kendi
eklediklerinin temiz olmasına bak.

## Dizin haritası

| Yer | Ne |
|---|---|
| `src/screens/` | 25 ekran. Sunum katmanı |
| `src/components/` | Paylaşılan bileşenler. `ui.tsx` tasarım sistemi, `Screen.tsx` sayfa iskeleti |
| `src/dietGen.ts`, `portion.ts`, `foods.ts`, `recipes.ts` | Diyet üretimi ve besin verisi |
| `src/programGen.ts`, `exercises.ts`, `workouts.ts` | Antrenman programı üretimi |
| `src/onboarding.ts` | Hedef hesabı: BMR, TDEE, kalori, makrolar |
| `src/analysis.ts`, `report.ts`, `reportBuild.ts` | Trend ve rapor hesapları |
| `src/trend.ts`, `weekSummary.ts` | Kilo trendi (EWMA), haftalık hız, hedef tahmini, haftalık özet. Bütün ekranlar trendi buradan okur |
| `src/search.ts`, `foodAliases.ts` | Türkçe karaktere ve yazım hatasına toleranslı besin araması, günlük adlar |
| `src/quickLog.ts` | Son kullanılanlar, favoriler, önceki öğün, hızlı kalori |
| `src/openFoodFacts.ts` | Paketli ürün araması (Open Food Facts, ODbL; yalnız `fetch`) |
| `scripts/fdc-karsilastir.mjs` | Besin havuzunu USDA FDC ile karşılaştıran rapor betiği (foods.ts'ye yazmaz) |
| `src/supabase.ts`, `auth.tsx`, `sync.ts`, `storage.ts` | Veri katmanı |
| `src/keyboard.ts`, `components/KeyboardScroll.tsx` | Klavye altyapısı |
| `src/alert.tsx` | `Alert` buradan alınır; react-native'inki web'de çalışmaz |
| `src/errorReport.ts` | Çökme takibi → Supabase `client_errors` tablosu |
| `admin/index.html`, `supabase/admin.sql` | Yönetici paneli (`/yonetim/`). Yetki yalnızca SQL'de denetlenir; kayıt içeriği yalnızca `settings.coachShare` açıksa döner |
| `src/coach.ts` | Koçun gönderdiği program/diyet içeriğinin süzülmesi |
| `src/device.ts` | Bildirim adresi kaydı ve yöneticinin mesajları |
| `modules/rest-activity/` | Yerel native modül: kilit ekranı dinlenme sayacı (iOS) |
| `src/theme.ts`, `themeContext.tsx` | Renk belirteçleri ve `themedStyles` |
| `knowledge/` | **Alan gerçeği.** İnsan uzman imzalı. Ajanlar buraya yazmaz |
| `docs/ajan-kadrosu.md` | Ajan kadrosunun tasarımı |

## OTA kısıtı — en pahalı hata sınıfı

`runtimeVersion.policy: "sdkVersion"` → runtime `exposdk:58.0.0`.

- Yalnızca `.ts`/`.tsx` değiştiyse OTA güncellemesi yeter.
- `package.json`, `app.json` veya eklenti listesi değiştiyse **yeni native build şart**.
  OTA tek başına gönderilirse uygulama eksik native modül yüzünden çöker.

Bu yüzden: **yeni native paket eklemeyin.** İhtiyaç varsa rapor edin, kendiniz
`package.json`'a dokunmayın. Sahada her zaman en az iki uygulama sürümü bulunur.

## Tasarım sistemi kuralları

Tercih değil, kural:

- Ham `TextInput` yazma → `Field` kullan.
- Ham renk kodu yazma → `colors.*` kullan. Aksi hâlde koyu tema bozulur.
- `StyleSheet.create` kullanma → `themedStyles((colors) => ...)` kullan.
- Elle gölge yazma → `colors.shadow` belirtecini yay (açık temada daha hafif).
- Tema koyu olduğunu varsayma → `colors.scheme` (`'dark' | 'light'`) ile dallan.
- Form içeren ham `ScrollView` kullanma → `KeyboardScroll` (ya da `Screen`).

## Klavye kuralları

Bütün uygulamayı etkileyen bir hata sınıfı olduğu için kalıcı:

- Sayı klavyesi açan alan varsa `<Screen doneBar>` ya da `<KeyboardDoneBar />` —
  sayı klavyesinde "enter" tuşu yoktur, kapatma yolu bırakılmalı.
- Modal ve alt sayfalarda `useKeyboardPad(insets.bottom + N)` + içeriğin arkasında
  `<DismissBackdrop />`.
- Arama alanlarında `returnKeyType="search"` + `onSubmitEditing={Keyboard.dismiss}`.
- `src/keyboard.ts` **web'de her zaman "kapalı" döner.** Klavye davranışı tarayıcı
  önizlemesinde doğrulanamaz; gerçek cihaz veya emülatör gerekir.

## Güvenlik

Supabase `anon` anahtarı tasarımı gereği kamuya açıktır ve kodda bulunur — koruma RLS
politikalarındadır. Buna karşılık **servis rolü anahtarı veya veritabanı şifresi
hiçbir koşulda depoya girmez, istenmez, loglanmaz, rapora yazılmaz.**

## Alan gerçeği

Makro oranı, kalori formülü, set/tekrar aralığı, hacim sınırı gibi her sayı
`knowledge/beslenme.md` ve `knowledge/antrenman.md` dosyalarından gelir. Bu dosyalarda
karşılığı olmayan bir sayıyı uydurmayın; karar gerektiğini rapor edin. **Bu iki dosyaya
ajanlar yazmaz** — imza insan uzmana aittir.

## Ajan kadrosu

`.claude/agents/` altında 8 ajan var: `ui-builder`, `domain-logic`, `data-sync` yazar;
`reviewer`, `verifier`, `nutrition-check`, `training-check` denetler; `release` dağıtır.
Tasarımı ve gerekçeleri: `docs/ajan-kadrosu.md`.

İki altın kural:

1. İki yazıcı ajan aynı dosyaya aynı anda dokunmaz. Paralellik dosya sınırında kurulur.
2. Yazan ajan kendi işini onaylamaz — `reviewer` ve `verifier` ayrı süreç olmak zorunda.

# Kilo Takip: Konumlandırma

Tarih: 2026-11-04
Girdi: `docs/inovasyon/rakipler-2026-11-04.md` (14 rakip, Türkiye ve global)
Kanıt kaynağı: `src/screens/`, `src/components/` ve dokunulan `src/*.ts` dosyaları, `supabase/functions/`, `knowledge/beslenme.md`, `knowledge/antrenman.md`

---

## 1. Özet

Kodda doğrulanan en güçlü farklılaşma, beslenme planı ile antrenman programının aynı hedef bilgisinden üretilmesidir; rakip raporundaki 14 store sayfasının hiçbirinde antrenman programı üretimi görülmedi (yalnızca store açıklamaları ve sınırlı profiller kontrol edildi). İkinci olarak tahlil dosyaları telefonda kalır, üçüncü olarak yemekler Türkçe adlarla tutulur; ancak besin değerlerinin doğruluğu denetlenmediği ve beslenme/antrenman kuralları henüz uzman onayı beklediği için doğruluk ya da güvenlik üstünlüğü iddia edilmez. Barkod, sağlık uygulaması senkronu, Apple Watch ve aralıklı oruç sayacı bizde yoktur ve bu alanlarda rakiplerin çoğunun gerisindeyiz.

## 2. Karşılaştırma tablosu

Değerler: **var**, **yok**, **kısmen**, **doğrulanmadı**.
`*` işaretli "yok" değerleri: rakip store açıklamasında ya da profilde görülmedi; uygulama içi içerik ve tam özellik listesi kontrol edilmedi. Bunlar kesin yokluk kanıtı değildir.

Sütunlar: Biz = Kilo Takip; D = Diyetkolik; DL = Diyet Listesi & Kilo Takibi; KT = Kalori Takip; SU = Scale Up; D7 = Diyet 7/24; FM = FitMi; FS = fatsecret; Y = Yazio; MFP = MyFitnessPal; LI = Lose It!; LF = Lifesum; MF = MacroFactor; CR = Cronometer; NM = Noom.

| Özellik | Biz | D | DL | KT | SU | D7 | FM | FS | Y | MFP | LI | LF | MF | CR | NM |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Antrenman programı üretimi (seviye, ekipman, süreye göre) | var | yok* | yok* | yok* | yok* | yok* | doğrulanmadı | yok* | yok* | kısmen | yok* | yok* | yok* | yok* | kısmen |
| Haftalık menü ve alışveriş listesi | var | kısmen | kısmen | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | var | var | var | doğrulanmadı | var | doğrulanmadı | doğrulanmadı | var |
| Kalori ve makro takibi | var | var | doğrulanmadı | var | var | var | doğrulanmadı | var | var | var | var | var | var | var | var |
| Kilo / trend grafiği | var | var | var | var | var | var | doğrulanmadı | var | doğrulanmadı | doğrulanmadı | var | doğrulanmadı | var | var | var |
| Su takibi | var | var | doğrulanmadı | var | var | var | doğrulanmadı | kısmen | var | var | doğrulanmadı | var | doğrulanmadı | doğrulanmadı | doğrulanmadı |
| Barkod ile kayıt | yok | var | doğrulanmadı | doğrulanmadı | doğrulanmadı | var | doğrulanmadı | var | var | kısmen | kısmen | var | var | var | doğrulanmadı |
| Yemek fotoğrafından besin tahmini | kısmen | doğrulanmadı | doğrulanmadı | var | kısmen | var | doğrulanmadı | var | var | var | var | var | kısmen | var | var |
| Yapay zekâ asistanı / koç | kısmen | doğrulanmadı | doğrulanmadı | var | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | var | doğrulanmadı | doğrulanmadı | kısmen | var | var |
| Aralıklı oruç sayacı | yok | var | doğrulanmadı | doğrulanmadı | doğrulanmadı | var | doğrulanmadı | doğrulanmadı | var | var | kısmen | doğrulanmadı | doğrulanmadı | kısmen | doğrulanmadı |
| Sağlık uygulaması senkronu (Apple Health, Fitbit, Garmin vb.) | yok | var | doğrulanmadı | doğrulanmadı | var | var | doğrulanmadı | var | kısmen | var | var | var | var | var | var |
| Tahlil dosyası saklama | var | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı |
| Antrenman kaydı (set ve tekrar, antrenman sırasında) | var | kısmen | doğrulanmadı | kısmen | doğrulanmadı | kısmen | doğrulanmadı | kısmen | doğrulanmadı | kısmen | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı |
| GLP-1 ilaç takibi | yok | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | var | var | doğrulanmadı | doğrulanmadı | doğrulanmadı | var |
| Türkçe arayüz | var | kısmen | kısmen | kısmen | kısmen | kısmen | doğrulanmadı | kısmen | var | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı |
| Türk mutfağı yemek kayıtları | var | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | var | doğrulanmadı | doğrulanmadı | kısmen | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı | doğrulanmadı |

Tablo notları:
- Biz sütunundaki "kısmen" değerleri: fotoğraf tahmini kodda var (`supabase/functions/food-photo/index.ts`) ama sunucuda anahtar tanımlı mı ve fonksiyon dağıtıldı mı doğrulanmadı. Yapay zekâ asistanı için istemci tarafında `EdgeProvider` tanımlı (`src/mini.ts`), sunucu fonksiyonunun (`supabase/functions/mini`) canlı durumu doğrulanmadı; yedek olarak `OfflineProvider` var.
- Rakip "Türkçe arayüz" değerleri: TR store sayfaları Türkçe, ama uygulama içi dil kontrol edilmedi; "kısmen" bu anlamda kullanıldı. Raporun kendi notu MFP, Lose It, Lifesum, MacroFactor, Cronometer ve Noom için Türkçe arayüzün doğrulanamadığını söylüyor.
- "Barkod" için rapor "tüm uygulamalarda var" diyor; ama rakip profillerinin özellik listeleri bunu desteklemiyor (örn. Kalori Takip, Scale Up). Tabloda profil metnine göre değer yazıldı; rapordaki genel ifade kullanılmadı.

## 3. Öne geçiren üç avantaj

**Avantaj 1: Beslenme planı ve antrenman programı aynı hedeften üretilir.**
Kullanıcı hedefini bir kez girer; antrenman programı üretimi (`src/programGen.ts`: bölünme, seviye, ekipman, seans süresi) ve beslenme tarafı (`src/dietGen.ts`: haftalık menü, alışveriş listesi) aynı uygulamada çalışır. `programGen.ts` hedef tipini `onboarding.ts` içinden alır (`GoalKey`).
Rakip karşılığı: 14 rakip profilinde antrenman programı üretimi görülmedi. MFP ve Noom'da antrenman kaydı ya da dersler var, üretilen program yok. Sınır: rakip özellik listeleri tam değil ve uygulama içi kontrol yapılmadı; "tek" iddiası yazılmaz.
Sınır: `knowledge/antrenman.md` seviye tanımlarını, split eşleşmelerini ve sakatlık kısıtlarını "onay bekliyor" olarak işaretliyor. Program üretildiği yazılabilir; "bilimsel olarak doğru" ya da "uzman onaylı" yazılamaz.

**Avantaj 2: Tahlil dosyaları telefonda kalır.**
`src/labs.ts` dosyaları uygulamanın kendi klasörüne kopyalar; `src/screens/SettingsScreen.tsx` (satır 339-340) "Tahlil dosyalarının kendisi yalnızca bu telefonda kalır" der. Kayıt bilgileri (notlar, dosya adı, tarih) hesaba bağlı olarak buluta yedeklenir (`src/sync.ts`).
Rakip karşılığı: tablodaki tüm rakip değerleri "doğrulanmadı". Yani bu bir üstünlük değil, rakipte kanıtlanamayan bir boşluk.
Sınır: Uygulama tahlili yorumlamaz; bu yüzden tahlil ile ilgili tıbbi iddia yazılmaz.

**Avantaj 3: Türkçe arayüz ve Türkçe adlı yemek kayıtları.**
`src/foods.ts` ve `src/recipes.ts` Türkçe yemek adları içerir (mercimek, bulgur, pilav, çorba, köfte vb.). Yazio'nun store yorumlarında Türk mutfağı eksikliği şikâyeti var; Diyet 7/24 Türk yemeklerini vurguluyor.
Rakip karşılığı: Türkçe arayüz için rakiplerin çoğu "doğrulanmadı". Diyet 7/24 ile rekabet edilebilir; üstünlük iddia edilmez.
Sınır: `knowledge/beslenme.md` bölüm 8'e göre besin verisi (`foods.ts`) denetlenmedi. Kapsam ya da doğruluk üstünlüğü yazılamaz; yalnızca "Türkçe adlarla kayıt" yazılabilir.

## 4. Eşit olduğumuz alanlar

Kalori ve makro takibi, kilo grafiği, su takibi, haftalık menü ve alışveriş listesi, fotoğrafla besin tahmini (dağıtım doğrulanınca), yapay zekâ koçluğu (rakiplerde yaygın). Bu alanlar öne çıkarılmaz.

## 5. Geride olduğumuz alanlar

- **Barkod ile kayıt:** kodda barkod yok (`src/` içinde arandı). Rakiplerin çoğunda var.
- **Sağlık uygulaması senkronu:** kodda Apple Health, Health Connect veya Google Fit referansı yok. On rakipte var, Yazio'da kısmen (Pro ile Fitbit/Garmin).
- **Apple Watch:** kodda watch uygulaması yok. Fatsecret ve Cronometer'da var; Kalori Takip yorumunda Watch'ta görünümün eksik olduğu belirtiliyor.
- **Aralıklı oruç sayacı:** kodda yalnızca öğün kalıbı açıklaması var (`DietSetupScreen.tsx`, "16:8 gibi aralıklı beslenme kalıbı"). Sayaç yok. Dört rakipte var, ikisinde (Lose It, Cronometer) Premium/Gold kapsamında.
- **GLP-1 takibi:** yok. MFP, LI ve NM'de var.
- **Canlı yapay zekâ asistanı:** istemci hazır, sunucu tarafı doğrulanmadı.
- **Hesap silme:** kodda uygulama içi hesap silme akışı bulunamadı. Mağaza kurallarında hesap açılan uygulamalarda bunun gerekebileceği için insan kontrolü gerekir (bkz. Bölüm 7).
- **Ücretli katman:** kodda satın alma veya abonelik kodu yok. Rakiplerin çoğu abonelik kullanıyor; fiyat modeli kararı insanda.

## 6. Mağaza açıklaması taslakları

Her iki taslakta sağlık veya kilo sonucu vaadi yoktur. Doğrulanabilir özellikler kullanılmıştır. Fotoğraf analizi ve yapay zekâ asistanı, dağıtımı ve gizlilik metni netleşmeden taslağa alınmadı.

**Taslak A (genel tanıtım):**
"Kilo Takip; beslenme, antrenman, su, kilo ve ölçü kayıtlarını tek uygulamada tutar. Girdiğiniz hedefe göre bir beslenme planı ve antrenman programı üretir, haftalık menüden alışveriş listesi çıkarır. Tahlil dosyalarınız telefonunuzda kalır; kayıtlarınız hesabınıza bağlı olarak buluta yedeklenir. Arayüz Türkçedir. Uygulama tıbbi tavsiye vermez; sağlık durumunuz için hekiminize danışın."

**Taslak B (Türk mutfağı odaklı):**
"Yemek kayıtlarını Türkçe adlarla tutun, günlük öğünlerinizi ve haftalık menünüzü planlayın. Hedefinize göre beslenme planı ve antrenman programı birlikte hazırlanır; antrenman sırasında setlerinizi kaydedin. Tahlil dosyalarınızı uygulamaya ekleyin: dosyalar yalnızca telefonunuzda saklanır. Beslenme planı ve antrenman programı bir sağlık tavsiyesi değildir."

## 7. İnsan kararı gereken noktalar

1. **Antrenman kuralları onay bekliyor** (`knowledge/antrenman.md`): seviye tanımları, split eşleşmeleri, sakatlık kısıtları ve haftalık hacim sınırı tanımlı değil. Mağaza metninde antrenman programı yazılmadan önce bu onay alınmalı.
2. **Beslenme kuralları onay bekliyor** (`knowledge/beslenme.md`): BMR, TDEE, kalori tabanı, öğün dağılımları, diyet tarzı çarpanları ve besin verisi diyetisyen teyidi bekliyor. "Beslenme planı" ifadesi bu teyit sonrası kesinleşmeli.
3. **Sakatlık filtresi kullanıcıya açık değil:** `CAUTIONS` tanımlı ve `programGen.ts` bu filtreyi destekliyor, ama `SportSetupScreen.tsx` filtreyi her zaman boş (`cautions: []`) geçiyor. Bu, güvenlik açısından önemli bir kararsızlık: filtre açılacak mı, ya da kaldırılacak mı? Karar olmadan mağaza metninde sakatlık güvenliğine ilişkin hiçbir ifade yazılmamalı.
4. **Fotoğraf analizi:** Fotoğraf, Supabase Edge Function üzerinden Anthropic API'ye gönderiliyor (`supabase/functions/food-photo/index.ts`). Sunucuda ANTHROPIC_API_KEY tanımlı mı ve fonksiyon dağıtıldı mı doğrulanmadı. Dağıtım olursa gizlilik metninde bu veri akışı açıkça belirtilmeli.
5. **Yapay zekâ asistanı (Mini):** sunucu fonksiyonunun canlı durumu doğrulanmadı.
6. **Hesap silme:** uygulama içi hesap silme yoksa mağaza uyumu için kontrol edilmeli.
7. **Gizlilik metni:** veriler buluta yedekleniyor, tahlil dosyaları cihazda kalıyor, fotoğraflar Anthropic'e gönderiliyor. Bu üç bilgi kullanıcıya nasıl anlatılacak?
8. **Fiyat modeli:** kodda ücretli katman yok. Ücretsiz mi, abonelik mi, reklam mı? Rakip fiyat karşılaştırması bu karara bağlı.
9. **Eksik alanlar:** barkod, sağlık senkronu, Apple Watch ve aralıklı oruç sayacı yol haritasında mı? Bu karar tanıtım metnindeki "yok" alanlarını değiştirir.

## 8. Rakip verisi eksik kalan ve kanıtlanamayan argümanlar

- **Tahlil saklama "tek" değildir denemez:** rakip profilleri tam özellik listesi vermiyor; tabloda tüm rakipler "doğrulanmadı".
- **Antrenman üretimi "tek" iddiası:** 14 store sayfasında görülmedi; uygulama içi ve Play tarafı kontrol edilmedi. Ayrıca rapor kendisi "antrenman programı üretimi görülmedi" diyor, bu bir kesin yokluk kanıtı değil.
- **Türk mutfağı "en iyi" iddiası:** kanıt yok. Besin verisi denetlenmedi, rakip kapsamı ölçülmedi.
- **Barkod "tüm uygulamalarda var" ifadesi:** rapor kendi profilleriyle çelişiyor; kullanılmadı.
- **Fiyat karşılaştırması:** fiyatlar storefront'a göre değişiyor, birçok deneme süresi bulunamadı; fiyat üstünlüğü yazılmadı.
- **Puan ve sıralama:** rapor değerlendirme sayılarını kullandı ama Play verisi üçüncü taraftan (appgoblin), bazı Play sayfaları okunamadı. Puan karşılaştırması mağaza metnine girmedi.
- **Yorum örnekleri:** store başına 2-5 yorum. Şikâyet ve övgü maddeleri pazar temsili değil; hiçbir argüman bunlara dayandırılmadı.
- **Kilo Takip'in güvenliği:** `knowledge/` dosyaları onay beklediği için güvenlik ya da sağlık üstünlüğü yazılmadı.

## 9. Kaynak dosyalar

- `C:/dev/claude/Kilo Takip/kilo-takip/src/labs.ts`
- `C:/dev/claude/Kilo Takip/kilo-takip/src/screens/LabsScreen.tsx`
- `C:/dev/claude/Kilo Takip/kilo-takip/src/screens/SettingsScreen.tsx`
- `C:/dev/claude/Kilo Takip/kilo-takip/src/programGen.ts`
- `C:/dev/claude/Kilo Takip/kilo-takip/src/exercises.ts`
- `C:/dev/claude/Kilo Takip/kilo-takip/src/screens/SportSetupScreen.tsx`
- `C:/dev/claude/Kilo Takip/kilo-takip/src/dietGen.ts`
- `C:/dev/claude/Kilo Takip/kilo-takip/src/foods.ts`
- `C:/dev/claude/Kilo Takip/kilo-takip/src/foodPhoto.ts`
- `C:/dev/claude/Kilo Takip/kilo-takip/src/mini.ts`
- `C:/dev/claude/Kilo Takip/kilo-takip/supabase/functions/food-photo/index.ts`
- `C:/dev/claude/Kilo Takip/kilo-takip/src/sync.ts`
- `C:/dev/claude/Kilo Takip/kilo-takip/knowledge/beslenme.md`
- `C:/dev/claude/Kilo Takip/kilo-takip/knowledge/antrenman.md`

# Kilo Takip: dört soruya fikir kararı

Tarih: 2026-11-05. Yazan: inovasyon-fikir-uretici. Uygulama kodu değiştirilmedi.

**Kanıt sınırı.** Bu rapor üç kaynağa dayanır: kod okuması (dosya ve satır referansları aşağıda), `docs/inovasyon/rakipler-2026-11-04.md` (store sayfalarından, 2–5 yorumluk örnekle) ve `docs/inovasyon/tasarim/animasyon/*-hareket.md` belgeleri. Hiçbir öneri cihazda çalıştırılmadı, kullanıcı testi yapılmadı, gerçek kullanım verisi yok. Edge function'ın canlı ortamda çalışıp çalışmadığı kodla doğrulanamadı (Supabase secret ve dağıtım durumu repoda yok). Native build gerektiren maddeler CLAUDE.md OTA kısıtına göre yazıldı; `package.json` değişikliği önerilmiyor, yalnızca maliyet belirtiliyor.

## Önceliklendirilmiş özet

| # | Soru | Öneri | Maliyet | Native build? | Kanıt düzeyi |
|---|---|---|---|---|---|
| 1a | Spor | Dinlenme bitiş bildirimi (zamanlanmış, mevcut `expo-notifications` kalıbıyla) | küçük | hayır (OTA) | düşük: kod kanıtı var, kullanıcı verisi yok |
| 1b | Spor | Bildirimden set kaydı (Yaptım / Atla düğmeleri) | küçük-orta | hayır, ama iki platformda cihaz testi şart | düşük |
| 1c | Spor | Kilit ekranı / Live Activity | büyük | evet (iOS ActivityKit, Android ayrı) | düşük |
| 2 | Diyet | Bugünün menüsü: tek kartta öğünler, "bu güne özel" işareti ve iki düzenleme yolunun açık adları | küçük | hayır (OTA) | düşük-orta: kod okuması, metin kararı kullanıcı testi ister |
| 3 | Hızlı öğün ekle | Tek akış: "Öğün ekle" açılır, arama önde, kamera ikonu yanda. Soru sorulmaz | küçük | hayır (OTA) | düşük: rakip sinyali zayıf, A/B yok |
| 4 | Fotoğrafla kalori | Mevcut özelliği MealSheet'e bağla; tahmin doğruluğunu ölç, sonra kalibre et | küçük (bağlama) / orta (ölçüm) | hayır (OTA) | yok: doğruluk hiç ölçülmedi |

Önerilen sıra: 3, 2, 1a, 4 (ölçüm), 1b, sonra 1c ayrı bir native build döneminde.

---

## Mevcut durum (kodda doğrulandı)

**Spor.** `src/screens/GymModeScreen.tsx` (861 satır) salon modunu içeriyor: "detay" ve "hızlı" modu (hızlı modda program hareketine dokununca işaretlenir, "hepsini işaretle" düğmesi var), taslak kaydı ve uygulama arka plandan dönünce geri yükleme (`AppState`). `addSet` son setin ağırlık ve tekrarını kopyalıyor (satır 219). Dinlenme sayacı yok; `sport-hareket.md` S16 bunu "planlı, kodda yok" diye işaretliyor. Bildirimden set kaydı yok. `expo-notifications` ~58.1.6 kurulu ve öğün, su, ölçüm hatırlatmaları zamanlanıyor (`src/notifications.ts`), ancak bildirim kategorisi / aksiyon düğmesi kullanılmıyor (kaynakta `setNotificationCategoryAsync` yok). iOS için `targets/widget` (KiloWidget.swift) ve `src/widgetSync.ts` mevcut; App Group `group.com.kaanerturkuner.kilotakip`.

**Diyet.** `src/screens/DietScreen.tsx`: gün seçici (‹ › ve takvim), dört öğün kartı (Yedim / Atladım doğrudan kartta), öğüne dokununca `MealSheet` açılır. `MealSheet` içinde "düzenle" moduna geçilince "Besin ekle" (`FoodPicker`) ve miktar değişikliği çıkar; `changedNote` ile günün planından sapıldığı gösterilir ve "plana dön" (`backToPlan`) var. Haftalık menü ayrı: `MenuEditorScreen` (gün gün, öğün öğün). Menü kurulumu `DietSetupScreen` ile: öğün sayısı (3–6), kısıtlar, tarz, sevilmeyenler, hızlı yemek, tatlı ara öğün. `dietGen.ts → generateWeekMenu` üretir. `dietLog.ts → dayMeals` plan ile günlük kaydı birleştirir.

**Fotoğraf.** Ana ekranda iki düğme (`HomeScreen.tsx` 728–746): "Fotoğraf çek" ve "Fotoğraf seç", ikisi de `FoodPhotoScreen`'i açar. Ekran satırları gösterir, her satırı dahil/hariç yapar, adını ve miktarını düzenlemeye izin verir, öğün seçtirir, `setMealItems(todayKey(), ...)` ile kaydeder. Üç kısıt var (aşağıda Soru 3 ve 4).

**Fotoğraf fonksiyonu.** `supabase/functions/food-photo/index.ts`: JPEG/PNG/WebP/GIF girdi (istemci 4,4 MB, sunucu 6 M karakter sınırı), `lang` alanı, model `claude-haiku-5-5` (ortam değişkeni `FOOD_MODEL` ile değişir), tek araç `report_foods`, `max_tokens` 1200, `effort: low`. Çıktı `sanitize` ile temizlenir: en fazla 12 satır, her alan sınırlı. `ANTHROPIC_API_KEY` yoksa 503 döner. İkinci mod: ad + miktar + birim verilirse tek besinin değerini tahmin eder (`estimateFood`).

---

## Soru 1. Spor: uygulamayı açmadan set kaydı

**Hedef:** antrenman sırasında uygulamanın açılmasını gerektiren adım sayısını azaltmak.

**1a. Dinlenme bitiş bildirimi (önerilen ilk adım).**
- Ne yapar: bir set bitince dinlenme süresi kadar sonra "Sıradaki set: Bench 80 kg × 8" bildirimi gelir. Kullanıcı telefonu kilidi açmadan süreyi ve sıradaki seti görür.
- Neden biz: planlı S16 zaten bunu istiyor; rakip raporunda antrenman programı üretimi görülmedi. Bildirim, mevcut su ve öğün hatırlatmalarıyla aynı kalıpta (`DATE` tetikleyici) kurulabilir.
- Maliyet: küçük. Yeni paket yok, `expo-notifications` zaten native build'de. JS-only, OTA ile gider.
- Risk: iOS ve Android'de bildirim izni reddedilirse işlev hiç çalışmaz; antrenman dışında yanlış zamanda bildirim gelirse rahatsız eder; set kaydı değil yalnızca hatırlatma olduğu için kullanıcı yine uygulamayı açıp girmek zorunda. Ayrıca dinlenme süresi kullanıcıya göre değişir, varsayılan değer uydurulmamalı; bu bir antrenman kararı, `knowledge/antrenman.md` içinde karşılığı kontrol edilmeli.
- Ölçüt: set başına uygulamayı açma sayısı (salon oturumu başına), dinlenme bildirimine dokunma oranı.

**1b. Bildirimden set kaydı (Yaptım / Atla).**
- Ne yapar: dinlenme bildirimine "Yaptım" ve "Atla" düğmeleri eklenir. "Yaptım" aynı ağırlık ve tekrarla seti taslağa yazar.
- Neden biz: rakipların hiçbiri antrenman setini bildirimden kaydetmiyor (rakip raporunda antrenman kaydı kapsamı zayıf); ama bu, gerçek talep olduğunun kanıtı değil.
- Maliyet: küçük-orta. `expo-notifications` kategori API'si mevcut modülde; ancak uygulama kapalıyken aksiyonun işlenmesi iOS ve Android'de farklı davranabilir ve cihazda doğrulanmalı. Yeni native paket gerekmez, ama bu yaklaşımın tekrar eden test gerektirmesi maliyeti artırır.
- Risk: uygulama sonlandırılmışken aksiyon taslağa yazılmayabilir (veri kaybı riski: taslak, `GymModeScreen`'deki yerel taslakla çakışabilir); yanlış set yazılması. Kullanıcı ağırlık değiştirdiyse bildirim "Yaptım" ile eski değeri yazar. Bu nedenle ağırlık düzenlemesi uygulama içinde kalmalı.
- Ölçüt: aksiyonla kaydedilen set yüzdesi, aksiyonla kaydedilip sonra düzeltilen set yüzdesi (yanlış kayıt göstergesi).

**1c. Kilit ekranı / Live Activity.**
- Ne yapar: iOS kilit ekranında ve Dynamic Island'da o anki hareket, set ve dinlenme sayacı; Android'de kalıcı bildirim.
- Neden biz: rakip raporunda Live Activity açıkça görülmedi; Scale Up kilit ekranından su ekleme ve widget sunuyor (rakip raporu, bölüm 3.1). Bu, kilit ekranı kullanımının rakiplerde var olduğunu gösterir, Live Activity'nin değerini kanıtlamaz.
- Maliyet: büyük. iOS için ActivityKit ve `targets/` altında yeni uzantı (mevcut `@bacons/apple-targets` kalıbı kullanılabilir ama yeni native kod ve yeni build gerekir). Android için ayrı kalıcı bildirim ya da foreground service; bu `expo-notifications` ile yeterli olup olmadığı doğrulanmadı. OTA ile gönderilemez: `CLAUDE.md` kuralı gereği yeni native build ve mağaza sürümü.
- Risk: yeni native kod; iki platformda ayrı bakım; eski sürümlerde modül yokken çökme riski (widget uyarısındaki kalıp uygulanmalı: JS tarafında varlık kontrolü).
- Ölçüt: kilit ekranı açılma sayısı ve set kaydı süresi; bu, 1a ve 1b'den sonra ölçülmeden önerilmiyor.

**Tıklama sayısı hakkında.** Mevcut hızlı modda bir hareketi işaretlemek tek dokunuş, her set için ağırlık ve tekrar girişi ayrı alanlar (`TextInput`). Tam tıklama sayısı cihazda ölçülmedi; bu nedenle "az tıklama" hedefi için bir ölçüm yapılmadan kesin bir sayı verilmiyor.

---

## Soru 2. Diyet: o günkü menü nasıl görünür ve düzenlenir

**Mevcut akış.** Kullanıcı gün seçer, dört öğün kartını görür, kartta Yedim ya da Atladım basar. Öğün ayrıntısında düzenleme açılır; günlük değişiklik `setMealItems` ile gün kaydına yazılır (plan değişmez), "plana dön" ile geri alınır. Haftalık plan ayrı menü düzenleyicisinden değişir.

**Sorun.** İki düzenleme yolu var ama adları ayrı değil: günlük değişiklik ile haftalık menü değişikliği arasında kullanıcıya açık bir ayrım yok. Ayrıca bir güne özel öğün eklemenin (dışarıda yemek, ara öğün) kolay yolu yok. Bunun veri modelinde mümkün olup olmadığı (`MealLog` ve `dayMeals` davranışı) bu raporda okunmadı.

**Öneri.**
- Öğün ayrıntısında, günlük değişiklik varsa "Bu güne özel" rozeti (zaten `changedNote` var; metni nötr ve açık yazmak).
- Öğün ayrıntısında "Bu gün için öğün ekle" girişi ve "Plana dön" (mevcut). Haftalık düzenleyici için ayrı bir etiket: "Haftalık menüyü düzenle". İki etiketin farkı kullanıcıya tek cümleyle yazılmalı.
- Gün kartında çok öğünlü gösterim kalır; psikoloji raporundaki kalori aşımı kuralı (D14: nötr dil, kırmızı yok) korunur.

**Maliyet.** Küçük (metin ve bir giriş noktası). Gün öğünü ekleme veri modeline dokunursa orta. Her ikisi de OTA ile gider (`.ts/.tsx`).

**Risk.** `dietGen.ts`'deki kısıtlar (`foods.ts → allowed()`) günlük eklemede de uygulanmalı; aksi halde kısıt sızıntısı, `knowledge/beslenme.md` §7 bunu "kabul edilemez" sayıyor. Günlük eklenen besin kısıtı ihlal ederse kullanıcı fark etmez. Ayrıca "Yeniden kur" (`DietSetupScreen`) haftalık menüyü sıfırlıyor mu, günlük düzenlemeleri siliyor mu, bu koddan kesin okunmadı; kontrol edilmeli.

**Ölçüt.** Gün başına "plana dön" ve günlük düzenleme sayısı; haftalık düzenleyiciye giden kullanıcıların oranı (etiket netliği göstergesi).

---

## Soru 3. Hızlı öğün ekle: fotoğraf mı, elle mi

**Mevcut durum.** Ana ekranda fotoğraf düğmeleri var ama elle ekleme kısayolu yok. Elle ekleme yalnızca öğün ayrıntısı → düzenle → besin ekle → arama → miktar yolunda: birden fazla dokunuş.

**Karar: tek akış.** "Öğün ekle" dokunulunca doğrudan arama ve besin seçici açılır. Sorulmaz. Kamera ikonu arama kutusunun yanında durur ve fotoğraf akışına tek dokunuşla geçilir. Son kullanılan ve sık besinler üstte listelenir.

**Gerekçe.**
- Soru sormak her kayıtta ek bir dokunuş ve karar yükü demek. Fotoğraf akışı ise her durumda bir inceleme adımı gerektiriyor (satırları onaylamak). Yani fotoğraf her zaman daha hızlı değil; hangi yolun hızlı olduğu öğünün türüne bağlı.
- Kullanıcı önce hangi besin olduğunu biliyorsa (tekrar eden kahvaltı, paketli besin) arama daha hızlı. Fotoğraf yeni ya da karmaşık tabaklarda daha iyi.
- Bu iki durum, kullanıcının önce yazıp sonra kameraya geçebildiği tek akışla birlikte karşılanır.

**Kanıt düzeyi: düşük.** Rakip raporuna göre fotoğrafla kayıt 9 uygulamada görülüyor (bölüm 4); bu bir sinyal, ama store açıklamaları yalnızca özellik listesi, kullanım sıklığı değil. Hiçbir A/B testi ya da kullanıcı verisi yok. Bu karar bir tasarım tercihi olarak alınmalı ve ölçülmeli.

**Ölçüt.** Öğün başına kayıt süresi (ilk dokunuştan kaydetmeye), elle ve fotoğraf yoluyla kayıt oranı, kayıt sonrası silinen satır oranı.

**Mevcut iki sorun (tek akışa geçmeden önce düzeltilmeli).**
- `FoodPhotoScreen.tsx` satır 114: `dayMeals(plan, dietLogs, todayKey())` ve satır 254: `setMealItems(todayKey(), ...)`. Fotoğrafla eklenen besin her zaman bugüne yazılır; takvimden seçilmiş başka bir gün için kullanılamaz.
- Satır 346: menü yoksa "Bugün için menü yok. Önce menüyü kur." gösterilir ve kayıt yapılamaz. Menüsü olmayan kullanıcı fotoğraf özelliğini kullanamaz; bu bir kayıp durumu. Öğün seçmek yerine "Öğün yok" durumunda bir "Ek öğün" seçeneği önerilir (Soru 2 ile birlikte).

---

## Soru 4. Fotoğrafla kalori hesabı: mevcut durum ve diyete bağlama

**Özellik var mı?** Evet, kod yolu tam: `FoodPhotoScreen` → `foodPhoto.ts → analyzeFoodPhoto` → Supabase `food-photo` → Anthropic (`claude-haiku-5-5`, araç kullanımı) → `sanitize` → istemciye `items`. Kullanıcı onaylamadan hiçbir şey kaydedilmiyor (kod yorumu ve `save` akışı bunu doğruluyor).

**Çalışıyor mu?** Kodla doğrulanamadı. İki koşul gerekir: (a) Supabase'de `ANTHROPIC_API_KEY` secret'ı tanımlı olmalı (yoksa 503, istemci "yapılandırılmamış" mesajı gösterir); (b) fonksiyon dağıtılmış olmalı (`supabase functions deploy food-photo`). Repo bunları göstermiyor. Bu iki şey ürün sahibi tarafından kontrol edilmeli.

**Girdi.** Bir fotoğraf (JPEG, PNG, WebP veya GIF; istemci 4,4 MB'a kadar) ve uygulama dili. Alternatif olarak ad + miktar + birim (tahmin modu).

**Çıktı.** En fazla 12 besin: ad, miktar, birim (g, ml veya adet), kcal, protein, karbonhidrat, yağ. Sunucu her alanı aralığa göre kırpar; kcal 0–3000, makrolar 0–500.

**Önemli açıklar ve eksikler (kod okumasından).**
1. **Enerji tutarlılığı kontrol edilmiyor.** `knowledge/beslenme.md` §8, besin verisi için `protein×4 + karb.×4 + yağ×9` değerinin beyan edilen kcal'in ±%15'i içinde olmasını istiyor. Bu kural yalnızca `foods.ts` için tanımlı (nutrition-check); AI çıktısına uygulanmıyor. Bu, istemci tarafında basit bir kontrolle (sadece uyarı, kaydı engellemeden) eklenebilir. Eşik kararı diyetisyen onayı gerektirir.
2. **Doğruluk ölçülmedi.** Model çıktısının gerçek tartılmış değerlere yakınlığı hiç test edilmemiş. Bu, kalori kararı için en büyük boşluk.
3. **Havuz eşleşmesi yalnızca ad değişince çalışıyor.** Fotoğraftan gelen satırlar `source: 'photo'` ile AI değerini taşıyor; `findPoolFood` yalnızca kullanıcı adı elle değiştirince devreye giriyor. Havuz verisi de `beslenme.md` tablosunda "denetlenmedi" olarak işaretli, yani havuza eşleştirmek doğruluğu kendiliğinden artırmaz.
4. **Dil.** Havuz adları Türkçe, `findPoolFood` `tr-TR` normalizasyonu kullanıyor; uygulama dili İngilizce ise AI adları İngilizce gelir ve havuz eşleşmesi kaçar. Bu küçük, ama yanlış kayıt riski taşır.
5. **Gizlilik.** Yemek fotoğrafı üçüncü taraf modele (Anthropic) gönderiliyor. Fotoğrafta kişi ya da mekân görünürse bu da gider. Bu bir ürün ve gizlilik kararı; insan kararı bölümünde.
6. **Sağlık iddiası.** Fotoğraftan kalori tahmini, kalori sayımına dayalı kararlar için yeterli olup olmadığı belli değil. "Uzman onayı gerekir" işaretiyle sunuluyor.

**Diyet ekranına bağlama (önerilen).**
- `MealSheet` düzenle modunda (`diet.addFood` yanına) "Fotoğrafla ekle" girişi. `FoodPhotoScreen`'e öğün ve tarih önceden verilir (şimdi yalnızca `back` alıyor; tarih parametresi eklemek küçük bir değişiklik).
- Sonuç zaten `Food` biçiminde (`name, kcal, p, c, f`) ve isim "X 2 adet" kuralıyla yazılıyor; `setMealItems` ile doğrudan öğün satırına dönüşüyor. Yani veri tarafı uyumlu.
- Tahmin olduğu satırda belli olmalı: mevcut `diet.photo.src.photo` metni bunu zaten söylüyor; günlük özetinde de "tahmini" rozeti.

**Ölçüm protokolü (kalibrasyon için).**
- 30 öğün, her biri tartılmış referans değerle (mutfak terazisi).
- Ölçüt: kcal için ortalama mutlak yüzde hata ve %15 içinde kalma oranı; makrolar için aynı.
- Eşik ve kabul kriteri diyetisyen tarafından belirlenir. Bu rapor bir eşik önermiyor.

**Maliyet.** Bağlama küçük (OTA). Ölçüm orta (zaman ve tartı). Model değiştirmek (`FOOD_MODEL`) sunucu tarafında, istemci sürümü gerektirmez.

---

## İnsan kararı gerekenler

- **Dinlenme süresi varsayılanı** (1a): antrenman alanı kararı, `knowledge/antrenman.md`.
- **Bildirimden set kaydı** (1b): kısmi kayıt ve yanlış kayıt riskini kabul etmek ürün kararı.
- **Live Activity** (1c): yeni native build ve mağaza sürümü için zamanlama kararı.
- **Günlük öğün ekleme** (Soru 2): kısıtların günlük eklemede de uygulanması ve veri modeli değişikliği.
- **Fotoğraf tek akış** (Soru 3): tasarım tercihi; kanıt düzeyi düşük, ölçülmeli.
- **Kalori tahmini eşiği ve doğrulama** (Soru 4): diyetisyen onayı. `beslenme.md` ajanlar tarafından değiştirilmez.
- **Fotoğrafın üçüncü tarafa gönderilmesi** (Soru 4): gizlilik metni ve kullanıcı bilgilendirmesi.
- **Edge function'ın canlı durumu** (Soru 4): Supabase secret ve dağıtım kontrolü, ürün sahibi.
- **Yeniden kur'un günlük düzenlemeleri silip silmediği** (Soru 2): kod okumasıyla doğrulanamadı.

## Not: önceki rapordaki acil bulgu

`docs/inovasyon/fikirler-2026-11-04.md` "Önce: acil bulgu" bölümü, `SportSetupScreen.tsx` satır 100'de `cautions: []` sabitini bildiriyordu. Bu depoda şu an satır 101'de `cautions: settings.cautions` ve satır 105'te `injury.value.cautions` görünüyor; yani bulgu güncel kodda aynen geçerli değil. Düzeltmenin tam kapsamı bu raporda incelenmedi.

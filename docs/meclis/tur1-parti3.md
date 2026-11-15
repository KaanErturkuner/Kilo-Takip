# Tur 1 — Parti 3: Merak ve bağlılık (açılış savunması)

Tarih: 2026-11-05. Yazan: Parti 3 savunucu ajanı. Yalnızca bu dosya yazıldı; uygulama kodu değiştirilmedi.

**Kanıt sınırı.** Bu metin statik kod okumasına, `docs/` altındaki belgelere ve `grep` taramalarına dayanır. Uygulama cihazda çalıştırılmadı; kullanım verisi (analitik, oturum sayısı, Mini mesaj sayısı) depoda yok, bu yüzden "ne kadar kullanılıyor" soruları kanıtsız kaldı. `HomeScreen.tsx` (932 satır), `DietScreen.tsx`, `ChartScreen.tsx` ve `MenuScreen.tsx` tamamı okunmadı; ilgili bölümler tarandı. Dil dosyalarında yalnızca Türkçe metinler okundu; diğer diller `grep` ile kontrol edildi. `src/components/Mosaic*` diye bir dosya yok: Mozaik bileşeni `src/components/ui.tsx` içinde (`MOSAIC_GAP` 459, `Mosaic` 478, `MosaicTile` 555). Widget Swift kodu okundu ama derlenmedi.

---

## 1. Partinin temel önermesi

1. **Merak uygulamanın kendi değerinden gelsin.** Yeni bilgi (Mini'nin günlük özeti, "sıradaki" adım, rozetin sonraki hedefi) kullanıcıya bir şey öğretsin ya da bir sonraki adımı göstersin. Süs ve yapay ödül ikinci plandadır.
2. **Bağlılık birikimden gelsin, seriden değil.** Seri kırılınca değer kaybolur ve baskı üretir. Birikim (toplam antrenman, toplam su günü, rozet) geri alınamaz bir değer taşır ve kayıp hissi yaratmaz. Kodda bu ilke zaten var: `src/achievements.ts` 12–13. satır, "Sayılar toplamdır, seri değildir".
3. **Hiçbir geri bildirim ceza, suçlama ya da kırmızı uyarı olmasın.** Bildirimler kullanıcının seçtiği, gerçek bir eylemle susan ve kapatılabilir bildirimler olsun.
4. **Hareket bilgi taşısın; süs olmasın.** Sürekli döngüler ve konfeti yok. "Hareketi azalt" tercihi zorunlu. Bu, kendi animasyon belgelerimizin kararıdır (`docs/inovasyon/tasarim/animasyon/ana-hareket-v2.md` 68–73. satır).
5. **Merak kayıt doğruluğunu bozmasın.** Tek dokunuşla "hepsi yapıldı" gibi sahte ilerleme üreten her mekanik, bağlılığı da veriyi de zedeler.

---

## 2. Ekran bazında merak ve geçiş değerlendirmesi

### 2.0 Geçişler ve gezinme (`App.tsx`)

- **En iyi:** İlk açılışta tanıtım turu kendiliğinden başlıyor (`App.tsx` 277–291), Mini anlatıcı olarak konuşuyor (`src/tour.tsx` 28–29). Bu, yeni kullanıcıda merak uyandırmanın ucuz ve dürüst yolu. Sekme durumu "Bugün" sekmesini, Bugün'den açılan ekranlarda da yakıyor (`App.tsx` 61, 249).
- **En kötü:** Ekran geçişi animasyonsuz, sert kesme. Ekranlar koşullu render ile değişiyor (`App.tsx` 216–236); animasyon içeren dosyalar arasında `App.tsx` yok. Ayrıca kod tabanında `BackHandler` yok (grep). Android donanım geri tuşunun alt ekranlardan ana ekrana mı, uygulamadan çıkışa mı gittiği cihazda doğrulanmadı; kodda yönetilmiyor.
- **Puan (merak/geçiş):** 2. Gerekçe: geçişler sessiz, menüde 12 ekran (`App.tsx` 57–58, 63–76) var ama keşif yolu sınırlı.

### 2.1 Bugün (`src/screens/HomeScreen.tsx`)

- **En iyi:** Üç halka (beslenme, su, antrenman) her birinin yanında değer ve birim gösteriyor (`HomeScreen.tsx` 540–568). Hafta şeridinde gün işareti hem renk hem biçimle veriliyor (`dayMark`, erişilebilirlik gereği). Satıra dokununca ilgili ekrana gidiliyor.
- **En kötü:** Ana ekranın kalori halkası ve kalan kalori değeri, bu taramada kırmızı/ceza dili açısından doğrulanmadı; ancak kalan kaloriyi merkeze koyan bir yapı var ve `DietScreen.tsx` 648'deki "aştın" metni aynı mantığı taşıyor. Kanıt düzeyi: düşük.
- **Puan (merak/geçiş):** 3.

### 2.2 Spor (`src/screens/SportScreen.tsx`)

- **En iyi:** Özet mozaiği ay sayısını, süreyi ve haftalık hedefi birikim olarak gösteriyor (`SportScreen.tsx` 338–400; ay ve süre `stats`, 184–199). Dil "bu ay 12 antrenman" gibi toplam üzerinden kurulu.
- **En kötü:**
  - **SERİ kutucuğu ve alev** (`SportScreen.tsx` 397–400, `StreakFlame.tsx` 23–27): ardışık gün sayısı, kırılınca alev soğuk çiziliyor (`StreakFlame.tsx` 23–25). Bu kayıp dilidir. Psikoloji kararımız (`docs/inovasyon/psikoloji-karar-2026-11-05.md` 134. satır) "kilo kaydını seri ile bağlamak" öneriyi reddediyor; kodda spor serisi ise zaten var. Karar ile kod tutarsız.
  - **Tek dokunuşla "hepsi yapıldı"** (`SportScreen.tsx` 211–213 `markTodayDone`, 411–415 seri kutucuğunun düğmesi): seri kutucuğu, bugünün yapılmamış tüm planlarını tek dokunuşla yapıldı işaretliyor. Seri sayısı böylece antrenman yapılmadan artabilir. Bu hem veri doğruluğunu bozar hem de "sahte ilerleme" üretir.
  - **Sürekli titreyen alev ve üç günden sonra nabız atan hale** (`StreakFlame.tsx` 43 ve 60. satırlardaki sonsuz döngüler). Hareketi azalt desteği yok.
- **Puan (merak/geçiş):** 2.

### 2.3 Diyet (`src/screens/DietScreen.tsx`)

- **En iyi:** "Yedim / Atladım" tek dokunuşla işaretleniyor; rakam sayısal olarak yumuşak değişiyor (`DietScreen.tsx` 359 ve 66 çevresindeki yorum). Öğün işaretleme alt sayfa değil, ekranda.
- **En kötü:** Hedef aşımında "Hedefi aştın" ve "Hedefin X kcal üzerinde" metni (`src/i18n/locales/diet.ts` 75 ve 78; `DietScreen.tsx` 648). Kalan kalori büyük rakamla merkezde. Bu, psikoloji raporunun K1 riskiyle örtüşüyor (`psikoloji-karar-2026-11-05.md` 15 ve 130): yeme bozukluğu eğilimi olan kullanıcılar için kalori aşımı ceza gibi okunabilir. Renk kodunun kırmızı olup olmadığı bu dosyada doğrulanmadı.
- **Puan (merak/geçiş):** 3.

### 2.4 Su (`src/screens/WaterScreen.tsx`)

- **En iyi:** Seri yoksa metin nötr: "Hedefi yakala" (`src/i18n/locales/water.ts` 66, tr). Hedefe ulaşılınca su bildirimi o gün susuyor (`App.tsx` 189–191); bu, bildirimin gerçek veriye bağlanması.
- **En kötü:** Yine bir "N gün seri" sayacı (`WaterScreen.tsx` 239, `src/water.ts` 149–157). Seri kırılınca hedef hissi kayıp hissine dönüşebilir. Ayrıca bildirim metni suçlayıcı: "{h} saattir su girmedin" (`water.ts` 115).
- **Puan (merak/geçiş):** 3.

### 2.5 Rozetler (`src/screens/AchievementsScreen.tsx`, `src/achievements.ts`, `src/components/BadgeToast.tsx`)

- **En iyi:**
  - Rozetler her açılışta mevcut kayıtlardan yeniden hesaplanıyor, hiçbir şey saklanmıyor (`achievements.ts` 8–9). Silinen kayıt rozeti de geri alıyor; bu dürüst.
  - Her yolda "sonraki hedef" gösteriliyor (`AchievementsScreen.tsx` 52). Bu, değer üzerinden kurulu bir sonraki adım merakı.
  - Kutlama bir kez yapılıyor; görülen rozetler telefonda saklanıyor (`BadgeToast.tsx` başlık yorumu). İlk açılışta eski rozetler sessizce "görüldü" sayılıyor.
- **En kötü:** 11 yol × 5 seviye, yani 55 rozet (`achievements.ts` 132–221). Görünen sayı fazlaysa yorucu olabilir; kilitli rozet sayısının ekranda nasıl gösterildiği bu taramada doğrulanmadı.
- **Puan (merak/geçiş):** 4. Gerekçe: birikim dili doğru, sonraki hedef merak uyandırıyor.

### 2.6 Grafik (`src/screens/ChartScreen.tsx`)

- **En iyi:** Hedefe ulaşılınca "Hedefe ulaşıldı 🎉" (`ChartScreen.tsx` 339). Kutlama, veriye bağlı.
- **En kötü:** Kilo grafiğinin kayıp odaklı çerçevelenip çerçevelenmediği bu taramada doğrulanmadı (dosya kısmen okundu).
- **Puan (merak/geçiş):** 3. Kanıt düzeyi: düşük.

### 2.7 Menü (`src/screens/MenuScreen.tsx`)

- **En iyi:** Liste düzeni sade, her satır bir ekrana gidiyor (`MenuScreen.tsx` 138).
- **En kötü:** Keşif yalnızca liste; 12 ekran menünün içinde gizli (`App.tsx` 63–76). Mini'nin ipucu çipleri (`mini.hint.*`) bunu kısmen telafi ediyor.
- **Puan (merak/geçiş):** 2.

### 2.8 Widget (`targets/widget/`, `src/widgetSync.ts`)

- **En iyi:** Veri, Swift tarafında tek yerden okunuyor (`KiloWidget.swift` 76–78: "Veri yok / uygulamayı açın" durumu dürüst).
- **En kötü:**
  - Yalnızca iOS (`widgetSync.ts` 106). Android widget'ı yok.
  - Okuma amaçlı: `widgetURL`, `Link` ya da `Button(intent:)` bulunamadı (grep). Dokununca açılma yok; tasarım belgesindeki "dokununca ne açılır" bu kodda karşılıksız.
  - Kalan kalori eksiye düşünce kırmızı: `KiloWidget.swift` 127 (`remaining < 0 ? Tok.bad : Tok.text`), renk `WidgetDesign.swift` 41 (`C2322F` / `EF7D7D`). Kalori aşımını kırmızıyla göstermek K1 riski.
- **Puan (merak/geçiş):** 2. Native build gerektirdiği için (`widgetSync.ts` ve `docs/inovasyon/tasarim/README.md`), OTA ile düzeltilemez.

### 2.9 Bildirimler (`src/notifications.ts`, `src/i18n/locales/water.ts`)

- **En iyi:** Su bildirimi hedef tamamlanınca susuyor (`App.tsx` 189–191). Sahte aciliyet dili bulunamadı (grep: "son şans", "acele", "kaybetme" tr metinlerinde yok).
- **En kötü:**
  - **Günlük tekrarlayan öğün takip bildirimi** (`notifications.ts` 185–217): "yedin mi?" bildirimi her gün, öğün işaretlenmiş olsa bile gelir. Metnin kendisi "işaretlediysen bu bildirimi yok say" diyor (`water.ts` 121–122). Bildirim, yanıtı zaten verilmişken gelen bir yük; kapatma isteğini büyütür.
  - "{h} saattir su girmedin" (`water.ts` 115): suçlayıcı, "girmedin" yerine nötr bir davet olmalı.
- **Puan (merak/geçiş):** 2.

### 2.10 Hareket ve erişilebilirlik (tüm uygulama)

- `AccessibilityInfo.isReduceMotionEnabled` ya da `reduceMotion` kontrolü kodda yok (grep, `src/` ve `App.tsx`). Kendi belgemiz bunu zaten söylüyor: "Mevcut kodda bu kontrol yok" (`ana-hareket-v2.md` 73).
- Sonsuz döngüler: alev titremesi ve hale (`StreakFlame.tsx` 43, 60), Mini'nin boşta animasyonları (`Mini.tsx` 667, 670, 731, 755), egzersiz animasyonu (`ExerciseAnim.tsx` 180).
- Su bardağı konfeti (`BottleGauge.tsx`, "party"): kendi spec'imize göre kaldırılmalı (`ana-hareket-v2.md` 90).
- **Puan (merak/geçiş):** 2 (erişilebilirlik başlığında).

---

## 3. Mini: merak, sohbet ya da yönlendirme, verimlilik

**Biçim.** Mini her ekranın üstünde yüzer ve sürüklenebilir (`App.tsx` 270; sürükleme `Mini.tsx` 505–550). İlk açılış anlatıcısı da odur (`tour.tsx` 28–29).

**Üç kullanım kanalı var:**

1. **Komut ve hızlı kayıt (yönlendirme).** Mini sohbetinden su, öğün, kilo ve antrenman eklemek mümkün; eylem sonuçları "yapıldı" olarak yazılıyor (`Mini.tsx` 1180–1298: `mini.done.water`, `mini.done.foodAdd`, `mini.done.workoutAdd`, vb.). Yönlendirme çipleri de bunu gösteriyor (`mini.hint.water`, `mini.hint.meal` vb.). Bu, kayıt sürtünmesini azaltan gerçek bir kullanım.
2. **Sohbet.** `EdgeProvider` Supabase işlevini çağırıyor (`src/mini.ts` 290). Hata durumunda uydurma cevap yok; metin dürüst gösteriliyor. Sohbetin kaç kez kullanıldığı verisi yok.
3. **Gün özeti.** Sayılar doğrudan kayıtlardan geliyor, model çağrılmıyor (`Mini.tsx`, "Kısa gün raporu" yorumu, ~290. satır). Bu, hızlı ve deterministik; ayrıca bir "öğün bekliyor" sayacı var (`mini.report.pending`).

**Merak.** Sallama jesti: Mini'yi hızlıca sağa-sola sallayınca başı döner ve pizza dilimleri yörüngeye girer (`Mini.tsx` 403–419 ve 540–546; süre 8 sn, `DIZZY_MS`). Gizli bir etkileşim; merak uyandırıyor. Notu: yemek ikonu (pizza) bir kalori uygulamasında yemek ilişkisi açısından nötr tutulmalı; ceza değil ama hafif bulantı metaforu yerine çerçeveyi sürprize çevirmek daha güvenli.

**Uyku.** Mini uykuya, boşta animasyon döngüsü bittiğinde geçiyor (`Mini.tsx` 795), kullanıcının uygulamaya girmemesiyle değil. Bu iyi: "Mini seni bekliyor" tarzı terk-suçluluğu yok.

**Verimlilik.** Komut kanalı kodda somut ve verimli görünüyor (tek cümleyle öğün ya da su eklemek). Sohbet kanalının değeri kullanım verisi olmadan ölçülemiyor. Kanıt sınırı: "ne kadar kullanılıyor" sorusu bu depoda yanıtlanamaz.

---

## 4. Kullanıcıyı bağlama: sağlıklı ve riskli öğeler

**Ayrım ölçütü.** Bir öğenin bağlılığı sağlıklı sayılması için beş soruya "hayır" yanıtı vermesi gerekir:

1. Kullanıcı bir şeyi **kaybediyor mu?** (seri kırılması, rozet silinmesi)
2. Bildirim **gerçek veriye mi** bağlı, kullanıcı işaretleyince susuyor mu?
3. Dil **ceza, suçlama ya da kırmızı** kullanıyor mu?
4. Mekanik **veriyi sahte üretebiliyor mu** (tek dokunuşla yapılmış)?
5. Bildirim ve hareket **kapatılabilir ve azaltılabilir mi?**

**Sağlıklı (bağlılık gerçek değerden):**
- Rozet birikimi ve "sonraki hedef" (`achievements.ts`, `AchievementsScreen.tsx` 52)
- Kutlamanın tek seferlik olması (`BadgeToast.tsx`)
- Hedefe ulaşınca bildirimin susması (`App.tsx` 189–191)
- Yedim/Atladım ve Mini komutlarıyla hızlı kayıt
- Tanıtım turunun bir kez çalışması (`App.tsx` 277–291)

**Riskli (kayıp, baskı ya da sahte ilerleme):**
- Spor SERİ kutucuğu ve alev (`SportScreen.tsx` 397–400; `StreakFlame.tsx`): 5 sorudan 1 ve 3'e "evet"
- Seri kutucuğundan tek dokunuşla "hepsi yapıldı" (`SportScreen.tsx` 411–415): 4. soruya "evet"
- Su serisi sayacı ve "girmedin" dili (`WaterScreen.tsx` 239; `water.ts` 115): 1 ve 3
- Günlük tekrarlayan öğün bildirimi (`notifications.ts` 185–217): 2
- Kalori aşımı "aştın" ve kırmızı widget (`diet.ts` 78; `KiloWidget.swift` 127): 3 ve K1 riski
- Hareketi azalt desteği yok ve sonsuz döngüler (`StreakFlame.tsx`, `Mini.tsx`): 5

---

## 5. Riskler ve zayıf noktalar (dürüstçe)

1. **Yeme bozukluğu riski taşıyan mekanikler (işaretli):**
   - Kalori aşımı ve kalan kalori merkezde (`DietScreen.tsx` 648; `diet.ts` 75–78; widget `KiloWidget.swift` 127, 146, 193–196). Psikoloji raporunun K1 uyarısıyla örtüşüyor.
   - Spor SERİ kutucuğu: ardışık gün baskısı. Kodda var, psikoloji kararı reddetmiş. Bu tutarsızlık düzeltilmeli.
   - Bu taramada "kalori cezası" (puan düşme, kırmızı rozet) bulunmadı; ama renk kodu diyet ekranında doğrulanmadı.
2. **Veri bütünlüğü:** Tek dokunuşla toplu "yapıldı" (`SportScreen.tsx` 211–213) seri ve haftalık hedefi şişiriyor. Hedef ilerlemesi gerçek antrenmanı yansıtmıyor.
3. **Bildirim yorgunluğu:** Günlük tekrarlayan "yedin mi?" bildirimi, yanıtlanmış olsa da gelir. Bu, bildirimleri tamamen kapatmaya yol açabilir ve tüm bildirim kanalını öldürebilir.
4. **Erişilebilirlik:** Hareketi azalt desteği yok. Sonsuz döngüler (alev, Mini) pil ve dikkat için maliyetli; vestibüler hassasiyeti olan kullanıcılar için sorun.
5. **Widget değeri sınırlı:** Yalnızca iOS, dokunma yok, kırmızı kalori. Native build gerektiriyor; OTA ile düzeltilemez. Bağlama etkisi düşük, maliyet yüksek.
6. **Geri tuşu:** `BackHandler` yok; Android'de gezinme davranışı doğrulanmadı.
7. **Karar–kod tutarsızlığı:** Psikoloji kararı seri bağlamayı reddederken spor ekranında seri var. Kararın kapsamı ya da uygulama sırası netleştirilmeli.
8. **Rozet yoğunluğu:** 55 rozet. Çok sayıda rozet, birikim hissinden çok yük hissi verebilir. Etki kullanıcı verisiyle ölçülmeli.
9. **Kullanım verisi yok:** Mini, geçiş ve merak öğeleri için kullanım sinyali toplanmıyor. Bu yüzden "verimli mi" sorusu tahmine dayanıyor.

---

## 6. Puanlar (7 başlık, 1–5, 5 en iyi)

Puanlar mevcut uygulamanın durumuna göre veriliyor. Parantez içinde önerilen değişikliklerden sonra hedeflenen puan.

| # | Başlık | Puan | Hedef | Gerekçe |
|---|---|---|---|---|
| 1 | Ne kadar kullanışlı? | 3 | 4 | Halkalar, hafta şeridi, Mini komutları gerçek iş görüyor; widget yok, bildirim yükü var. |
| 2 | Ne kadar kullanıcı dostu? | 3 | 4 | Yedim/Atladım ve su düğmesi hızlı. Geri tuşu ve hareket azaltma eksik. |
| 3 | Kullanıcıyı bağlama ihtimali (sağlıklı mı?) | 3 | 4 | Birikim ve sonraki hedef sağlıklı; seri, tek dokunuş ve günlük bildirim riskli. Bağlama gücü yüksek ama sağlıklılık düşük, puan ortada. |
| 4 | Yapması gereken iş ne ve ne kadar doğru? | 2 | 4 | Tek dokunuşla toplu "yapıldı" kayıt doğruluğunu bozuyor. Diğer kayıt akışları doğru görünüyor. |
| 5 | Mini nasıl ve ne kadar kullanılmış; verimli mi? | 3 | 4 | Komut kanalı somut ve verimli; sohbetin kullanımı ölçülemiyor. Sallama merakı iyi. |
| 6 | Geçiş ve özellikler merak uyandırıyor mu? | 2 | 3 | Sert kesme geçişler, sınırlı keşif, ama rozet sonraki hedefi ve tanıtım turu iyi. |
| 7 | Diğer (güven, performans, erişilebilirlik, bakım) | 2 | 4 | Hareket azaltma yok, sonsuz döngüler, geri tuşu belirsiz, widget native bakım yükü. |

---

## 7. Önerilerimiz (öncelik sırası)

1. **Spor SERİ'sini birikime çevir.** Kutucuk "bu ay 12 antrenman" ya da "bu hafta 3/4" göstersin; alev dekoratif ve nötr kalsın, kırılınca soğuk çizilmesin. Tek dokunuşla "hepsi yapıldı" kaldırılsın; yerine tasarım belgesindeki (`spor-C-v2.html`) "Toplu giriş" ekranı, her satır ayrı onaylı ve "Atlandı" durumu ile gelsin. Kod: `SportScreen.tsx` 184–199, 397–415; `StreakFlame.tsx`.
2. **Bildirimleri koşullu ve nötr yap.** Öğün takip bildirimi yalnızca o öğün işaretlenmemişse gitsin (ya da varsayılan kapalı olsun). "{h} saattir su girmedin" yerine "Bir bardak su eklemek ister misin?" gibi davet dili. Kod: `notifications.ts` 185–217; `water.ts` 115, 121–122.
3. **Kalori aşımını kırmızıdan ve "aştın" dilinden çıkar; hareket tercihine saygı göster.** Widget'ta `KiloWidget.swift` 127 kırmızı yerine `Tok.text` ve nötr metin ("hedefin 120 kcal üzerinde"). Uygulamada `AccessibilityInfo.isReduceMotionEnabled` kontrolü eklenip `StreakFlame.tsx` 43 ve 60 ile `Mini.tsx` döngüleri durdurulsun. `BackHandler` davranışı cihazda test edilsin. Native build gerektirmeyen kısım (hareket kontrolü ve metin) önce yapılabilir; widget'ın kırmızısı bir sonraki native sürümde düzeltilir.

**Karar bekleyen:** Psikoloji kararındaki seri reddi ile kodda seri olan spor ekranı arasındaki tutarsızlığın hangi yönde çözüleceği (ürün sahibi).

---

## 8. Kaynaklar

- Kod: `App.tsx`, `src/screens/HomeScreen.tsx`, `src/screens/SportScreen.tsx`, `src/screens/WaterScreen.tsx`, `src/screens/AchievementsScreen.tsx`, `src/screens/DietScreen.tsx`, `src/screens/ChartScreen.tsx`, `src/screens/MenuScreen.tsx`, `src/components/Mini.tsx`, `src/components/StreakFlame.tsx`, `src/components/BadgeToast.tsx`, `src/components/ui.tsx`, `src/achievements.ts`, `src/widgetSync.ts`, `src/notifications.ts`, `src/water.ts`, `src/mini.ts`, `src/tour.tsx`, `src/i18n/locales/{diet,water,sport,home}.ts`, `targets/widget/KiloWidget.swift`, `targets/widget/WidgetDesign.swift`.
- Belgeler: `docs/inovasyon/tasarim/README.md`, `docs/inovasyon/tasarim/animasyon/ana-hareket-v2.md`, `docs/inovasyon/psikoloji-karar-2026-11-05.md`, `docs/meclis/tuzuk.md`.

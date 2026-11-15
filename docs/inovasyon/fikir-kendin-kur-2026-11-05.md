# Fikir: "Kendin kur" ekranı için kullanışlı manuel kurulum

Tarih: 2026-11-05
Ajan: inovasyon-fikir-uretici
Kapsam: yalnızca bu rapor yazıldı. Uygulama kodu, `knowledge/`, `package.json` ve `app.json` değiştirilmedi.

Okunanlar: `src/screens/ProgramEditorScreen.tsx`, `src/screens/SportSetupScreen.tsx`, `src/exercises.ts`, `src/components/ExercisePicker.tsx` (prop imzası), `src/programGen.ts` (grep ile), `docs/inovasyon/tasarim/spor-hareket-duzenle-v5.html`, `docs/inovasyon/tasarim/spor-kurulum-v5.html`, `knowledge/antrenman.md` §5–§9, `CLAUDE.md`.

Okunmadı: `docs/inovasyon/rakipler-2026-11-04.md` (rakip ekranları ve store yorumları bu raporda kullanılmadı), `package.json` (mevcut gesture/animasyon paketleri doğrulanmadı), `components/ui.tsx` (Field bileşeninin klavye davranışı).

Satır numaraları okuma anındaki dosya durumuna göredir.

---

## 0. Özet tablo

| Fikir | Kategori | Maliyet | Tahmini etki | Native paket |
|---|---|---|---|---|
| (a) Yönlendirmeli kurulum, gün gün ilerle | tutma | orta | yüksek: boş ekran ve filtre sorunlarını çözer | yok |
| (b) Hazır iskelet + düzenleme | tutma | küçük–orta | orta: "kendin kur" ile "öner" ayrımını bulanıklaştırır | yok |
| (c) Kaydırmalı kart, sürükle-bırak | tutma | büyük | orta: sıra sorununu çözer, erişilebilirlik borcu getirir | olası; doğrulanmadı |

Önerilen: **(a)**.

---

## 1. Mevcut "kendin kur" akışındaki sorunlar

Akış: `SportSetupScreen` `mode === 'build'` (L386–413) ekipman seçimi + "Başlangıç boş" butonu gösterir; butona basılınca `ProgramEditorScreen` (L335–346) açılır ve editör tek boş günle başlar (`ProgramEditorScreen` L206–208: `[blankDay(1)]`).

### Kurulum girişi

- **K1. Ekipman seçilmeden de ilerlenir.** `placeVal = place ?? 'gym'` (`SportSetupScreen` L146) ve "Başlangıç boş" butonu `place`'e bağlı değil (L404–411). Kullanıcı hiçbir şey seçmeden salon havuzunu görür.
- **K2. Düzey bu yolda hiç sorulmaz.** `ExercisePicker` yalnızca `cautions` ve `place` alır (`ExercisePicker.tsx` L29–41); `level` prop'u yok. `levelAllowed` (`exercises.ts` L525) yalnızca `programGen.ts` içinde kullanılıyor. Yeni başlayan kullanıcı `beginner: false` olan hareketleri (ör. Barbell Squat, `exercises.ts` L209) havuzda görür.

### Hareket ekleme

- **H1. Boş günde yönlendirme yok.** Yalnızca "Hareket ekle" butonu ve "Bu gün için hareket yok" kartı var (`ProgramEditorScreen` L478–481). Hangi kas grubu eksik, kaç hareket, hangi sıra — hiçbiri sorulmaz.
- **H2. Eklenen satıra gizli varsayılan değer yazılır.** `buildRow` (L262–274): bileşik hareket `4 x 8–12`, izolasyon `3 x 10–15`, RPE `7–8`. Değerler kodda sabit; kaynağı ve açıklaması ekranda yok. Set sayısı kullanıcı kararı olduğu için bu raporda sayı önerilmiyor; yalnızca bu varsayılanların sorgulanmadan kaydedilebildiği tespit ediliyor (`antrenman.md` §6: hacim sınırı tanımlı değil).
- **H3. Aynı hareket tekrar eklenebilir.** `addExercise` (L277–282) tekrar kontrolü yapmıyor; seçici de açık kalıyor (L280).
- **H4. Sakatlık engeli genel bir uyarıyla kapanır.** `buildRow` L258–260 `Alert` açar; çağrıda bölge bilgisi geçmiyor, yani uyarı hangi bölge yüzünden engellendiğini söylemiyor (metnin içeriği bu turda kontrol edilmedi). Seçici açık kaldığı için kullanıcı ne yapacağını bilemez.

### Set ve tekrar girişi

- **T1. Set ve tekrar tek metin olarak saklanır.** `sets: "4 x 8–12"`; ayrıştırma regex ile yapılır (`splitSets` L24–35, `joinSets` L43–50). Kısmi ya da elle yazılmış değerler "tekrar" alanına düşer. Ayrı alanlar olsaydı regex gerekmezdi; bu bir veri modeli kararıdır (bkz. Bölüm 6).
- **T2. Her değişiklik üç adımdır.** Satıra dokun → modal açılır → alan düzenlenir (L497–498, L598–653). Artırma/azaltma (±1) yok. Tekrar alanı `8–12` gibi serbest metin ve klavye tipi belirtilmemiş (L629–636).
- **T3. RPE serbest metin ve ölçeği açıklanmamış** (L641–648). "RPE" yeni başlayan için tanımsız bir kavram; ekranda yalnızca "isteğe bağlı" notu var.
- **T4. Sayı klavyesi için "bitti" çubuğu yok.** `ProgramEditorScreen` içinde `number-pad` alanlar var (L609, L623, L664), fakat dosyada `KeyboardDoneBar` import'u ve kullanımı yok (import listesi L2–14). Düzenleyici açıkken `SportSetupScreen`'deki `KeyboardDoneBar` (L884) da görünmez, çünkü düzenleyici o ekranın yerine dönüyor (L335). Bu, `CLAUDE.md` klavye kuralıyla çelişiyor. Kod okumasına dayanır; cihazda doğrulanmadı, `Field` bunu içeride çözüyor olabilir.

### Gün yönetimi

- **G1. Sıra değiştirme yok.** Dosya başlığı (L186) "sırayı değiştir" diyor; ama ne gün ne hareket sırasını değiştiren kontrol var. Sıra düzeltmek için satır silinip yeniden eklenir.
- **G2. Gün silme geri alınamaz.** Onay var (L232–248) ama onay metni yalnızca gün adını söylüyor; içindeki hareket sayısı yazılmıyor.
- **G3. Boş günler kaydederken sessizce düşer.** `renumber(days).filter(d => d.exercises.length > 0)` (L369–370). Kullanıcı "Gün 3" ekler, boş bırakır, kaydeder: gün kaybolur ve uyarı çıkmaz. Mockup da bunu karar bekleyen madde olarak işaretliyor (`spor-hareket-duzenle-v5.html` L88).
- **G4. Gün kopyalama yok.** Haftalık tekrar eden program her gün baştan kurulur.

### Geri bildirim ve kayıp riski

- **F1. "Kapat" değişiklikleri sormadan atar.** `onClose` doğrudan çağrılır (L409–411); `days` durumu kaybolur. Onay ya da taslak yok.
- **F2. Eksik alan geri bildirimi iyi çalışıyor (koru).** Üst kart (L454–476), kaydetme engeli ve "ilk eksiğe git" (L346–368), satır rozeti (L513–521).
- **F3. Kaydetme onayında geri alma yok.** `ProgramSaveSheet` eski ve yeni programı yan yana gösteriyor (L106–183); onaylanınca eski program silinir (kod yorumu L104: "Geri alma yok").
- **F4. Kalori kaydederken hesaplanıp veriye yazılıyor.** `fillKcal` (L321–328) tahmini değeri `kcal` alanına yazar. Kilo ya da set sonradan değişse de bu değer güncellenmez; "tahmini" olan değer kalıcı hâle gelir.
- **F5. Başarı mesajı genel.** `SportSetupScreen` L314–316 yalnızca "Kaydedildi" diyor; kaç gün ve hareket kaydedildiğini söylemiyor.

### Mockup ile kod arasındaki boşluk

`spor-hareket-duzenle-v5.html`, set ve tekrarı hiç göstermiyor (hacim sınırı olmadığı için kasıtlı). Gerçek editör ise set ve tekrar soruyor. Yani v5 mockup, K2, H1, T1–T4 ve G1–G3 sorunlarını çözmüyor; mockup'ın akışı bugünkü editörle aynı.

---

## 2. Alternatif kurgular

Her üç alternatif için ortak ön koşullar (küçük, bağımsız, OTA ile çıkar):
- `ExercisePicker`'a `level` prop'u ve `levelAllowed` filtresi (K2).
- Sayı alanlarına "bitti" çubuğu (T4).
- Kapatmada değişiklik onayı (F1).
- Boş gün kuralının netleştirilmesi (G3, karar gerekir).

### (a) Yönlendirmeli kurulum: gün gün ilerle

Akış: Gün sayısı → her gün için kas grupları (`MUSCLE_ORDER`, `exercises.ts` L71) → seçilen gruplar için sırayla hareket önerisi (havuz düzey, ekipman ve sakatlık filtresiyle süzülür; `programGen.ts` içindeki `generateOptions` filtreleriyle aynı mantık) → kullanıcı "Değiştir" ya da "Ekle" ile düzeltir → editör.

- **Artı:** Boş ekran sorunu biter (H1). Düzey ve ekipman filtreleri baştan uygulanır (K1, K2). Yeni başlayan için soru sırası yol gösterir. Kas grubu eksikliği doğal yerde uyarılır.
- **Eksi:** Dokunma sayısı artar (4 gün × 4 grup × öneri). Deneyimli kullanıcı için yavaş olabilir; bu yüzden "atla, serbest ekle" yolu şart. Öneri dili dikkatli seçilmeli. Kas grubu dengesi (`antrenman.md` §9: itme/çekme, ön/arka bacak) kullanıcıya gösterilip gösterilmeyeceği ayrı bir karar.
- **Native:** Yok. Mevcut `Chip`, `ExercisePicker`, `Screen` ve `ProgramEditorScreen` kullanılır.
- **İş büyüklüğü:** Orta. Yeni üç adımlı durum akışı ve öneri çağrısı; filtreler mevcut kodda.

### (b) Hazır iskelet ve düzenleme

Akış: Gün sayısı ve program türü seçilir → `programGen` slot şablonu (`slotsForStyle`, `buildProgramFromOptions`) ile dolu bir gün şablonu oluşur → kullanıcı editörde çıkarır veya değiştirir.

- **Artı:** En az yeni arayüz. Üretici zaten düzey, ekipman ve sakatlık filtresi uyguluyor. Boş ekran korkusu yok (H1).
- **Eksi:** Mevcut "Hareketleri düzenle" yolu (`SportSetupScreen` L674–676) bunu zaten sunuyor; "kendin kur" ile "öner" ayrımı kaybolur. Şablonu kullanıcı seçmediği için kullanıcı kendi programını kurmuş hissetmez. Şablonun neden bu hareketleri seçtiği açıklanmazsa güven sorunu çıkar.
- **Native:** Yok.
- **İş büyüklüğü:** Küçük–orta.

### (c) Kaydırmalı kart ve sürükle-bırak

Akış: Her gün bir kart listesi; hareketler kart olarak; kaydırarak silme, sürükleyerek sıralama; günler arası yatay kaydırma. V5 mockup'ındaki yatay paneller bunun görsel karşılığını CSS scroll-snap ile gösteriyor.

- **Artı:** Sıra sorununu doğal olarak çözer (G1). Dokunma sayısı az, hızlı.
- **Eksi:** Sürükle-bırak için RN'in yerleşik `PanResponder` yetmeyebilir; gesture ya da animasyon paketi gerekirse yeni native build şarttır (`CLAUDE.md` OTA kısıtı). `package.json` bu turda kontrol edilmedi; mevcut bağımlılıklarda yoksa bu seçenek önerilmez. Kaydırma tabanlı eylemler ekran okuyucu ve klavye kullanıcıları için düğme alternatifi ister; bu ek iş.
- **Native:** Olası, doğrulanmadı.
- **İş büyüklüğü:** Büyük.

---

## 3. Önerilen tek fikir: (a) "Gün gün ilerle" kurulumu

Neden (a):
- Üç sorunu aynı anda çözer: boş ekran (H1), eksik düzey ve ekipman filtresi (K1, K2), kas grubu dengesinin görünmesi.
- Native paket gerektirmez; tamamen OTA ile çıkar.
- Mevcut editör korunur. Değişiklik kurulum girişine eklenen bir yoldur; editör tek yerde kalır.
- (b) zaten var olan yolu tekrarlar. (c) native risk ve erişilebilirlik borcu getirir.

Kullanıcıya nasıl görünür (Türkçe metinler, öneri):

1. **Giriş (ekipman seçildikten sonra):** Başlık "Kendin kur · gün gün ilerle". Alt metin: "Her gün için kas gruplarını seç, hareketleri birlikte belirleyelim. İstersen hemen düzenleyiciye geç."
2. **Gün:** "Haftada kaç gün?" ve 1–7 çipleri.
3. **Kas grupları (Gün 1):** "Gün 1 · hangi kas grupları?" Alt metin: "Birden fazla seçebilirsin. Seçmediğin grupta hareket eklenmez." Çipler `MUSCLE_LABELS` (Göğüs, Sırt, Omuz, …). Düğme: "Hareketleri öner".
4. **Öneri:** Başlık "Göğüs · önerilen hareketler". Her satırda "Değiştir" ve "×". Alt not: "Seviyene ve ekipmanına uygun hareketler. Sen değiştirebilirsin." Düğmeler: "Hareket ekle" (seçici açılır) ve "Sonraki grup".
5. **Eksik grup uyarısı (kaydetmeden önce):** "Bu hafta Bacak kas grubunda hareket yok. Bu bir uyarıdır; kaydedebilirsin."
6. **Kaydetme:** Mevcut `ProgramSaveSheet` aynen kullanılır. Boş gün metni, G3 kararı verilince yazılır.

Kaç hareket önerileceği ve hangi düzeyde hangi grubun önerilmesi, Bölüm 6'da insan kararı olarak duruyor.

---

## 4. Hacim ve set sınırı

Uygulamada hacim sınırı yok ve bu raporda sayı önerilmedi. H2'deki kod içi varsayılanlar (`4 x 8–12`, `3 x 10–15`, `7–8`) ve T1'deki tek metin set yapısı, karar verildikten sonra yeniden değerlendirilmeli.

---

## 5. Ekstra fikirler

- **Gün kopyala:** "Gün 1'i kopyala" tek dokunuşla; haftalık tekrar eden programlar için.
- **Kapatmada taslak onayı:** "Kaydedilmemiş değişiklikler var" uyarısı; taslak yalnızca oturumda tutulur, kalıcı veri olarak yazılmaz.
- **Set ve tekrar için ±1 düğmesi:** Değer üretmez, mevcut değeri artırır veya azaltır; her hareket için iki modal adımını kısaltır.

---

## 6. İnsan kararı gerekenler

- **Boş gün kuralı (G3):** Kayıtta sessiz silme mi, uyarı mı, engel mi.
- **Varsayılan set, tekrar ve RPE değerleri (H2):** kalsın mı, boş mu bırakılsın. Hacim sınırı (`antrenman.md` §6) tanımlanmadan karar verilemez.
- **Öneri hareket sayısı ve düzey eşlemesi (K2, Bölüm 3):** antrenör onayı. Mockup'taki "Düzey eşlemesi antrenör onayı bekliyor" notu zaten bunu işaret ediyor.
- **RPE açıklaması (T3):** ölçek metni ve kullanıcıya gösterilip gösterilmeyeceği; uzman onayı.
- **Kalori sabitleme (F4):** tahmini değerin kaydedilirken mi, gösterilirken mi hesaplanacağı. Bu bir veri kararıdır.
- **Set ve tekrar veri modeli (T1):** ayrı alanlara geçiş, kayıtlı verinin migrasyonu gerekir.
- **Geri alma ve taslak saklama (F1, F3):** veri modeli ve gizlilik değerlendirmesi.
- **Sakatlık filtresi:** Önerilerde bölge filtresinin uygulanacağı varsayılıyor (`antrenman.md` §7, kural değişmez). Filtrenin sızmadığını doğrulamak `training-check` işi.
- **(c) için native paket kararı:** `package.json` kontrolü ve yeni native build maliyetinin onayı.

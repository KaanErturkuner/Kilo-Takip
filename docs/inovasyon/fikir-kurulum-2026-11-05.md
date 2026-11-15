# Kurulum v3: fikir raporu (2026-11-05)

Kapsam: spor ve diyet kurulumu, beş karar maddesi (A–E). Uygulama kodu değiştirilmedi; yalnızca bu dosya yazıldı.

Kaynaklar: `docs/inovasyon/tasarim/README.md` (Kurulum v3), `spor-kurulum-v3.html`, `diyet-kurulum-v3.html`, `kurulum-kaydet-onay.html`, `animasyon/kurulum-hareket-v3.md`, `rakipler-2026-11-04.md`; kod: `SportSetupScreen.tsx`, `DietSetupScreen.tsx`, `OnboardingScreen.tsx`, `mini.ts`, `components/Mini.tsx`, `components/InjuryCard.tsx`, `miniAnalyze.ts`, `supabase/functions/mini-analyze/index.ts`, `foods.ts`, `exercises.ts`, `programGen.ts`, `types.ts`; alan kuralları: `knowledge/beslenme.md`, `knowledge/antrenman.md`.

---

## Acil bulgular (fikir değil, mevcut hata)

1. **Elle hareket eklemede sakatlık ve seviye filtresi çalışmıyor.** `ProgramEditorScreen.tsx` `addExercise` (satır 153–171) ve `exercises.ts` `searchExercises` (538–557) yalnızca yer filtresini uyguluyor. `cautionAllowed` (532) ve `levelAllowed` (525) bu yolda çağrılmıyor. Serbest yazılan ad da kabul ediliyor. `knowledge/antrenman.md` §7 bu filtrenin sızmasını "kabul edilemez" diyor. Düzeltme için bkz. Fikir 1.
2. **Öğün sayısı sessizce değişiyor.** `DietSetupScreen.tsx` satır 432: "Otomatik" moduna geçilince 3'ten az öğün 3'e çekiliyor (`generatorMealCount`, satır 62, 1–2'yi 3'e yuvarlıyor). Kullanıcı seçimini görmeden değişiklik olur. Bkz. Fikir 4.

---

## Özet tablosu (öncelik sırasına göre)

| # | Fikir | Kategori | Maliyet | Tahmini etki | Kanıt düzeyi |
|---|---|---|---|---|---|
| 1 | Elle hareket eklemede sakatlık ve seviye filtresi (acil düzeltme) | güven | küçük | yüksek (güvenlik) | Kod okuması; test ile doğrulanabilir |
| 2 | Yemeyeceklerin: serbest metin, Mini ön analizi, kullanıcı onayı (B) | güven | orta | orta–yüksek | Düşük; tasarım ve kod deseni, kullanıcı verisi yok |
| 3 | Ek aktivite adımı: yürüyüş, koşu, yüzme, bisiklet, raket sporu (A, önerilen seçenek A2) | edinme | orta | orta | Düşük; yalnızca kullanıcı talebi |
| 4 | Öğün sayısı: tek seçim, üretilen 3–6, 1–2 elle kurulum (C) | güven | küçük | orta | Kod okuması |
| 5 | Hareketleri gör ve düzenle ekranı (D) | güven | orta | orta | Kod var (ProgramEditor); yeni sunum |
| 6 | Kaydetmeden önce "ne değişiyor" kartı, olgusal etiketler (E, seçenek b) | güven | orta | orta | Düşük |
| 7 | Bir kez geri alma, 24 saat (kaydet onayı) | güven | orta–büyük | orta | Düşük; süre ve kapsam insan kararı |
| 8 | Dış mekan yeri ve aktivite programı (A, seçenek A1) | edinme | büyük | belirsiz | Çok düşük; alan kuralı yok, insan onayı şart |

Hiçbir fikir yeni native paket gerektirmiyor. Hepsi `.ts`/`.tsx` ve i18n değişikliği olarak OTA ile gidebilir; Fikir 2 ve Fikir 7 ek olarak sunucu (Supabase) tarafı değişikliği içerir (aşağıda belirtildi). `package.json` ve `app.json` değişmiyor.

---

## Ayrıntılar

### Fikir 1. Elle hareket eklemede sakatlık ve seviye filtresi (acil)

- **Sorun:** Düzenleyicide eklenen hareket, bölge ve seviye kontrolünden geçmiyor. Kullanıcı dizini işaretlemiş olsa bile diz zorlayan bir hareket eklenebiliyor. Kanıt: kod (`ProgramEditorScreen.tsx` 153–171; `ExercisePicker` yalnızca `place` ile süzüyor, `exercises.ts` 538–557).
- **Ne yapar:** Havuz ve serbest ad için `cautionAllowed` ve `levelAllowed` uygulanır. Uymayan hareket listede gösterilmez ya da soluk gösterilir; tek satırlık neden yazılır ("Sakatlık bilginle uyumlu değil, eklenmedi"). Havuzda olmayan serbest ad güvenlik kontrolü yapılamadığı için eklenmez.
- **Kullanıcıya nasıl görünür:** Havuzda daha az hareket. Filtrelenen hareket için kısa açıklama. Yeni bir ekran yok.
- **Neden biz:** Bu bir düzeltme, rekabet farkı değil. Rakip raporu antrenman kurallarını incelemedi (14 uygulamanın çoğu kalori ve diyet odaklı); bu nedenle rekabet iddiası kurulmuyor.
- **Maliyet:** Küçük. TS değişikliği (`ProgramEditorScreen.tsx`, `ExercisePicker.tsx`, `exercises.ts`). OTA yeterli.
- **Risk:** (a) Filtre sıkılaşınca seçenek azalır; yeni başlayanda havuz daralabilir. (b) Önceden kaydedilmiş programlarda ihlal olabilir; bu programlar için bir uyarı ya da tarama gerekir. (c) Serbest ad yolunun kapanması kullanıcıda kafa karışıklığı yaratabilir.
- **Ölçüt:** Her bölge × seviye kombinasyonu için düzenleyici havuzunda yasak hareket sayısı 0 (birim testi). Sızıntı sayısı 0 olmalı.
- **Kanıt sınırı:** Kod okuması; çalıştırılmadı. Canlı doğrulama yok. `training-check` ajanının bu konuyu ayrıca denetlemesi öneriliyor.

### Fikir 2. Yemeyeceklerin: serbest metin, Mini ön analizi, kullanıcı onayı (B)

- **Sorun:** Mevcut liste yalnızca menüye giren altı besin türünden ürün gösteriyor (`dislikes` seçicisi, `GENERATED_KINDS`). Kullanıcı kendi cümlesiyle ("fıstık alerjim var, kıymayı sevmem") anlatamıyor. Alerji ile sevmediği ayrımı da liste ile yapılamıyor (v3 tasarımında ayrı gruplar var ama alerjen kapsamı eksik).
- **Ne yapar:**
  1. Ekranda tek çok satırlı metin alanı (`Field`, boş bırakılabilir). Örnek metin placeholder olarak.
  2. "Anla" düğmesi `mini-analyze` içinde yeni bir `kind: 'avoid'` çağırır. Desen `analyzeInjury` ile aynı olur (`miniAnalyze.ts` 52–80; `CAUTION_KEYS` filtresi gibi kapalı küme). Sunucu yalnızca kapalı bir şema döner: `restrictions` (mevcut 7 anahtar), `dislikeNames` (serbest ad), `unmapped` (eşlenemeyen maddeler), `allergy` (boolean), `seeDoctor`, `unclear`, ve belirsiz terimler için en fazla 4 `options` (Mini'nin `ask.choice` davranışına benzer).
  3. Onay ekranı: "Şunu anladım, doğru mu?" maddeler chip olarak. Örnek: "fıstık → kuruyemiş yok (alerji)", "kıyma → sevmediğin", "X → eşleşmedi, kayda girmedi". Her madde kaldırılabilir. "Düzelt" mevcut seçiciye götürür. Onaylanmadan hiçbir şey kaydedilmez.
  4. Kayıt: `settings.avoidText`, `settings.restrictions`, `settings.dislikes` (besin kimliği), `settings.avoidAllergy`. Kalıcı not: "Bu kayıt tıbbi güvence değildir. Alerjin varsa ürün etiketini kontrol et."
- **Mini bu akışta nasıl uyarlanır:**
  - *Ne sorar:* Yalnızca belirsiz terimde ve 2–4 seçenekle (ör. "fıstık: yer fıstığı mı, antep fıstığı mı?"). Serbest soru sormaz.
  - *Ne onaylatır:* Her eşlenen madde ve her eşlenmeyen madde. Eşlenmeyen madde ekranda görünmeden kayıt yapılmaz.
  - *Hangi kategorilere eşler (kapalı tablo):*

| Kullanıcı ifadesi | Eşleme | Not |
|---|---|---|
| vejetaryen, vegan | `vegetarian`, `vegan` | Mevcut anahtar |
| kırmızı et | `noRedMeat` | Mevcut |
| balık | `noFish` | Kabuklu ürünler de `fish` bayraklı, ama bu kabuklu alerjisi için yeterli değil |
| laktoz, laktoz intoleransı | `lactoseFree` | Mevcut |
| süt alerjisi, süt proteini | **eşlenmez** | `lactoseFree` süt alerjisini karşılamaz; "süt ürünü yok" kategorisi yok |
| gluten, çölyak | `glutenFree` | Çölyak için hekim onayı önerilir |
| buğday alerjisi | **eşlenmez** | `glutenFree` buğday alerjisine tam denk değil; "buğday yok" kategorisi yok |
| fıstık, fındık, ceviz, badem, kuruyemiş | `nutFree` | Bayrak incelemesi gerekli (ör. yer fıstığı) |
| yumurta | **eşlenmez** | `egg` bayrağı yalnızca 9 besinde var; bayraksız yemek riski |
| soya | **eşlenmez** | Soya bayrağı yok; `soyakiyma` bayraksız |
| karides, midye, kalamar (kabuklu) | **eşlenmez** | Ayrı bayrak yok; yalnızca `noFish` ile tüm balık da gider |
| susam | **eşlenmez** | Kategori yok |
| tavuk, kıyma, tek tek besin | `dislikeNames` → besin kimliği | Adla eşleşme; eşleşmezse `unmapped` |

  - *Yanlış eşleme tablo dışına çıkamaz:* Model yalnızca bu anahtarları döndürür; istemci kapalı küme ile süzer (`CAUTION_KEYS` deseni). Besin kimliği uydurması istemcide ad eşleşmesiyle engellenir.
- **Zor vakalar:** "Yemek istemiyorum", "kusuyorum", "2 gündür yemedim" gibi ifadelerde kayıt oluşturulmaz; nötr metin ve `seeDoctor` gösterilir. Yeme bozukluğu kapsam dışı (`knowledge/beslenme.md` §9); bu tespit ürün kararı gerektirir.
- **Maliyet:** Orta. TS (ekran, `Settings` alanları, eşleme modülü, testler, i18n). Sunucu: `mini-analyze` içine yeni `kind` ve şema. Bu bir Supabase dağıtımıdır; native build gerektirmez. Varsayılan analiz modeli `claude-sonnet-5-5` (`index.ts` 24); kısa metin için maliyet ve gecikme ölçülmeli. Mini sohbetinin modeli ise Haiku 5.5.
- **Neden sohbet eylemi değil:** `MINI_ACTIONS` ile sohbetten yazdırma önerilmez. Sohbet eylemleri onaysız uygulanıyor (`Mini.tsx` 1173 dispatch; `intentAllows` yalnızca anahtar kelimeye bakıyor). Alerji kaydı için onay zorunlu.
- **Risk (yüksek):** (a) Sessiz düşme: eşleşmeyen alerjen kaybolursa kullanıcı alerjen yiyebilir. Eşleşmeyen madde her zaman görünmeli. (b) Yanlış eşleme: süt alerjisinin laktozsuz sayılması. Tablo kapalı tutulmalı. (c) Model uydurması. (d) Sağlık metninin üçüncü taraf modele gitmesi (gizlilik; insan kararı). (e) Yeme bozukluğu sinyalleri.
- **Ölçüt:** Eşleşmeyen maddenin ekranda görünme oranı %100. Onaysız kayıt 0. Ayrıca onay ekranında "düzelt" kullanım oranı ve "eşleşmedi" oranı izlenir. Bu bir güvenlik özelliği olduğu için 30 gün tutma ölçütü uygun değil.
- **Kanıt sınırı:** Kanıt düzeyi düşük. Rakip yorumlarında (2–5 yorum örneği) alerji ya da kısıt konusu bulunamadı. `analyzeInjury` deseni kodda var ama canlı doğruluk ölçümü yok. Eşleme tablosu kodla test edilebilir, klinik olarak doğrulanmamıştır. Alerji tavsiyesi değildir.

### Fikir 3. Ek aktivite adımı (A, önerilen seçenek A2)

- **Sorun:** Kurulumdaki yer seçenekleri (salon, evde ağırlık, sadece vücut ağırlığı) yalnızca ağırlık ekipmanını kapsıyor. Yürüyüş, yüzme, bisiklet ve raket sporu kurulumda yok. Veri tarafında bunlar zaten var: `exercises.ts` kardiyo kataloğunda "Açık havada yürüyüş", "Yüzme", "Bisiklet (açık hava)", "Tenis", "Padel", "Koşu" var (`kcalPerMin` ile). Ama `programGen.ts` 221 ve 624 satırlarında kardiyo güç programından dışlanıyor. Yani veri var, kurulum ve program akışında yeri yok.
- **Ne yapar:** Yer adımı aynı kalır. Yer seçiminden sonra ayrı bir çoklu seçim adımı: "Yaptığın bir şey var mı?" En fazla 5 çip: Yürüyüş/Koşu, Yüzme, Bisiklet, Raket sporu (tenis/padel), Hiçbiri. Seçilenler programa süre bazlı satır olarak eklenir. `ProgramEditorScreen` zaten kardiyo satırını (`minutes`) destekliyor (`addExercise` 159–160). Güç planı değişmez.
- **Kullanıcıya nasıl görünür:** Yeni bir adım. Özette tek satır: "Aktivite: Yüzme, Yürüyüş (süre düzenlenebilir)". Süre varsayılanı ve sayısı insan kararı (`knowledge/antrenman.md` §8 yalnızca tercih düzeyini tanımlıyor; süre aralıkları onay bekliyor).
- **Neden biz:** Rakip raporunda antrenman odaklı bir karşılaştırma yok; bu nedenle farkla ilgili iddia kurulmuyor. "Sadece vücut ağırlığı + aktivite" kombinasyonu mevcut kurallarla çalışır, yeni alan kuralı gerektirmez.
- **Maliyet:** Orta. TS: kurulum adımı, `Settings` alanı, plan kardiyo yazımı, i18n (7 dil). OTA yeterli.
- **Risk:** (a) `kcalPerMin` değerleri 70 kg MET tahminidir (`exercises.ts` 16–17). Kullanıcının kilosu yansımaz. Gösterilirse "tahmini" etiketi gerekir. (b) Veri düzeni: "Tenis", "Yüzme", "Barfiks" gibi hareketler `equipment: 'bodyweight'` olarak işaretli. "Sadece vücut ağırlığı" seçen kullanıcıya tenis ya da barfiks gelebilir (`knowledge/antrenman.md` §2 bu yer için "Hiçbiri" diyor). Veri düzeltmesi gerekir. (c) Diz zorlayan aktiviteler (koşu, tenis) için diz işaretlenmişse uyarı verilmeli; `cautionAllowed` mantığı aktivitelere de uygulanmalı. (d) Süre sistemi önermemeli (antrenman §5 onay bekliyor).
- **Ölçüt:** Aktivite seçen kullanıcı oranı; haftalık kayıt sayısı; 30 gün tutma. Kurulum süresi ölçülmedi.
- **Kanıt sınırı:** Yalnızca kullanıcı talebi ve kod varlığı. Kullanıcı davranışı verisi yok.

### Fikir 8. Dış mekan yeri ve aktivite programı (A, seçenek A1)

- **Ne yapar:** Dördüncü yer olarak "Serbest / dış mekan" eklenir. Seçilirse güç planı üretilmez; aktivite seçimi ana plan olur. `Place` tipi (`exercises.ts` 475), `equipmentAllowed` (511–522) ve `programGen` dallanır.
- **Kullanıcıya nasıl görünür:** Yer ekranında dördüncü seçenek; sonra aktivite çipleri.
- **Neden bekletiliyor:** `knowledge/antrenman.md` §2 yer tablosunu, §8 ise yalnızca kardiyo tercihlerini tanımlıyor. Kardiyo ağırlıklı bir programın haftalık dağılımı için alan kuralı yok. Bu bir insan (antrenör) kararı.
- **Maliyet:** Büyük. TS (üretici dalı, tip, ekran, i18n) ve alan dosyası değişikliği (insan imzası).
- **Risk:** Alan kuralı olmadan üretilen kardiyo planı. Kalori tahmini (70 kg). Güç kazanımı yerine yalnızca aktivite algısı oluşması.
- **Ölçüt:** Önce kural onayı; sonra görev testi.
- **Kanıt sınırı:** Çok düşük. Kullanıcı talebi ve kod var; ürün ihtiyacı doğrulanmadı.

### Fikir 4. Öğün sayısı: tek seçim, üretilebilir olan ve elle kurulum ayrımı (C)

- **Sorun:** Kullanıcı 1, 2, 3, 4 istiyor. Kod ve tasarım bunu desteklemiyor:
  - Üretici yalnızca 3–6 öğün üretir (`DietSetupScreen.tsx` 53 `MEAL_COUNTS`; `dietGen.ts` LAYOUTS). 1–2 yalnızca elle kurulumda (54 `BUILD_MEAL_COUNTS`).
  - `generatorMealCount` 1–2'yi 3'e yuvarlar (62). Mod değişiminde sessiz düşüş (432).
  - v3 tasarımında (`diyet-kurulum-v3.html` "Başka sayı") 1 ve 2 çoklu toggle (`aria-pressed`) olarak tasarlanmış. Yani tek seçim değil ve ana çiplerle bağlantısız.
  - Kodda 1–2 için OMAD ve 16:8 ipuçları var (`FASTING_HINTS` 76–79, satır 459–463). Tasarım bunların varsayılan akışta olmamasını istiyor.
- **Ne yapar:** Tek radyo grubu: 3, 4, 5, 6 (üretilebilir). Altında ayrı tek seçim: "Elle kur (1–2 öğün)". Varsayılan 4 (kodda `useState(4)`).
- **"Önerilen" işareti:** Önerilen sayı bir sağlık ve beslenme kararıdır. `knowledge/beslenme.md` §6 "onay bekliyor" durumunda. Bu nedenle "önerilen" değil "varsayılan" yazılmalı. "Önerilen" yalnızca diyetisyen onayından sonra kullanılır.
- **Kullanıcının 1–4 isteği için alternatif:** 1–2 seçilirse ekran elle kurulum moduna geçer, "Porsiyonları sen paylaştırırsın" notu gösterilir ve OMAD ipucu gösterilmez. Bu, 1–4 tek seçimini karşılar ama üretilmeyen bir seçeneği üretilebilir gibi göstermez.
- **Kullanıcıya nasıl görünür:** Tek radyo grubu, "Varsayılan" etiketi 4'te. 1–2 altında ayrı seçim.
- **Neden biz:** Rakip bulgusu yok; bu bir tutarlılık ve güven düzeltmesi.
- **Maliyet:** Küçük. TS. OTA.
- **Risk:** 1–2 öğün sağlık riski (`knowledge/beslenme.md` §9: uygulama bu durumları sormuyor). Sessiz düşüş devam ederse kullanıcı yanlış menü alır. "Varsayılan" etiketinin sağlık iddiası taşımaması gerekir.
- **Ölçüt:** Mod değişiminde seçimin korunma oranı %100. Sessiz düşüş 0.
- **Kanıt sınırı:** Kod okuması; kullanıcı testi yok.

### Fikir 5. Hareketleri gör ve düzenle ekranı (D)

- **Sorun:** v3 özet ekranında gün ve hareket düzeyi yok; yalnızca dört satır ve "Düzenle" (adım 1'e döner). Bugünkü kodda iki yol var: (a) önizlemede gün içindeki hareket listesi salt okunur (`SportSetupScreen.tsx` 450–465); (b) "Düzenle" ile `ProgramEditorScreen` açılır (ekleme: `ExercisePicker`; silme: satıra dokun, "Hareketi kaldır"; 520–528). Yani düzenleyici var ama v3 akışında görünmüyor, ve filtre sorunu (Fikir 1) taşıyor.
- **Ne yapar:** Özet ekranına ikincil "Hareketleri gör ve düzenle". Gün çipleri, altında gün listesi. Her satırda "Değiştir" ve "Çıkar". "Hareket ekle" yalnızca yer, seviye ve bölge filtreli havuzdan. Uyarı (engel değil): bir kas grubu haftada 0 set kalırsa `knowledge/antrenman.md` §9'a göre uyarı.
- **Kullanıcıya nasıl görünür:** Gün listesi, satır başında "×" ve "Değiştir". Gün başına hareket sayısı. Uyarı metni nötr.
- **Neden biz:** Yeni altyapı değil; mevcut düzenleyicinin sunumu ve filtresi.
- **Maliyet:** Orta. TS. Fikir 1 önkoşul. OTA.
- **Risk:** (a) Çıkarma ile bölge kapsamı boşalabilir. (b) Hacim sınırı tanımsız (`knowledge/antrenman.md` §6: "TANIMLI DEĞİL"). Bu yüzden "fazla" ya da "az" yargısı sayı uydurmadan verilemez. (c) Manuel programın sorumluluğu kullanıcıda; antrenör notu gerekli.
- **Ölçüt:** Düzenleme yapan kullanıcı oranı. Kaydedilen programda filtre ihlali 0. Kaydetmeden önce geri dönüş oranı.
- **Kanıt sınırı:** Kod var; kullanıcı davranışı ölçülmedi.

### Fikir 6. Kaydetmeden önce "ne değişiyor" kartı, olgusal etiketler (E)

- **Sorun:** Program türü etiketleri (ör. "Üst/Alt", "Tüm vücut") hem yetersiz hem kapsamı dar. Bugün kayıtlı bir stil yok. `UserPlan` (`types.ts` 209–219) yalnızca `targets`, `weekMenu`, `program`, `cardio`, `notes`, `shopping`, `createdAt` tutuyor; yer, seviye, stil ve diyet stili alanı yok. Elle kurulan ve yapıştırılan programların stili hiç yok. Yani onay ekranı "Mevcut" değerini gösteremez.
- **Seçenekler:**
  - (a) **Yalnız gün ve yer.** "4 gün · Salon · Orta seviye". Basit ve iddiasız; ama neyin değiştiğini söylemez.
  - (b) **Olgusal fark ve hafta şeridi (önerilen).** "Eski: Üst/Alt → Yeni: Tüm vücut · 4 gün · Salon". Altında her gün için hareket sayısı ve kas grupları ("Pzt: göğüs, sırt, omuz · 6 hareket"). Eski değer kayıtlı değilse "Önceki program (etiket kayıtlı değil)". Süre yazılmaz (antrenman §5 onay bekliyor).
  - (c) **Hedef odaklı isimler** ("Kas kazanımı için Üst/Alt"). Reddedildi: etki iddiası taşır; `knowledge/antrenman.md` §3 onay bekliyor.
- **Tavsiye: (b).** Gerekçe: Kullanıcının sorusu "ne değişiyor?" ve yanıt doğrudan veriden türetilir. Yeni bir etiket sistemi ya da iddia gerektirmez. Etiketler mevcut kod çevirileriyle kalır (`sport.style.*`: Tüm vücut, Üst/Alt, Bölge bölge; `dietData.style.*`: Dengeli, Yüksek protein, Düşük karbonhidrat, Akdeniz).
- **Kullanıcıya nasıl görünür:** Kaydet öncesi kart: eski ve yeni satırlar, altında hafta şeridi. Düğmeler "Vazgeç" ve "Kaydet" (eşit ağırlıkta).
- **Maliyet:** Orta. TS: `styleKey` gibi isteğe bağlı bir alan (geriye uyumlu), kart bileşeni. Yeni bir alan `store.tsx` içindeki bulut snapshot'ına (688–853) girer; şema ve eski sürüm uyumu kontrol edilmeli. OTA uygun.
- **Risk:** (a) Yanlış etiketin kaydedilmesi, eski programın yanlış gösterilmesi. (b) Bulut şeması. (c) Kullanıcı kayıtlı bir stili olmayan eski programda kafa karışıklığı; "etiket kayıtlı değil" metni bunu çözer.
- **Ölçüt:** Görev testi (5–8 kişi): "Ne değişti?" sorusuna doğru yanıt oranı. Kaydettikten sonra geri alma talebi (7. fikirle birlikte).
- **Kanıt sınırı:** Kod okuması. Kullanıcı testi yok. Store yorumları örneklemi küçük; etiket konusu bulunamadı.

### Fikir 7. Bir kez geri alma, 24 saat (kaydet onayı)

- **Sorun:** Kayıt doğrudan üzerine yazıyor (`SportSetupScreen.tsx` 190–210; `DietSetupScreen.tsx` 258–275, `setPlan`). Store içinde geçmiş ya da geri alma alanı yok (`store.tsx` yalnızca bulut snapshot'ı içeriyor).
- **Ne yapar:** Kaydetmeden önceki plan 24 saat `previousPlan` olarak saklanır. "Önceki programa dön" yalnızca bir kez çalışır; süre dolunca kapanır. Kapsam (yalnız program mı, menü mü, set kayıtları da mı) insan kararı.
- **Kullanıcıya nasıl görünür:** Kayıttan sonra "Önceki programa dön" ve kalan süre (dakika çözünürlüğü). Duyuru: "Önceki programa bir kez dönebilirsin."
- **Maliyet:** Orta–büyük. TS: plan modeline alan, bulut snapshot boyutu, süre yönetimi, cihazlar arası davranış. Eski sürümlerle uyum: eski uygulama `previousPlan` alanını bilmez; bu zararsız olmalı ama doğrulanmalı. Native gerekmez; ancak şema değişikliği olduğu için dağıtım sırası planlanmalı.
- **Risk:** (a) Set kayıtlarının karışması: tasarım "silinmez" diyor; kod doğrulanmadı. (b) Menü geri alındığında günlük değişikliklerin yeniden kurulması (tasarım bunu açıkça yazıyor). (c) 24 saat süresinin ve kapsamının kullanıcı beklentisine uygun olup olmadığı.
- **Ölçüt:** Geri alma kullanım oranı. Geri alma sonrası veri kaybı şikayeti (store yorumlarında gözlem; küçük örnek).
- **Kanıt sınırı:** Düşük. Kod doğrulanmadı; kullanıcı davranışı yok.

---

## Kanıt sınırları (genel)

- Rakip raporu: store sayfalarında yalnızca 2–5 yorum var; şikâyet ve övgü örüntüsü istatistiksel değil. Alerji, kısıt, öğün sayısı ve program etiketi konularında yorum bulunamadı. Bu fikirler rakip kanıtına değil kod okumasına ve tasarım gerekçesine dayanıyor.
- Hiçbir öneri kullanıcıyla test edilmedi. Tutma, tamamlama ve kayıt doğruluğu üzerindeki etkisi bilinmiyor.
- Sağlık ile ilgili öneriler (B, C, A ve ek sayılar) uzman onayı olmadan kesinleşmez.
- Kalori tahmini (`kcalPerMin`) 70 kg MET değerlerine dayanır; kullanıcıya gösterilirse "tahmini" etiketi gerekir.

---

## İnsan kararı gerekenler

1. **Alerjen kapsamı (B):** yumurta, soya, kabuklu deniz ürünü, süt alerjisi ve buğday için kategori eklenecek mi? Bu, `foods.ts` içindeki bayrakların tamamının denetimini ve `knowledge/beslenme.md` §7'nin güncellenmesini gerektirir. `knowledge/beslenme.md` onay tablosuna göre besin veritabanı değerleri henüz denetlenmedi.
2. **Sağlık metninin üçüncü taraf modele gitmesi (B):** kullanıcıya aydınlatma ve onay metni; veri saklama süresi.
3. **Tıbbi güvence metni (B):** "Bu kayıt tıbbi güvence değildir" ifadesinin yeri ve dili; hangi ifadelerde `seeDoctor` gösterileceği. Diyetisyen onayı.
4. **Mini analiz modeli ve maliyeti (B):** `mini-analyze` varsayılanı Sonnet; kısa metin için Haiku gibi daha ucuz bir model denensin mi?
5. **Aktivite kapsamı ve süre (A, Fikir 3, 8):** hangi aktiviteler, hangi süre aralığı, `knowledge/antrenman.md` §2 ve §8 güncellemesi. Dış mekan yeri (Fikir 8) için alan kuralı yazılmadan kod yazılmamalı.
6. **Veri düzeltmesi (A):** "Tenis", "Yüzme", "Barfiks" gibi hareketlerin ekipman etiketi (`bodyweight`) ayrılacak mı?
7. **Öğün sayısı (C):** 1–2 elle kurulum yolu kalacak mı; OMAD ve 16:8 ipuçları varsayılan akıştan kaldırılacak mı; "önerilen" sayısı diyetisyen onayıyla mı belirlenecek?
8. **Manuel hareket ekleme sınırı (D):** hacim ve set sınırı `knowledge/antrenman.md` §6 tanımlanmadan uyarı metni hangi sayıyı kullanacak? Şimdilik sayı uydurulmamalı.
9. **Program etiketleri (E):** Fikir 6 (b) kabul edilirse etiket kümesi ve "etiket kayıtlı değil" metni ürün onayı alacak.
10. **Geri alma süresi ve kapsamı (E, Fikir 7):** 24 saat örnek; program mı, menü mü, set kayıtları mı?
11. **Dinlenme süresi varsayılanı (60 sn):** spor alanı uzman onayı bekliyor (`knowledge/antrenman.md`'de dinlenme yok). Titreşim varsayılanı ürün kararı.
12. **Kaydet onayı ekranı biçimi (E):** alt pencere mi ayrı ekran mı; tasarım alt pencere öneriyor, ürün karar verecek.

---

## Uygulama sırası önerisi (karar sonrası)

1. Fikir 1 (acil filtre düzeltmesi) ve Fikir 4 (sessiz öğün düşüşü): küçük, güvenlik ve doğruluk düzeltmesi. İnsan kararı beklemez.
2. Fikir 2'nin önkoşulu: alerjen kapsam kararı (insan kararı 1) ve tablo testleri. Sonra akış.
3. Fikir 3 (A2): insan kararı 5 ve 6 sonrası.
4. Fikir 5 ve Fikir 6: Fikir 1 sonrası.
5. Fikir 7: şema ve sync kontrolü sonrası. Fikir 8: alan kuralı onayı sonrası.

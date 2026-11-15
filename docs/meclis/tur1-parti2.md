# Tur 1 — Parti 2 (Derinlik ve doğruluk): Açılış savunması

Tarih: 2026-11-05. Taraf: Parti 2. Kapsam: uygulama kodunun yalnızca okunması ve ölçülmesi. Uygulama kodu, `knowledge/` ve diğer dosyalar değiştirilmedi.

---

## 0. Yöntem ve kanıt sınırı

**Okunan dosyalar:** `knowledge/beslenme.md`, `knowledge/antrenman.md`, `src/onboarding.ts`, `src/dietGen.ts`, `src/foods.ts`, `src/programGen.ts`, `src/exercises.ts`, `src/calories.ts`, `src/mini.ts`, `src/miniAnalyze.ts`, `src/report.ts`, `src/analysis.ts`, `src/components/Mini.tsx` (ilgili bölümler), `supabase/functions/mini/index.ts`, `supabase/functions/mini-analyze/index.ts`.

**Ölçüm:** `src` içindeki ilgili TS dosyaları salt okunur olarak CommonJS'e çevrildi (çalışma klasörü: scratchpad), i18n/utils için yalnızca metin stub'ları kullanıldı ve fonksiyonlar doğrudan çağrıldı. Hesaplar `knowledge/` dosyasındaki formüllerle ayrıca yeniden yapıldı. Kanıt olarak kullanılan betikler (uygulama klasörü dışında): `C:\Users\kaane\AppData\Local\Temp\claude\2ba06ea90a907e40\198d5c67-7dd8-4fa6-85ed-54a40be28dec\scratchpad\sim.js`, `...\scratchpad\sim2.js`, `...\scratchpad\sim3.js` (derleme için `build.js`, çıktılar `scratchpad\out\`).

**Kanıt sınırı (dürüstçe):**
- Cihaz ya da emülatör testi yapılmadı. Tarayıcı önizlemesi klavye davranışı için de anlamsız (CLAUDE.md).
- Kullanım verisi yok. `src` içinde analitik, telemetri ya da olay kaydı bulunmuyor; Mini'nin kaç kişi tarafından, ne sıklıkla kullanıldığı bu depodan ölçülemez.
- Mini'nin canlı model cevapları ölçülmedi. Değerlendirme kod ve sunucu sözleşmesi üzerinden yapıldı.
- MET değerleri ve besin değerleri dış kaynakla karşılaştırılmadı. Yalnızca iç tutarlılık (`knowledge/beslenme.md` §8 kuralları, formüller) denetlendi.
- `knowledge/` dosyaları imzasız (diyetisyen ve antrenör onayı boş). Bu yüzden "doğru" ya da "yanlış" hükmü değil, "onaylı tabloyla uyumsuz" tespiti yapılıyor.

---

## 1. Partinin temel önermesi

1. **Sayılar önce doğru olmalı.** Kalori, makro ve program yanlışsa kullanıcıya zarar verir; derinlik ancak doğru temel üzerinde değer üretir.
2. **Tek doğru kaynak gerçekten tek olmalı.** `knowledge/` onaylı kaynaktır. Kodun bu kaynaktan sapması, ya tabloya işlenip imzalanmalı ya da koddan geri alınmalı.
3. **Derinlik ileri kullanıcıya değer katar:** veri dışa aktarımı (XLSX), vücut analizi karşılaştırması, trend ve 7 günlük menü/alışveriş listesi.
4. **Mini yalnızca kanıtlanabilir ve onaylı işleri yapmalı.** Belirsizlikte sorar; yazmadan önce onay ister; besin değerlerini kendi veri tabanından alır.
5. **Bağlılık yalnızca doğru ve kullanışlı çıktıdan gelmeli.** Yanlış sayıya dayalı bağlılık, kullanıcı fark ettiğinde güveni tamamen bitirir.

---

## 2. Doğruluk ve veri

### 2.1 Kalori hedefi onaylı tabloyla uyuşmuyor (kanıtlı)

Kaynak: `src/onboarding.ts` `ACTIVITIES` (satır 64–70) ve `activityFactor` (satır 145). `knowledge/beslenme.md` §2 (satır 41–49).

| Aktivite | knowledge §2 | Kod |
|---|---|---|
| Hareketsiz | 1.20 | 1.20 |
| Az hareketli | 1.375 | 1.30 |
| Orta | 1.55 | 1.40 |
| Aktif | 1.725 | 1.55 |
| Çok aktif | 1.90 | 1.75 |
| Seçim yoksa varsayılan | 1.375 (knowledge §2 satır 49) | 1.30 (satır 145) |

Simülasyon (aynı mifflin BMR, hedef "dengeli kilo verme", −0,5 kg/hafta):

| Profil | Kod TDEE | Kod hedef kcal | Knowledge TDEE | Knowledge hedef kcal | Fark |
|---|---|---|---|---|---|
| E1 erkek 80 kg, 180 cm, 30 y, orta | 2 492 | **1 940** | 2 759 | 2 210 | −270 (−12%) |
| E3 erkek 75 kg, 178 cm, 25 y, az hareketli, kas (+0,25) | 2 266 | 2 540 | 2 396 | 2 670 | −130 (−5%) |
| E4 erkek 113 kg, 185 cm, 30 y, aktif | 3 319 | **2 770** | 3 694 | 3 140 | −370 (−12%) |
| E2 kadın 65 kg, 165 cm, 35 y, hareketsiz | 1 614 | 1 350 | 1 614 | 1 350 | 0 |

Sonuç: Kod, onaylı tabloya göre daha düşük hedef veriyor. Tablo doğruysa E1 için "dengeli" hız (−0,5 kg/hafta) gerçekte yaklaşık −0,75 kg/hafta kayba karşılık gelir (819 kcal/gün açık × 7 / 7700). Kullanıcı etiketin söylediğinden daha hızlı kilo kaybeder. Bu, kodun yorumunun kendisi de kabul ettiği bir sapma: satır 49–56 "eski merdiven cömertti, düşürüldü" diyor ama düşürme `knowledge/beslenme.md` §2'ye işlenmedi ve diyetisyen onayı beklemeden uygulandı.

### 2.2 Katch-McArdle, knowledge'da yok ve sapma yaratıyor (kanıtlı)

`onboarding.ts` `restingEnergy` (satır 220–233): vücut yağ oranı girilirse Mifflin ile Katch-McArdle'ın **küçüğü** alınır. `knowledge/beslenme.md` §1 yalnızca Mifflin-St Jeor diyor ve bu formülün kullanıldığı yeri gösteriyor.

Ölçüm: 113 kg, 185 cm, 30 y erkek, yağ %35 girilince BMR 1 957 (girilmezse 2 141, knowledge 2 141). Hedef kcal 2 480 (girilmezse 2 770). Fark −290 kcal/gün. Kod yorumu (satır 207–218) bunu "tasarım kararı, literatür değeri değil" diye işaretliyor; yani sapma bilinçli, ama knowledge'a işlenmemiş.

### 2.3 Menü ortalaması hedeften sapıyor (ölçüldü)

`dietGen.ts` `generateWeekMenu`, 4 öğün, dengeli stil, 7 gün ortalaması (`menuAverages`):

| Profil | Hedef kcal / P / K / Y | Menü kcal / P / K / Y | Kcal sapma |
|---|---|---|---|
| E1 | 1 940 / 160 / 181 / 64 | 2 083 / 151 / 184 / 83 | +7,4% |
| E2 | 1 350 / 130 / 91 / 52 | 1 528 / 124 / 103 / 69 | +13,2% |
| E3 | 2 540 / 150 / 325 / 71 | 2 472 / 157 / 266 / 87 | −2,7% (karbonhidrat −18%, yağ +23%) |

Yağ hedefi sürekli aşılıyor (+23% ile +33%). Protein tutarlı. Kalori sapması büyük ölçüde yağdan geliyor. Kod tarafında `knowledge` §4'teki yağ tabanı (kilo × 0,8 g) hedefe dahil ama menü üretimi bu tabanı kapatamıyor. Sonuç: menüden takip eden kullanıcı hedefine ulaşamıyor. Not: E1'de menü ortalaması (2 083) yukarıdaki kod hedefinden yüksek olduğu için iki sapma kısmen birbirini dengeliyor; yine de hedef ekranı ile menü gerçekte uyuşmuyor.

### 2.4 Besin veri tabanı `knowledge/beslenme.md` §8 kurallarını ihlal ediyor (kanıtlı, 306 kayıt)

- **Enerji tutarlılığı (±%15):** 20 kayıt başarısız. 3'ü alkol (Bira 140 kcal ↔ 50 hesap; Şarap 125 ↔ 16; Rakı 110 ↔ 0). Kuralda alkol ya da lif istisnası yok. Sebze ve meyvelerin çoğu (lif nedeniyle %15–29 sapma: ıspanak, roka, marul, maydanoz, salatalık, karpuz, erik vb.), bir kakao tozu (%59) ve seitan (%23). `foods.ts` satır 350–352 (alkol), satır 123 (kakao).
- **Makro toplamı ≤ 100 g:** 4 kayıt `adet` biriminde (Döner ekmek arası, Kıymalı pide, Kumpir, Waffle). Gram karşılığı tanımlı değil, dolayısıyla §8 bunları denetleyemiyor. §8'in "porsiyon adet → gram dönüşümü 0 olamaz" kuralı da bu kayıtlar için karşılanmıyor.
- **100 g'da > 900 kcal:** yok.

Sonuç: Kural ile veri arasında çözülmemiş bir uyumsuzluk var. Bu bir insan uzman kararıdır: kural istisna mı ister (lif, alkol, adet), yoksa veri mi düzeltilmeli? Ajan karar vermemeli.

### 2.5 Sakatlık filtresi sızıyor (kanıtlı, kural `knowledge/antrenman.md` §7'nin kendisi)

`programGen.ts` `generateOptions` (`cautionAllowed`, `exercises.ts` `stress` etiketleri) tüm stillerde, seviye "ileri", salon ile tarandı. Filtre aşağıdaki hareketleri **geçiriyor**:

- **Diz** (knowledge: "Squat, lunge, leg extension"): Goblet Squat, Kettlebell Goblet Squat, Step Up, Vücut Ağırlığı Squat. Bu hareketlerin `stress` alanında `knee` yok (`exercises.ts` satır 213, 214, 216, 218). Goblet squat bir squat'tır.
- **Bel** (knowledge: "Deadlift, barbell row, RDL"): Tek Bacak RDL geçiyor (satır 323, `stress` yok). Bir RDL varyantı.
- **Omuz** (knowledge: "Bench press, dips, upright row"): Dar Tutuş Bench Press (satır 198), Alt Eğimli Bench Press (132), Dumbbell Göğüs Press (133), Eğimli Dumbbell Press (134), Machine Chest Press, Sehpada Dips. Bench press ailesi ve dips ailesi aynı şekilde sızıyor.
- **Dirsek** (knowledge: "Skull crusher, overhead extension"): Tepeden Cable Triceps (satır 307) bir overhead extension varyantı, `stress` yok.

`knowledge/antrenman.md` §7 bunu açıkça "kabul edilemez" olarak tanımlıyor. "Bench press" kapsamının aile mi yoksa yalnız barbell mi olduğu bir insan kararıdır; ama goblet squat ve tek bacak RDL'nin dışarıda kalması için bir karar gerekmiyor, çünkü knowledge kendi listesinde bunları squat ve RDL olarak tanımlıyor. Ayrıca `knowledge` §7 el bileği satırını "exercises.ts içinde tanımlı" diye boş bırakıyor; yani bu bölümün tamamı onaylı değil.

### 2.6 Haftalık kas hacmi: sıfır set ve bölünme kuralı (ölçüldü)

UI akışı `generateOptions` + `buildProgramFromOptions` ile çalışır (`SportSetupScreen.tsx` satır 275, 330). İlk seçenekler alınarak haftalık set toplamı:

| Stil, gün | Haftalık set (ölçüm) | Sıfır set alan kas grupları |
|---|---|---|
| Tüm vücut, 3 gün | göğüs 21, sırt 21, ön bacak 12, arka bacak 12, omuz 12, biceps 9, triceps 9 | **baldır, kalça, core, trapez, ön kol** |
| Tüm vücut, 2 gün | göğüs 14, sırt 14, … | **baldır, kalça, core, trapez, ön kol** |
| Üst/alt, 4 gün | baldır 6, … | core, trapez, ön kol |
| Bölge (4 gün) | baldır 3, arka bacak 4, kalça 4 | core, trapez, ön kol |

`knowledge/antrenman.md` §9: "hiçbir kas grubu haftada 0 set almamalı (kardiyo hariç)" ve "ön/arka bacak: arka bacak ve kalça ihmal edilmemeli". Tüm vücut stilinde baldır ve core hiç yok (`STYLE_PLANS.full`, `programGen.ts` satır 383–398). Kalça da 3 günde 0 set.

Ek kayıt: `knowledge` §3'teki bölünme tablosu, UI'ın 4 gün için sunduğu "Göğüs/Sırt/Omuz/Bacak" stilini (`PROGRAM_STYLES` satır 310, `days: [4]`) kapsamıyor. §3 açıkça "listede olmayan bir gün sayısıyla split eşleştirilmez" diyor. Üstelik `generateProgram` (satır 213), bölünme tablosunu uygulayan fonksiyon, hiçbir ekranda çağrılmıyor (grep ile doğrulandı); yalnızca tanım olarak duruyor.

Üst sınır da yok: tüm vücut 3 gün stilinde göğüs haftada 21 set. Bu sayı, knowledge'da tanımlı bir üst sınır olmadığı için kontrol edilemiyor (§6). Literatürde yaygın referans aralığı göğüs için haftada yaklaşık 10–20 set; bunu dış kaynak olarak doğrulamadım, sadece not düşüyorum.

### 2.7 Antrenman kalorisi gösterimi, kodun kendi yorumuyla çelişiyor (ölçüldü)

`calories.ts` başlık yorumu (satır 58–64): "60 dakikalık bir salon seansı 113 kg için ~300–500 kcal". Formül yalnızca set süresi ve set arası dinlenmeyi sayıyor (4 sn/tekrar + 30 sn/ara). Ölçüm: 113 kg, tüm vücut 3 gün, ilk gün 9 hareket: toplam **192 kcal**, hesaplanan süre 27,5 dk (oturum 60 dk değil). 70 kg için 118 kcal.

Bu değerler yalnızca gösterimde kullanılıyor (satır 46–57, hedefe eklenmiyor; çift sayım yok, bu doğru). Ama program kartında gösterilen 192 kcal, kodun kendi yorumundaki 300–500 aralığının altında ve oturum süresini yansıtmıyor. Kullanıcı bunu "yakılan kalori" olarak okuyabilir.

### 2.8 Knowledge belgeleri gerçekten güncel mi

- `knowledge/beslenme.md` satır 18: "foods.ts içindeki 418 satır" diyor. Dosya şimdi 590 satır ve 306 kayıt (satırlar değişmiş). İmza bölümü boş. Belge, koddaki gerçek değişikliklerle eşitlenmemiş.
- Kod, knowledge'ın "ajanlar yazmaz" ilkesine uyuyor (ajanlar oraya yazmamış) ama koddaki kararlar (aktivite merdiveni, Katch, sakatlık haritası) belgeye geri yazılmamış. "Tek doğru kaynak" iddiası şu an yalnızca kâğıt üzerinde doğru.

---

## 3. Mini

### 3.1 Ne iş görüyor

- Sohbet ve 12 eylem (`mini.ts` `MINI_ACTIONS`): su, öğün durumu, kilo, antrenman ekleme/tamamlama/silme, su hedefi, besin ekleme/çıkarma/öğün değiştirme, seçenek sorma ve ekran açma.
- Gün raporu (`Mini.tsx` `buildDayReport`) model çağrısı yapmadan yerelde üretiliyor. Bu iyi bir tasarım: sayılar kayıtlardan geliyor, uydurma riski yok.
- Lab (tahlil) yorumu ayrı bir işlev (`mini-analyze`, Sonnet modeli varsayılan olarak). Kullanıcı önce onay veriyor (`labReview.consent`, `labReview` locale).

### 3.2 Kullanım ve verimlilik

- **Kullanım ölçülemiyor.** Analitik yok (grep ile doğrulandı). Hangi eylemin ne sıklıkla çalıştığını bilmiyoruz.
- **Maliyet kontrolü:** `supabase/functions/mini/index.ts` kullanıcı başına kota içermiyor. `rate_limited` yalnızca yukarı akıştan (Anthropic 429) gelen bir durum kodunu aktarıyor. Bir kullanıcı sınırsız çağrı yapabilir. Edge Function yorumu (satır 14) "verify_jwt açık" diyor; yalnızca oturum açmış kullanıcılar çağırabilir, ama kullanıcı başına sınır yok.
- **Verimlilik iyi yönleri:** Haiku, `effort: low`, `max_tokens: 2000`, geçmiş 20 mesajla sınırlı, arka uçta model değişkeni (`MINI_MODEL`). Bu sağlam.

### 3.3 Yapay zekâ çıktısının güvenilirliği ve onay

- **Besin değerleri onaysız yazılıyor.** `food.add` ve `meal.set` araç sözleşmesi modelden gelen kcal/p/c/f değerlerini doğrudan kullanıcının günlüğüne yazıyor (`Mini.tsx` `runActions` satır 1128–1300, `setMealItems`). Model bu değerleri `foods.ts` veri tabanından almıyor: `miniSystemPrompt` ve `EdgeProvider` yalnızca mesajları, bağlamı ve sistem metnini gönderiyor. Prompt'ta yalnızca bir örnek var ("200 g tavuk göğsü ≈ 330 kcal"; bu değer veri tabanıyla tutarlı). Yani günlük, veri tabanından bağımsız tahminlerle doluyor ve onay adımı yok.
- **Anahtar kelime koruması:** `intentAllows` (satır 246–260) bir eylemin kullanıcı mesajıyla uyumlu olup olmadığını kelime eşlemesiyle kontrol ediyor. Bu bir koruma; model yanlış aracı seçse bile engelliyor. Ama kelime eşlemesi kaba: "su" gibi kısa sözcükler ile güvenlik sağlanamaz (kod da bunu `$` ile kısmen çözmeye çalışıyor).
- **Belirsizlikte sorma:** `ask.choice` ve `{{A|B|C}}` işaretleri iyi tasarlanmış; belirsiz öğün ve antrenman için tahmin yürütülmüyor.
- **Lab önerileri:** `miniAnalyze.ts` `targetsAllowed` (satır 77–104) öneriyi kullanıcıya göstermeden önce kalori tabanı, yağ tabanı ve makro enerji tutarlılığıyla denetliyor. Bu iyi. Ama iki zayıflık var:
  - Kilo girilmemişse yağ tabanı kontrolü tamamen atlanıyor (satır 85–88).
  - Yaş, boy ya da cinsiyet girilmemişse kalori kontrolü yalnızca 1 200 kcal tabanına bakıyor (satır 100–101). Yani eksik profilde daha az koruma var.
- **Tahlil dosyası dış servise gidiyor:** Kullanıcı onayı var (olumlu), ama bu sağlık verisinin üçüncü taraf bir yapay zekâ servisine gittiği bilgisi "Uygulamada yalnızca Mini'nin yorumu saklanır" cümlesiyle yumuşatılmış. Saklama süresi ve sunucu tarafında geçici tutma politikası kodda tanımlı değil.

---

## 4. Analiz ekranları ve raporlar

- **XLSX raporu** (`report.ts`, `reportBuild.ts`): antrenman ve ölçüm raporu cihazda üretilip paylaşılıyor. Sunucuya gitmiyor. İleri kullanıcı için gerçek değer.
- **Vücut analizi karşılaştırması** (`analysis.ts` `compareAnalyses`, `highlights`, `summarize`): metrik farkı, gürültü eşiği ve yön ayrımı var. Değer: iyi. Sınır: referans aralıkları TANITA raporuna atıf yapıyor (`analysis.ts`, `MetricDef.range` açıklaması) ama knowledge'da bunların hangi popülasyon için olduğu tanımlı değil.
- **7 günlük menü ve alışveriş listesi:** Gerçek değer. Ama §2.3'teki hedef sapması, ekranın gösterdiği hedef ile menünün gerçek ortalaması arasında fark yaratıyor. Kullanıcı kendini yanlış değerlendirir.
- **Kalori gösterimi:** Yanıltıcı (§2.7).

---

## 5. Kullanıcıyı bağlama: sağlıklı, değere dayalı bağlılık

- Değer kaynağı zaten var: doğru hedef, dışa aktarılabilir rapor, 7 günlük menü, Mini ile hızlı kayıt (emek azaltıyor).
- Bağlılığı yanlış sayılar bitirir. Kullanıcı hedefi takip edip yanlış sonuç alırsa uygulamadan ayrılır, ama uzun vadeli güvenini de kaybeder.
- Önerim: bağlılık mekaniği (seri, rozet) değil, **açıklama ve geri alma** mekaniği. Her hedef değişikliğinde "neden bu sayı" ve hangi formül kullanıldığı görünsün; her Mini yazımı "geri al" ile iptal edilebilsin; besin değeri tahmin edildiğinde kaynağı (veri tabanı mı, tahmin mi) işaretlensin.
- Gamification (`achievements.ts`, `StreakFlame`) Parti 3'ün alanı. Bu tarafta yalnız şunu not ediyorum: rozet ve seri, yanlış sayıya dayanıyorsa değer üretmez.

---

## 6. Riskler ve zayıf noktalar (öncelik sırasıyla)

**Yüksek: kullanıcıya zarar verebilecek**

- **R1. Kalori hedefi onaylı tablodan sapıyor** (§2.1). E1 için %12 fark. Kullanıcı "dengeli" hızın gerçekte hızlı olduğunu bilmiyor. Tablo doğruysa bu, kilo verirken gereksiz açık demek.
- **R2. Sakatlık filtresi sızıyor** (§2.5). Diz, bel, omuz ve dirsek işaretli bir kullanıcıya uygun olmayan hareketler gelebilir. Knowledge bunu "kabul edilemez" diye tanımlıyor.
- **R3. Haftalık kas hacmi sıfır bazı gruplar için** (§2.6). Tüm vücut stilinde baldır ve core hiç çalışmıyor; kalça 3 günde sıfır. Yanlış program, yaralanma değil ama gelişim kaybı ve dengesizlik demek.
- **R4. Menü yağ hedefini aşıyor** (§2.3), +%23 ile +%33. Kalori sapması buna bağlı.

**Orta**

- **R5. Mini besin değerlerini onaysız yazıyor** (§3.3). Model tahmini, veri tabanına bağlı değil.
- **R6. Mini için kullanıcı başına kota yok** (§3.2). Maliyet ve kötüye kullanım riski.
- **R7. Eksik besin bayrakları:** Vegan kısıtında Kek, Brownie, Waffle, Açma, Kurabiye, Simit ve Baklava (tereyağı) geçiyor; vejetaryen kısıtında Jelibon (çoğu jelatinli, ürüne göre değişir); glutensiz kısıtında Ezogelin (bulgur içerir); fındıksız kısıtında Kestane (ağaç yemişi olarak sınıflanabilir). Üretilen menülerde 306 kayıtlık havuzla 7 gün × farklı kalori taramasında yalnızca Granola (vegan, bal içerebilir) göründü; diğerleri "treat" türü olduğu için otomatik menüye girmiyor, ama kullanıcı elle ekleyebiliyor. Elle ekleme ekranı (`FoodPicker`) kısıtları hiç uygulamıyor (`allowed` çağrısı yok).
- **R8. Tahlil dosyasının saklama ve aktarım politikası kodda tanımlı değil** (§3.3).
- **R9. Lab kontrolü eksik profilde zayıflıyor** (§3.3).

**Düşük**

- **R10. Antrenman kalorisi gösterimi yanıltıcı** (§2.7).
- **R11. Knowledge belgeleri güncel değil ve imzasız** (§2.8). Belge, kodun fiilen davrandığını göstermiyor.
- **R12. Kullanılmayan kod:** `generateProgram` ve bölünme tablosu, UI'da çağrılmıyor. Yanlış tekrar ve bakım yükü.

---

## 7. Puanlama (Parti 2, kendi tarafım, 1–5)

| Başlık | Puan | Kısa gerekçe |
|---|---|---|
| 1. Ne kadar kullanışlı | 4 | İleri kullanıcı için rapor, analiz ve menü değer katıyor. |
| 2. Ne kadar kullanıcı dostu | 3 | Derin ekranlar yoğun; Mini'nin belirsizlik sorma akışı iyi. |
| 3. Bağlılık (sağlıklı mı) | 3 | Değer kaynağı var, ama yanlış sayılar bağlılığı bitirebilir. |
| 4. Yapması gereken iş ve doğruluk | 2 | Kalori, sakatlık, kas hacmi ve besin verisinde kanıtlı sapmalar var. |
| 5. Mini: verimlilik ve güvenilirlik | 2 | Kullanım ölçülmüyor, kota yok, besin değerleri onaysız yazılıyor. |
| 6. Geçiş ve merak | 3 | Parti 3'ün alanı; bu tarafta yorum sınırlı. |
| 7. Diğer (güven, bakım, güvenlik) | 2 | Belge sürüklenmesi, ölü kod, imzasız knowledge. |

Toplam: 19 / 35. Bu puan, kendi tarafımın kanıtlı kusurlarını da içeriyor. Parti 2'nin güçlü yönü derinlik; zayıf yönü doğruluk. Bu meclis turunda, derinliğin değer üretebilmesi için önce doğruluğun düzeltilmesi gerektiğini savunuyorum.

---

## 8. Önerilen eylemler (uygulanmadı; insan kararı ya da sonraki tur)

Bu eylemlerin hiçbiri uygulanmadı. Kod değişikliği önerisi ve belge kararı ayrıdır.

1. **Aktivite katsayıları:** `knowledge/beslenme.md` §2 ile `onboarding.ts` arasındaki fark bir diyetisyen kararıdır. Ya tablo kod değerlerine göre güncellenip imzalanmalı, ya da kod knowledge tablosuna geri döndürülmeli. Varsayılanın (1.375 ya da 1.30) da karara bağlanması gerekiyor.
2. **Sakatlık etiketleri:** Goblet squat, Step Up, Vücut Ağırlığı Squat (diz); Tek Bacak RDL (bel); bench press ve dips ailesi (omuz); Tepeden Cable Triceps (dirsek) için `stress` etiketleri eklenmeli ve bir test yazılmalı. "Bench press" ailesinin kapsamı antrenör kararı.
3. **Kas hacmi:** Tüm vücut ve bölge stillerine baldır, core, kalça ve trapez eklenmeli; haftalık min/maks set tablosu (`knowledge/antrenman.md` §6) antrenör tarafından doldurulmalı.
4. **Besin verisi:** §8 kuralında alkol ve lif istisnası ya da adet kayıtlarına gram karşılığı kararı; ardından 20 başarısız kaydın düzeltilmesi.
5. **Mini:** `food.add`/`meal.set` için önizleme ve onay adımı; mümkünse besin değerinin `foods.ts`'ten eşleştirilmesi; sunucuda kullanıcı başına kota.
6. **Belge:** `knowledge/beslenme.md` içindeki satır sayısı ve açıklamalar güncellenmeli; kodda uygulanan sapmalar belgeye işlenmeli.

---

## Sonuç (Tur 1)

Derinlik ve veri katma değeri gerçek. Ama doğruluk tarafında kanıtlı açıklar var: kalori hedefi onaylı tablodan düşük, sakatlık filtresi sızıyor, bazı kas grupları sıfır set alıyor, menü yağ hedefini aşıyor ve Mini besin değerlerini onaysız yazıyor. Bu açıklar kullanıcıya zarar verebileceği için derinlik tartışmasından önce kapatılmalı.

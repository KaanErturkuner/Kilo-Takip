# Diyet Kurulu: üretici teşhisi, kişi tipleri, tarif ve kural önerileri

Tarih: 2026-11-05 · Durum: taslak, diyetisyen ve kullanıcı kararı bekliyor
Kapsam: yalnızca bu rapor yazıldı. Uygulama kodu, `knowledge/` ve `.claude/` değiştirilmedi.

## 0. Kanıt düzeyi ve yöntem

Okunanlar: `src/dietGen.ts`, `src/recipes.ts`, `src/foods.ts` (satır 1-150 ve bayrak/yardımcı fonksiyonlar), `src/i18n/locales/dietData.ts` (1-60), `knowledge/beslenme.md`, `docs/inovasyon/tasarim/diyet-kurulum-v5.html`.

Etiketler:
- **[K]** kod okuma, satır numarasıyla.
- **[V]** veri ölçümü. Üç küçük betik (`recipe_audit2.mjs`, `pools.mjs`, `check2.mjs`) `foods.ts` ve `recipes.ts` dosyalarını ayrıştırarak çalıştırıldı. Betikler sistem geçici klasöründe duruyor, repoya yazılmadı.
- **[B]** `beslenme.md` veya v5 tasarımındaki belge ifadesi.
- **[DK]** diyetisyen onayı bekliyor.

Sınır: üretici (`generateWeekMenu`) çalıştırılmadı. Üretilen menünün gerçek günlük değerleri ölçülmedi. Tarif kalori ve makroları `foods.ts` değerlerinden hesaplandı. Bu değerler `beslenme.md` onay tablosunda "denetlenmedi" olarak işaretli, bu yüzden tüm sayılar [DK] altındadır.

---

## 1. Sorun teşhisi: üretici neden uygulanamaz menü üretiyor

**D1. Tek kalıp, kişi tipi değişkeni yok [K].**
`LAYOUTS` (`dietGen.ts:33-60`) yalnızca öğün sayısına bağlı. Her öğünün rol sırası sabit (`dietGen.ts:230-275`):
- Kahvaltı: protein, sebze, karbonhidrat, yağ.
- Ana öğün: aynı dört rol.
- Ara öğün: protein, meyve, yağ.

Yedi günün tamamı aynı yapıda. Çorba, salata-kase, tek tencere gibi biçim yok. `DietOptions` (`dietGen.ts:117-127`) hedef türünü, aktivite düzeyini, mutfak yetkinliğini, zaman ve bütçe bilgisini taşımıyor. Yalnızca `mealCount`, `restrictions`, `style`, `dislikes`, `quickOnly`, `sweetSnacks` alanları var.

**D2. Öğün sayısında 1-2 seçeneği yok, sessiz düşüş var [K][B].**
- `MealCount` tipi `3 | 4 | 5 | 6` (`dietGen.ts:28`).
- `dietGen.ts:204`: `LAYOUTS[opts.mealCount] ?? LAYOUTS[4]`. 1 veya 2 değeri gelirse üretici sessizce 4 öğün üretir.
- v5 tasarımı 1-4 seçimi sunuyor ve 1-2 için "menü elle kurulur" diyor (`diyet-kurulum-v5.html:226-233`).
- Varsayılan çelişiyor: v5 3 öğün (`:227-229`), `DEFAULT_DIET_OPTIONS` 4 öğün (`dietGen.ts:130`).
- `beslenme.md` §6 yalnızca 3-6 öğün tablosu içeriyor.

**D3. Tarif katmanı üreticiye bağlı değil [K][V].**
`recipes.ts` içinde 44 tarif var; her biri adım ve süre içeriyor. `dietGen.ts` bu dosyayı içe aktarmıyor. Üretilen satırlar ham besin biçiminde: "Tavuk göğsü (ızgara) 150 g". Kullanıcı menüde yapılış ya da süre bulamaz. Alışveriş listesi (`dietGen.ts:417`) yalnızca ham gram toplamı verir. Tarif ekranları (`RecipeSheet`, `MenuScreen`) ayrı çalışıyor ve menü satırı ile tarif arasında kimlik bağı yok.

**D4. Hazırlık süresi tutarsız, "pratik" filtresi yanlış sonuç veriyor [K][V].**
- `FoodDef.prep` 1 değeri "15 dk" anlamına geliyor (`foods.ts:66-69`).
- `quickOnly` filtresi yalnızca `prep <= 1` bakıyor (`foods.ts:510-512`, `dietGen.ts:147`).
- `prep: 1` olan fırın ürünleri: fırın patates (`foods.ts:100`), ev köftesi "(fırın)" (`foods.ts:93`), fırında patlıcan (`foods.ts:101`), somon (`foods.ts:145`), levrek (`foods.ts:146`).
- Aynı yemeklerin tarif süreleri: fırında somon 30 dk, fırında levrek 35 dk, fırında köfte ve patates 40 dk (`recipes.ts`).
- Sonuç: "pratik" modu fırın yemeklerini 15 dk diye sunuyor.
- Ayrıca `mercimek-corbasi-ogun` 35 dk ama "Pratik" etiketi taşıyor (`recipes.ts:341-352`). Tarif kataloğunda bu tek tutarsızlık.

**D5. Porsiyon kırpması makro hedefini sessizce kaçırır [K].**
- `portionFor` (`dietGen.ts:92-99`) hedef gramı `min` ve `max` ile kırpıyor. Kırpılan fark telafi edilmiyor.
- Sabit sebze porsiyonu (`dietGen.ts:254` `veg.min ?? 100`, `dietGen.ts:270` `veg.min ?? 150`) makro hedefinin dışında kalori ekliyor.
- Kalan makro takibi yalnızca karbonhidrat ve yağda (`dietGen.ts:256, 258, 272, 274`). Protein fazlası sonraki öğünlere aktarılmıyor.
- `menuAverages` (`dietGen.ts:291`) sapmayı ölçebiliyor, ancak üretici kendi sapmasını düzeltmiyor.

**D6. Tercih ve kısıt eşlemesi yapısal değil [K][B].**
- `dislikes` yalnızca besin kimliği listesi (`dietGen.ts:121`). `Restriction` tipi 7 değer (`foods.ts:436`).
- v5 tercih metnini ve alerjiyi etiket olarak tutuyor (`diyet-kurulum-v5.html:274-299`). "Kırmızı et yok" onayı hiçbir `DietOptions` alanına bağlanmıyor. Onaylanan madde yalnızca özet metninde yer alıyor.
- Eşleşmeyen madde kaydedilmiyor (v5 `:283`). Kullanıcıya bunun sessizce olduğu gösterilmiyor.
- Tarif katmanı kısıt ve dislike filtrelemiyor: `searchRecipes(query, slot?, tag?)` (`recipes.ts:882`) ve `recipesFromIds` (`recipes.ts:919`) bu parametreleri almıyor.

**D7. Kısıt verisinde hata ve eksik var [V][K].**
- (a) **Bulgur gluten bayrağı taşımıyor** (`foods.ts:173`, `id: 'bulgur'`). Bulgur buğday ürünü. Bu yüzden glutensiz kullanıcıya bulgurlu tarifler görünüyor: `izgara-tavuk-bulgur`, `sebzeli-tavuk-sis`, `tavuklu-patlicanli-bulgur`, `etli-sebze-guvec`. Üretici tarafında da `allowed()` (`foods.ts:480`) bulguru engellemiyor. Aynı kategorideki diğer tam tahıl ürünleri (kuskus, erişte, lavaş, makarna) bayrağı doğru taşıyor, yalnızca bulgur eksik.
- (b) **Alerjen bayrağı eksik**: soya (tofu, edamame, soya kıyma, tofu sote), kabuklu deniz ürünü (karides, midye, kalamar yalnızca `fish` bayrağıyla işaretli), susam (susam, tahin). v5 bu dört kategoriyi "karar bekliyor" olarak işaretliyor (`diyet-kurulum-v5.html:247-249`).
- (c) **Bal vegan filtresinden geçiyor** (`foods.ts:278`, bayrak yok). `allowed()` (`foods.ts:475`) vegan için yalnızca et, balık, yumurta, süt bayraklarına bakıyor.
- (d) "sweet" bayrağı havuç, mısır ve kuru hurmada da var. Veri tutarsızlığı; `sweetSnacks` etkisini sınırlı biçimde değiştiriyor.
- Ölçüm: 44 tarifin 18'i glutensiz kısıtla çelişiyor, 26'sı temiz görünüyor. Bulgur hatası nedeniyle bu 26'nın 4'ü gerçekte glüten içeriyor.

**D8. Tarif metni ve eşleme tutarsızlıkları [V][K].**
- `fit-menemen`: malzemede salatalık 75 g var, yapılış adımlarında yok (`recipes.ts:95-105`).
- `yulafli-omlet`: adımlarda "doğranmış biber", malzeme `biber` kimliği ise "Közlenmiş biber" (`foods.ts`). Kalori hesabı közlenmiş biber üzerinden yapılıyor.
- `idsFromItemNames` (`recipes.ts:903-911`) tam ad eşleşmesi yapıyor. "Tavuk göğsü" yazan kullanıcı "Tavuk göğsü (ızgara)" ile eşleşmez.

---

## 2. Kişi tipleri

Makro ve kalori değerleri yalnızca `beslenme.md`'den alındı. Tipe özgü makro uydurulmadı. Karşılığı olmayan yerler [DK] ile işaretli.

| Tip | Hedef ve kalori dayanağı [B] | Öğün yapısı | Uygun tarif kategorileri (bkz. §3) | Açık noktalar |
|---|---|---|---|---|
| T1 Kilo veren, yoğun çalışan | Kilo verme, varsayılan −0,5 kg/hafta (§3). Protein 2,0 g/kg (§4). Taban §3: max(BMR, 1200, TDEE×0,75) | 3 veya 4 öğün (§6), öğle ve akşam pratik | K1, K2, K3 (≤25 dk) | Varsayılan öğün sayısı [DK]. Kalori tabanı 1000 mi 1200 mi [DK] |
| T2 Kiloyu koruyan, orta aktif | Koruma, 0 kg/hafta (§3). Protein 1,6 g/kg (§4). Aktivite 1,375-1,55 (§2) | 4 öğün (§6) | K1, K4, K5 | Bütçe verisi yok (kullanıcı kararı) |
| T3 Kas kazanan, sporcu | Kas kazanma, +0,25 kg/hafta (§3). Protein 2,0 g/kg (§4). Aktivite 1,725 (§2) | 5 öğün (§6, onay bekliyor) | K3, K5 (protein ara öğün), K1 | Antrenman çevresi protein dağılımı için kaynak yok [DK]. Yüksek karbonhidrat/ek protein tipi [DK] |
| T4 Vejetaryen veya vegan | Kalori ve makro T2/T1 ile aynı. Kısıt sistemi çalışıyor (`allowed`) | 4 öğün | K4, K5 (vegan uyumlu) | Tarif kataloğunda vegan etiketi yok (`recipes.ts:21`). Kahvaltı protein+süt havuzu vegan için 5 öğe [V]. Protein yeterliliği [DK]. Bal vegan mı [DK] |
| T5 Laktoz veya gluten duyarlılığı | Bayraklar var (`allowed`). Tarif katmanında kontrol yok (D6) | 3 veya 4 öğün | K1 (glutensizse yulaflı omlet olmaz), K2, K5 | Bulgur hatası (D7a) düzelmeden glutensiz liste güvenilmez |
| T6 Yeni başlayan veya öğrenci | Kalori §3 ile aynı. Mutfak düzeyi kodda yok | 3 öğün [DK] | K1, K5 (≤15 dk, fırınsız) | Mutfak yetkinliği alanı ve bütçe alanı yok. Kullanıcı kararı |

---

## 3. Tarif önerileri

Tarifler `recipes.ts` kimliğiyle verildi. Malzeme ve yapılış `recipes.ts` kaydından alındı. Kalori ve makrolar `foods.ts` değerlerinden hesaplandı, bu nedenle hepsi [DK] altında. "Bayrak" satırı, `foods.ts` bayraklarına göre kısıt uyarısıdır.

**K1. Hızlı kahvaltı (≤15 dk)**
- **Lorlu yaban mersinli kase** (`lorlu-kase`, 5 dk). Lor 120 g, yaban mersini 80 g, badem 10 g, chia 10 g. Kaseye al, meyve ve kuruyemişi serp, tarçın ekle. Yaklaşık 270 kcal, P18 K22 Y13. Bayrak: laktoz, kuruyemiş.
- **Fit menemen** (`fit-menemen`, 15 dk). Yumurta 3, domates 75 g, salatalık 75 g, biber 100 g, zeytinyağı 10 g. Biberi yağda kavur, domatesi ekle, yumurtaları kır. Yaklaşık 360 kcal, P21 K13 Y26. Salatalık adımda yok (D8).
- **Yulaflı omlet** (`yulafli-omlet`, 12 dk). Yulaf 30 g, yumurta 2, beyaz peynir (light) 30 g, biber 60 g. Yulafı suyla ıslat, karıştır, kapaklı tavada 5-6 dk pişir. Yaklaşık 330 kcal, P22 K25 Y16. Bayrak: glüten (yulaf), laktoz, yumurta.

**K2. Pratik öğle (≤25 dk, taşınabilir)**
- **Ton balıklı salata** (`ton-balikli-salata`, 10 dk). Ton (suda) 120 g, salata 200 g, mısır 60 g, zeytinyağı 10 g, limon 10 ml. Yaklaşık 327 kcal, P36 K20 Y13. Bayrak: balık.
- **Somonlu avokado salatası** (`somonlu-avokado-salata`, 15 dk). Somon 150 g, avokado 60 g, roka 100 g, limon 10 ml. Yaklaşık 435 kcal, P34 K10 Y29. Yağdan gelen enerji yüksek (yaklaşık %60), yağ ölçüsü [DK]. Bayrak: balık.
- **Ev yapımı tavuk dürüm** (`ev-tavuk-durum`, 20 dk). Tavuk 150 g, lavaş 60 g, marul 50 g, yoğurt 50 g, domates 40 g, salatalık 40 g. Yaklaşık 458 kcal, P55 K38 Y8. Bayrak: glüten, laktoz.

**K3. Yüksek protein fırın ve ızgara ana yemek (25-40 dk)**
- **Fırında somon ve kinoa** (`firinda-somon-kinoa`, 30 dk). Somon 150 g, kinoa (pişmiş) 150 g, brokoli 150 g, limon 10 ml. Somonu limon ve baharatla ovala, 200 derecede 15-18 dk pişir, brokoli ve kinoayı buharda hazırla. Yaklaşık 547 kcal, P40 K43 Y23. Bayrak: balık.
- **Fırında karnabaharlı tavuk** (`karnabahar-tavuk-firin`, 40 dk). Tavuk 150 g, karnabahar 200 g, yoğurt 100 g. Tavuğu yoğurtlu sosla marine et, karnabaharla tepsiye diz, 200 derecede 30 dk pişir. Yaklaşık 359 kcal, P54 K15 Y9. Bayrak: laktoz. Düşük karbonhidrat.
- **Izgara tavuk ve bulgur pilavı** (`izgara-tavuk-bulgur`, 25 dk). Tavuk 150 g, bulgur 150 g, salata 150 g, zeytinyağı 10 g. Tavuğu kekik, limon ve sarımsakla marine et, ızgarada 5-6 dk her yüzünü pişir. Yaklaşık 546 kcal, P53 K43 Y16. **Glüten bayrağı eksik (D7a). Glutensiz kullanıcıya önerilmemeli.**

**K4. Bitkisel, vegan uyumlu ana yemek (20-45 dk)**
Kod kontrolüne göre vegan uyumlu görünen 9 tarif var: `nohutlu-kinoa-salata`, `kuru-fasulye-pilav`, `tofu-sote`, `humuslu-havuc`, `mercimek-corbasi-ogun`, `barbunya-pilaki`, `elma-fistik-ezmesi`, `fistik-ezmeli-tost`, `yulafli-havuclu-tatli`. Aşağıdaki üç örnek bunlardan seçildi. Bal ve soya bayrağı sorunu (D7b, D7c) nedeniyle tam vegan garanti değil [DK].
- **Nohutlu kinoa salatası** (`nohutlu-kinoa-salata`, 20 dk). Nohut 150 g, kinoa 100 g, salata 150 g, zeytinyağı 10 g, limon 10 ml. Nohut ve sebzeyi kinoayla karıştır, limon ve yağ ekle. Yaklaşık 486 kcal, P20 K67 Y16. Bayrak: yok.
- **Tofulu sebze sote** (`tofu-sote`, 25 dk). Tofu 150 g, brokoli 150 g, biber 100 g, esmer pirinç 120 g, zeytinyağı 10 g. Tofuyu küple, kızart, sebzeleri ekleyip sotele, pirinçle servis et. Yaklaşık 522 kcal, P30 K49 Y25. **Soya bayrağı yok (D7b). Soya alerjisi olanlara önerilmemeli.**
- **Kuru fasulye ve pilav** (`kuru-fasulye-pilav`, 45 dk). Kuru fasulye 200 g, pirinç pilavı 150 g, turşu 100 g. Yaklaşık 461 kcal, P22 K90 Y2. Bayrak: yok.

**K5. Protein ağırlıklı ara öğün (≤15 dk)**
- **Çilekli protein yoğurt** (`cilekli-protein-yogurt`, 3 dk). Protein yoğurt 170 g, çilek 100 g, badem 10 g. Karıştır ve ye. Yaklaşık 211 kcal, P18 K20 Y7. Bayrak: laktoz, kuruyemiş.
- **Elma ve fıstık ezmesi** (`elma-fistik-ezmesi`, 3 dk). Elma 1 adet, fıstık ezmesi 20 g. Elmayı dilimle, ezmeye batırarak ye. Yaklaşık 198 kcal, P5 K25 Y10. Protein düşük; ara öğün proteini için tek başına yeterli değil [DK]. Bayrak: kuruyemiş.
- **Lor topları** (`lor-toplari`, 15 dk). Lor 150 g, kuru hurma 2 adet, ceviz 20 g, chia 10 g. Hurma ve cevizi rondodan geçir, lorla yoğur, top yap, buzdolabında dinlendir. Yaklaşık 458 kcal, P22 K48 Y23. Bayrak: laktoz, kuruyemiş.

---

## 4. Üretim kuralları

Kod yazılmadan önerilen kurallar. Eşikler ve tolerans değerleri [DK].

- **U1. Öğün ve tarif slot uyumu.** `recipe.slots` (`breakfast`, `snack`, `main`) öğün slotuyla eşleşmeli. Örnek: `izgara-tavuk-bulgur` yalnızca `main`'e konur.
- **U2. Tekrar kuralları.** Aynı gün içinde aynı tarif ve aynı besin tekrar etmez (mevcut `usedToday` mantığı, `dietGen.ts:227`). Dünkü protein kaynağı bugün tekrar etmez (`yesterdayProteins`, `dietGen.ts:223, 280`). Tarif için de aynı kural. Haftada aynı tarif en fazla bir kez [DK].
- **U3. Hazırlık süresi tavanı.** Kahvaltı en fazla 15 dk (T1, T6). Öğle en fazla 25 dk (T1, T5). Akşam en fazla 45 dk (T2-T4). Süre kaynağı `recipe.minutes` olmalı. `foods.prep` yalnızca tarifsiz satırlar için yedek. `prep: 1` etiketi fırın ürünlerinde yanlış; bu ürünler `prep: 2` olmalı (veri düzeltmesi, D4).
- **U4. Kısıt ve dislike kapısı tarif katmanında da.** Tarifin her malzemesi `allowed()` ve `dislikes` ile sınanır. Biri başarısızsa tarif listelenmez. Kısıt sızıntısı beslenme §7 gereği hata sayılır. Bulgur bayrağı (D7a) bu kapıdan önce düzeltilmeli.
- **U5. Makro uyumu.** Tarif öğünü hedef öğün makrosuna yakınlıkla eşleşir. Tolerans yok, [DK]. Sapma raporlanır, sessiz kırpma yapılmaz (D5).
- **U6. Kullanıcı kendi tarifini eklerse.**
  - a) Malzeme adları `foods.ts` havuzuyla eşleşir. Bugün tam ad eşleşmesi var (`idsFromItemNames`). Önerilen: ad normalizasyonu ve en yakın ad önerisi, kullanıcı onaylar.
  - b) Eşleşmeyen malzeme "bilinmiyor" olarak işaretlenir. Bu satır için kalori ve makro hesaplanmaz, "değer yok" gösterilir. Düz metin girişinde kalori yazılmazsa 0 kabul ediliyor (`parseMenuText`, `dietGen.ts:600-606`). Kullanıcı tarifinde bu 0'lar yanıltıcı görünebilir.
  - c) Eşleşen malzeme oranıyla en yakın katalog tarifi önerilir (`recipesFromIds`, `recipes.ts:919`).
  - d) Kullanıcı tarifi de kısıt kapısından geçer (U4). Tanımsız malzemesi olan tarif kısıt kontrolünü geçemez; uyarı verilir.
- **U7. Uygun tarif yoksa.** Boş slot yerine "uygun tarif yok" ve nedeni (hangi kısıt veya süre) gösterilir.
- **U8. Veri denetimi.** Yeni veya değişen besin için `beslenme.md` §7 bayrak zorunluluğu ve §8 sınırları uygulanmalı. Kalori ve makro sınırları `nutrition-check` ile doğrulanmalı.

---

## 5. Riskler

- **R1. Yeme bozukluğu (en yüksek).** Dayanak: `beslenme.md` §9 bu durumları sormadığını açıkça kabul ediyor. v5 kalori adımı 0-3000 aralığında kaydırıcı kullanıyor, 1000 altında "Evet" ile geçiş var (`diyet-kurulum-v5.html:327, 421`). 1000-1199 arası uyarısız geçiyor, bu da §3 tabanı (1200) ile çelişiyor.
  Güvenlik akışı önerisi:
  - Plan kurulmadan önce kısa bir tarama. Araç ve eşikler klinik olarak onaylanmalı [DK]. Uygulama kendi eşiğini uydurmaz.
  - Tarama pozitifse menü ve kalori ekranı açılmaz. Hekim veya yardım yönlendirmesi gösterilir.
  - Kalori alt sınırı [DK]: 1200 altında plan üretilmez, ya da 1000 eşiğinin ne olacağı kararlaştırılır. "Evet" ile geçiş kaldırılır.
  - Hızlı kilo kaybı (−0,75 kg) seçeneği [DK] için ek uyarı.
- **R2. Alerji.** Yumurta, soya, kabuklu deniz ürünü ve susam kategorileri yok. Menüde gizli sızıntı riski var. v5 "güvence değildir" metni tek başına yeterli değil. Yapılacaklar: alerjen bayrakları (`foods.ts`) ve `Restriction` genişletmesi (`beslenme.md` §7 zorunlu işaret). Karar [DK] ve ürün.
- **R3. Tıbbi durumlar.** Diyabet, gebelik, emzirme, böbrek hastalığı ve yeme bozukluğu `beslenme.md` §9'da kapsam dışı. v5 yalnızca "hekim" metni koyuyor. Hangi durumda plan üretilmeyeceği kararı gerekli [DK]. Uygulama tıbbi tavsiye vermez; "tıbbi tavsiye değildir" metni kalmalı.
- **R4. Tercih metni bir yapay zekâ servisine gidiyor.** v5 bunu açıkça yazıyor (`:259-263`). Sağlayıcı adı ve saklama süresi "karar bekliyor". Onay mekanizması var, ama onaylanan "kırmızı et yok" kısıta bağlanmıyor (D6). Kullanıcı kırmızı etin menüde çıkabileceğini bilmeyebilir. Yüksek risk.
- **R5. Glüten sızıntısı (bulgur).** D7a. Kolay düzeltilir, ancak düzeltilene kadar glutensiz kullanıcı için kategori listesi güvenilmez. Tarif katmanında kısıt kapısı yok (D6). Yüksek.
- **R6. Besin verisi denetlenmedi.** `beslenme.md` onay tablosu besin veritabanını "denetlenmedi" olarak işaretli. Hesaplanan kalori ve makrolar bu nedenle yaklaşık.
- **R7. Sessiz kırpma.** D5. Kullanıcı hedefi tutturduğunu sanabilir.

---

## 6. Karar bekleyenler

**Diyetisyen [DK]**
1. Kalori alt sınırı: 1000 kcal (v5 uyarı eşiği) mi, 1200 kcal (`beslenme.md` §3 taban) mı. 1000-1199 arası davranış ne olsun. "Evet" ile geçiş kaldırılsın mı.
2. Öğün varsayılanı: 3 (v5) mi 4 (`dietGen.ts:130`) mi. 1-2 öğün için tablo mu, elle kurulum mu.
3. §6 öğün dağılım tabloları (zamanlama onayı). 5 öğün sporcu varsayılanı.
4. Tipe özgü makro: sporcu ek protein dağılımı, vejetaryen ve vegan protein yeterliliği, §5 kaydırmaları (düşük karbonhidrat ×0,55, Akdeniz ×1,15).
5. Hızlı kilo verme (−0,75 kg) seçeneği kullanılsın mı.
6. Tarama aracı, plan dışı bırakma eşiği ve tıbbi durum kapsamı (R1, R3).
7. Makro tolerans (U5) ve hazırlık süresi tavanları (U3).
8. Bal: vegan kabul mu (D7c).
9. Besin verisi denetimi (R6).

**Kullanıcı ve ürün sahibi**
1. Tarif zorluk tercihi: yeni başlayan, orta, ileri. Süre tavanıyla birlikte.
2. Bütçe filtresi eklensin mi (şu an veri yok).
3. Kişi tipi seçimi: T1-T6 tek seçim mi, çoklu mu (ör. kilo verme ve vejetaryen birlikte).
4. Tercih onayının yapısal kısıta bağlanması (R4). Kabul edilir mi.
5. Kullanıcının kendi tarifinde eksik değer için kayıt izni (U6b).

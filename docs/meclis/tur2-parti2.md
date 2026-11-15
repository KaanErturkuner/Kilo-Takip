# Tur 2 — Parti 2 (Derinlik ve doğruluk): Karşı savunma

Tarih: 2026-11-05. Taraf: Parti 2. Kapsam: yalnızca okuma. Uygulama kodu, `knowledge/` ve `package.json` değiştirilmedi. Yalnızca bu dosya yazıldı.

**Okunan:** `docs/meclis/tuzuk.md`, `tur1-parti1.md`, `tur1-parti2.md`, `tur1-parti3.md`; `src/onboarding.ts` (ACTIVITIES, activityFactor, restingEnergy, goalKcal, buildTargets), `src/exercises.ts` (stress etiketleri, cautionAllowed), `src/programGen.ts` (STYLE_PLANS), `src/notifications.ts` (öğün bildirimi), `src/screens/OnboardingScreen.tsx` (kcal girişi, alt sınır), `src/screens/DietSetupScreen.tsx` (KCAL_WARN_BELOW, persist), `src/screens/SportScreen.tsx` (markTodayDone), `src/screens/SportSetupScreen.tsx` (persist onayı), `src/components/StreakFlame.tsx`, `targets/widget/KiloWidget.swift` (satır 127), `knowledge/beslenme.md` (§1–3, onay tablosu), `knowledge/antrenman.md` (onay tablosu, §6, §7, §9), `docs/inovasyon/psikoloji-karar-2026-11-05.md` (satır 134).

**Kanıt sınırı:** Cihaz ve emülatör testi yapılmadı. Kullanım verisi yok. Mini'nin sunucu tarafı ve `src/mini.ts` 257–272 bu turda okunmadı; Parti 1'in o satırlara dayanan iddiası doğrulanmadı. `DietScreen.tsx` renk kodu ve `water.ts` 115 bu turda okunmadı. Tur 1'deki besin veritabanı sayımı (306 kayıt, 20 başarısız) ve satır sayıları bu turda yeniden yapılmadı.

---

## 1. Parti 1 (sadelik): doğruluk açısından değerlendirme

| Parti 1 iddiası | Doğrulama | Karar | Doğruluk etkisi |
|---|---|---|---|
| Diyet kaydında mevcut menü onaysız üzerine yazılıyor | Doğru. `DietSetupScreen.tsx` 304–317 `persist` içinde onay yok; 416 ve 920 doğrudan `persist` çağırıyor. Spor kaydında onay var (`SportSetupScreen.tsx` 320–325). | Kabul | Kayıtlı haftalık menü ve alışveriş listesi geri alınamadan değişir. Tek bir onay yeterli. |
| 1000 kcal altı "Emin misin?" penceresi engel değil | Diyet kurulumunda doğru (`KCAL_WARN_BELOW = 1000`, Evet ile geçilir). Onboarding'de ise 1000 altı hata ile engelleniyor (`OnboardingScreen.tsx` 326, 344). Asıl eksik eşik değil, 1200 tabanı (bkz. 3.1). | Kabul, eşik tartışması 1200 üzerinden yapılmalı | 1000–1199 girişleri iki ekranda da sessizce kabul ediliyor. |
| "Yaptım ✓" tek dokunuşla bugünün bütün planlarını işaretliyor | Doğru. `SportScreen.tsx` 211–213 `markTodayDone` onaysız her planı `toggleWorkoutDone` ile işaretliyor. | Kabul | Yapılmayan antrenman "yapıldı" olur; haftalık hedef ve seri şişer. |
| Program editöründe "Tahmini kalori" açıklamasız | Parti 2 bu alanın değerini biliyor: tur 1'de program kartında gösterilen 192 kcal, kodun kendi yorumundaki 300–500 aralığının altında (`calories.ts`). | Kabul: ana akıştan çıkarmak ya da formülü düzeltmek | Yanlış bir sayıyı görünür kılmayı azaltır. Formül düzelmeden kalması kabul edilemez. |
| Hedef ekranında rakam yerine "hedef onayı" | Koşullu kabul. Onay ancak formül, hız ve haftalık değişim (kg/hafta) görünürse anlamlı. Onboarding sonucunda haftalık değişim metni zaten var (`OnboardingScreen.tsx` 648). | Koşullu kabul | Kullanıcı 1940 kcal'in neye dayandığını görmeden onaylarsa doğruluk denetimi kalmaz. |
| Mini bağlı değilken "kaydedildi sandım" riski | Doğrulanmadı (`src/mini.ts` 257–272 bu turda okunmadı). | Yön kabul, kanıt bekleniyor | Yanlış kayıt izlenimi ciddi bir güven sorunu. |
| Sadelik ile derinlik çatışabilir | Kabul. Ama sadeleşme, yanlış sayıyı gizleyip düzeltmeden ertelemek anlamına gelmemeli. | Kabul, koşullu | Gizlenen sayı düzelmezse sorun kaybolmaz, görünmez olur. |

**Parti 1'in doğruluk kaybı riski:** Rakamı ilk ekrandan kaldırmak, şu an kanıtlı sapma taşıyan kalori ve makro değerlerini kullanıcının gözünden uzaklaştırır. Bu kabul edilebilir yalnızca iki koşulda: (a) ayrıntıda formül ve kaynak görünür, (b) 1200 tabanı ve aktivite katsayısı kararı verilmiş olur.

---

## 2. Parti 3 (merak ve bağlılık): veriye dayalı değerlendirme

| Parti 3 iddiası | Doğrulama | Karar |
|---|---|---|
| Seri kutucuğu ve alev kayıp dili kullanıyor | Kısmen doğru. `StreakFlame.tsx` seri yoksa soğuk ve hareketsiz çiziyor (23–25). Alev gün arttıkça kırmızıya ısınıyor (bileşen yorumu). Kırmızı ceza değil, ama kırılma etkisi görsel olarak var. | Kabul (birikim önerisi) |
| Kilo serisi reddedildi; spor serisi "karar ile tutarsız" | Kısmen. Psikoloji kararı (satır 134) yalnızca kilo kaydını seriyle bağlamayı reddediyor. Spor serisi bu kararda açıkça yok. "Tutarsızlık" iddiası kapsam kanıtı olmadan kesinleşmez. | Kapsam ürün sahibine sorulsun (Parti 3'ün kendi "karar bekleyen" notu doğru) |
| "Tek dokunuşla hepsi yapıldı" sahte ilerleme üretiyor | Doğru (`markTodayDone`). | Kabul (öncelik) |
| Öğün takip bildirimi yalnızca işaretlenmemişse gitsin | Kısmen. `notifications.ts` 205–215 yorumu açık: yerel günlük bildirim tetiklenme anında kaydı okuyamıyor. "Koşullu" gönderim ancak işaretlemede ilgili bildirimi iptal edip yeniden planlamakla mümkün; bu bir mimari iştir. Varsayılanı kapatmak (`followUp !== false` koşulu, satır 215 civarı) bugün yapılabilir. | Varsayılan kapalı kabul; "koşullu" yerine iptal ve yeniden planlama |
| "Girmedin" suçlayıcı, nötr davet olsun | Yön kabul; `water.ts` 115 bu turda okunmadı. | Kabul, metin doğrulaması bekleniyor |
| Kalori aşımı kırmızı (widget) | Doğru: `KiloWidget.swift` 127 `remaining < 0 ? Tok.bad : Tok.text`. Uygulama içi (DietScreen) renk bu turda doğrulanmadı. | Kabul; widget'ta renk değişikliği native sürüme bağlı |
| Hareketi azalt desteği yok, sonsuz döngüler var | Doğru. `isReduceMotionEnabled` aramasında `src` ve `App.tsx` içinde sonuç yok. Döngüler: `StreakFlame.tsx` 43, 60; `Mini.tsx` 667, 670, 731, 755, 974. Kendi belgesi de bunu söylüyor (`ana-hareket-v2.md` 73). | Kabul (öncelik: erişilebilirlik) |
| Su bardağı konfetisi kaldırılsın | Belge kabul (`ana-hareket-v2.md` 90). Kod bu turda doğrulanmadı. | Kabul |
| Rozet birikimi sağlıklı; 55 rozet yük olabilir | Birikim dili kodda doğru (`achievements.ts`). "Yük" iddiası kanıtsız; Parti 3 bunu kendisi kabul ediyor (5.8). | Kanıtsız olarak işaretlenir |
| Seri kırılınca bırakma artar | Kanıtsız. Kullanım verisi yok; genel psikoloji iddiası bu depodan ölçülemez. Psikoloji belgesi de bunu K9 riski olarak tanımlıyor, ölçüm olarak değil. | Kanıtsız işaretlendi; tasarım tercihi olarak kabul |

**Parti 3'te kanıtsız işaretlenenler:** (1) "Seri kırılınca kayıp hissi ve bırakma" etkisi, (2) "Rozet yükü" etkisi, (3) "Sallama merakı yeni nesil kullanıcıyı çeker" iddiası. Bunlar Parti 3'ün kendi ölçüm eksikliği notunda da var; öneriler kanıt olmadan kesin ölçüt gibi yazılmamalı. Bir analitik ya da yerel, gizlilik korumalı kullanım sayacı olmadan bu iddialar yalnızca tasarım görüşüdür.

**Ek olarak not:** Alevin kırmızıya ısınması, "hafif kırmızı" ceza dili değil ama Parti 3 bunu sıralamada işaretlemiş olmalıydı. Kırmızı kullanımı tüm uygulamada tutarlı bir kurala bağlanmalı: ceza ya da aşım rengi değil, nötr vurgu.

---

## 3. Kendi tur 1 iddialarımın yeniden doğrulanması

### 3.1 Kalori hedefi (80 kg, 180 cm, 30 yaş, erkek, orta aktivite)

Hesap:
- Mifflin-St Jeor: 10×80 + 6.25×180 − 5×30 + 5 = **1780** (BMR).
- Knowledge (§2 katsayı 1.55, §3 hedef −0.5 kg/hafta = −550 kcal/gün): 1780 × 1.55 = 2759; 2759 − 550 = 2209 → **2210**.
- Kod (`ACTIVITIES` orta = 1.40; `goalKcal`): 1780 × 1.40 = 2492; 2492 − 550 = 1942 → 10'a yuvarlama ile **1940**.

Sonuç: **1940 vs 2210 doğrulandı.** Fark −270 kcal (knowledge değerine göre −12%).

**Düzeltme 1 (tur 1'in yanlış ifadesi):** Tur 1'de "onaylı tablo" dedim. Doğrusu: `knowledge/beslenme.md` onay tablosunda BMR, TDEE ve kalori tabanı "diyetisyen teyidi bekliyor"; imza alanı boş. `antrenman.md` aktivite ve seviye tablolarında da "Onay bekliyor" yazıyor. Yani karşılaştırılan kaynak tek doğru kaynak olarak yazılmış ama onaysız. R1 şiddeti şöyle düzeltilir: "kanıtlı kaynak sapması; zarar yönü, hız etiketinin doğru olup olmamasına bağlı". Tablo doğruysa 1940, etiketin söylediğinden hızlı kayıp (≈ −0.75 kg/hafta) demek; tablo yanlışsa knowledge değeri kendisi sorunludur. Karar diyetisyenindir.

**Düzeltme 2 (tur 1'de eksik, yeni bulgu): 1200 kcal tabanı kod yolunda bypass ediliyor.**
- `goalKcal` (`onboarding.ts` 278–283) `max(BMR, 1200, TDEE × 0.75)` tabanını uyguluyor. Bu knowledge §3 ile uyumlu.
- Ama `buildTargets` (351) `kcalOverride` gelirse tabanı hiç çalıştırmıyor.
- Onboarding'de kullanıcı kcal alanını elle değiştirebiliyor (`OnboardingScreen.tsx` 193, 198). 1000–1199 kabul ediliyor; yalnızca 1000 altı engelleniyor (326, 344).
- Diyet kurulumunda da 1000 altı dışında her değer uygulanabiliyor (`DietSetupScreen.tsx` 58, 345–353).
- knowledge §3: "1200 kcal'in altına inilmez... gerekçesi korunmalı". Bu kural manuel girişte ihlal ediliyor.
- Sağlık sınırı olduğu için işaretlenir (tuzuk: sağlık iddiası yapılmaz). Eşik kararı diyetisyenindir; ancak mevcut kod knowledge'ın kendi kuralını bile uygulamıyor.

**Doğrulandı:** Katch-McArdle yalnızca yağ oranı girilince devreye girer ve iki tahminin küçüğünü alır (`onboarding.ts` 220–233). knowledge §1 yalnızca Mifflin'i tanımlar. Tur 1 bu konuda doğruydu.

### 3.2 Sakatlık sızıntısı

Doğrulandı. `cautionAllowed` (`exercises.ts` 532–535) yalnızca `ex.stress` tanımlıysa filtreler; tanımsız hareketler her zaman geçer.
- Diz (knee): Goblet Squat (213), Kettlebell Goblet Squat (214), Step Up (216), Vücut Ağırlığı Squat (218) — `stress` yok. knowledge §7 "Squat, lunge" diyor; bunlar pattern olarak squat/lunge.
- Bel (lowBack): Tek Bacak RDL (323) — `stress` yok. knowledge §7 "RDL" diyor.
- Omuz (shoulder): Dar Tutuş Bench Press (198), Sehpada Dips (200) — `stress` yok. Oysa düz Bench Press (130) ve Eğimli Bench Press (131) etiketli. Aynı hareket ailesinde tutarsızlık var.
- Dirsek (elbow): Tepeden Cable Triceps (307) — `stress` yok.

**Ek bulgu:** Filtre hareket adına bağlı etiketle çalışıyor; desen (squat, lunge, hinge, push) ile çalışsaydı yeni hareketlerde de kendiliğinden korunurdu. Öneri olarak yazılıyor, uygulanmadı. knowledge §7 "Onay bekliyor — en kritik bölüm"; bu nedenle etiket eklemesi antrenör onayından sonra yapılmalı, ama Goblet Squat ve Tek Bacak RDL'nin dışarıda kalması knowledge'ın kendi listesine göre bir karar gerektirmiyor.

### 3.3 Haftalık kas grubu sıfır set

Doğrulandı. `STYLE_PLANS.full` (`programGen.ts` 383–398): göğüs 2, sırt 2, üst bacak 2, omuz 1, biceps 1, triceps 1. Baldır, core, kalça, trapez, ön kol yok. knowledge §9 "hiçbir kas grubu haftada 0 set almamalı (kardiyo hariç)" kuralını bu plan ihlal ediyor.

knowledge §6 (haftalık hacim sınırı) "TANIMLI DEĞİL". Bu yüzden "çok set" ya da "az set" değil, yalnızca §9'un sıfır set kuralı ölçülebilir. Tur 1'de kalça için 3 günde sıfır dediğim ölçüm, bu turda yeniden hesaplanmadı; `legUpper` grubunun kalçayı kapsayıp kapsamadığı ayrıca doğrulanmalı.

### 3.4 Tur 1'in diğer düzeltmeleri
- "Onaylı" kelimesi, tur 1'in 2.1 ve R1 maddelerinde yanlış kullanıldı (bkz. 3.1). Düzeltildi.
- 2.4 (besin verisi, 20 başarısız kayıt), 2.7 (antrenman kalorisi 192 kcal), 2.8 (satır sayıları): bu turda yeniden doğrulanmadı. Tur 1'deki sayılar kanıt olarak ayakta kalır, ama tekrar sayım yapılmadan yeni kesin iddia yazılmaz.
- Tur 1'de eksik kalan iki bulgu eklendi: 1200 tabanının bypass'ı (3.1) ve onboarding ile diyet kurulumu arasındaki 1000 eşiği tutarsızlığı.

---

## 4. Ortak öneri listesi (üç taraf için en fazla 5 madde, öncelik sırası)

1. **Kalori hedefi ve 1200 tabanı (kullanıcıya zarar, sağlık sınırı).** Aktivite katsayıları ve varsayılan (1.30 ya da 1.375) diyetisyen tarafından karara bağlansın. Karar gelene kadar manuel girişte 1000–1199 kcal için açık, nötr bir uyarı: "önerilen alt sınır 1200 kcal; bu değer altında kalmak diyetisyene danışmayı gerektirir". Kabul: Parti 1 (açıklama), Parti 3 (nötr dil, kırmızı yok). Sahip: diyetisyen.
2. **Sakatlık etiketleri (yaralanma riski).** Goblet Squat, Kettlebell Goblet Squat, Step Up, Vücut Ağırlığı Squat (diz); Tek Bacak RDL (bel); Dar Tutuş Bench Press, Sehpada Dips, Eğimli ve Dumbbell press ailesi (omuz); Tepeden Cable Triceps (dirsek) için `stress` etiketleri ve bir test. Bench ailesinin kapsamı antrenör kararı. Kabul: hepsi. Sahip: antrenör onayı + kod.
3. **Geri alınamaz ya da sahte kayıt eylemleri (veri doğruluğu).** Diyet kaydında mevcut menüye onay; "Yaptım ✓" toplu işaretlemesi için satır satır ya da tek onay ve "atlandı" durumu; Mini'nin `food.add`/`meal.set` yazımlarında önizleme ve besin değeri kaynağı (veri tabanı mı, tahmin mi). Kabul: Parti 1 (üzerine yazma), Parti 3 (sahte ilerleme). Parti 2 de bunu veri ilk öncelik olarak kabul ediyor.
4. **Sıfır set grupları (gelişim ve denge).** Tüm vücut stiline baldır, core ve kalça eklensin; `knowledge/antrenman.md` §9 "sıfır set yok" kuralı bir test olarak yazılsın (`training-check` bunu zaten kontrol eder). Haftalık min/maks sayıları antrenör tarafından doldurulmadan kod tarafında üst sınır konmasın. Kabul: Parti 1 ve 3 de uygun görüyor (sadelik ve derinlik çakışmaz).
5. **Öğün takip bildirimi ve dil (bağlılık ve güven).** Öğün takip bildirimi varsayılan kapalı; "{h} saattir su girmedin" yerine davet dili; işaretlemede ilgili bildirimi iptal edecek mekanizma ayrı bir iş olarak planlansın. Widget'taki kalori aşımı rengi sonraki native sürümde nötrleştirilsin. Kabul: Parti 3 (bildirim) ve Parti 1 (sadelik, daha az bildirim).

**Sıralama notu:** 1–3 kullanıcıya doğrudan zarar ya da yanlış kayıt riski taşıdığı için önce. 4 ve 5 doğruluk ve bağlılık için önemli, ancak daha düşük risk.

---

## 5. Puanlama (Parti 2, kendi tarafım, 1–5)

| Başlık | Tur 1 | Tur 2 | Gerekçe |
|---|---|---|---|
| 1. Ne kadar kullanışlı | 4 | **3** | Menü ortalaması hedefi tutmuyor (+7% / +13% kalori, yağ +23–33%), kalori hedefi knowledge'dan düşük. Kullanışlılık doğruluğa bağlı; doğruluk düşükse değer de düşük. |
| 2. Ne kadar kullanıcı dostu | 3 | 3 | Derin ekranlar yoğun; Mini'nin belirsizlik sorma akışı iyi. Değişmedi. |
| 3. Bağlılık (sağlıklı mı) | 3 | 3 | Veri ve analiz değer kaynağı; yanlış sayılar bağlılığı bitirir. Değişmedi. |
| 4. Yapması gereken iş ve doğruluk | 2 | 2 | 1200 tabanı bypass'ı yeni bulgu (kötüleşme). "Onaylı" düzeltmesi (zarar şiddetini azaltır). Net değişmedi. |
| 5. Mini: verimlilik ve güvenilirlik | 2 | 2 | Kullanım ölçülmüyor, kota yok, besin değerleri onaysız; Parti 1 ve 3 bu noktada bana katılıyor. Değişmedi. |
| 6. Geçiş ve merak | 3 | 3 | Parti 3'ün alanı; yorumum sınırlı. Değişmedi. |
| 7. Diğer (güven, bakım, güvenlik) | 2 | 2 | Onboarding ile diyet kurulumu arasında 1000 eşiği tutarsızlığı, knowledge belgelerinin onay bekleyen durumu, ölü `generateProgram` kodu. Değişmedi. |

**Toplam: 18 / 35** (tur 1: 19 / 35). Değişiklik yalnızca başlık 1 için; gerekçesi tabloda.

---

## 6. Karşı savunma noktaları (özet)

1. Parti 1'in "rakamı gizle" önerisi kabul edilebilir, ama yalnızca kaynak, formül ve 1200 tabanı kararı görünürse. Gizlemek sapmayı düzeltmez.
2. Parti 3'ün "koşullu bildirim" ve "karar ile kod tutarsız" iddialarını kesinleştirmiyorum: yerel bildirim tetiklenme anında kaydı okuyamıyor (kod yorumu) ve psikoloji kararı yalnızca kilo serisini kapsıyor. Bunlar mimari ve kapsam sorusu olarak sorulmalı.

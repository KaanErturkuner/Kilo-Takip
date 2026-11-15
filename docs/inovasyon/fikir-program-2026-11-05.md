# Program oluşturma akışı: spor ve diyet fikirleri

Tarih: 2026-11-05. Yazan: inovasyon-fikir-uretici. Uygulama kodu değiştirilmedi; yalnızca bu dosya yazıldı.

**Kanıt sınırı.** Bu rapor kod okumasına dayanır (`SportSetupScreen.tsx`, `DietSetupScreen.tsx`, `OnboardingScreen.tsx`, `programGen.ts`, `dietGen.ts`, `onboarding.ts`, `foods.ts`, `knowledge/beslenme.md`, `knowledge/antrenman.md`), ayrıca tasarım dosyaları (`spor-C-v2.html`, `diyet-yeni-C-v2.html` (yalnızca ilk 60 satırı ve README özeti), `animasyon/spor-hareket-v2.md`, `diyet-hareket-v2.md`) ve `rakipler-2026-11-04.md`, `fikir-karar-2026-11-05.md`, `psikoloji-karar-2026-11-05.md` raporları.
- Hiçbir kod çalıştırılmadı; cihaz ya da emülatör testi yapılmadı. Klavye ve kaydırma davranışı web önizlemesinde doğrulanamaz (CLAUDE.md).
- Kullanıcı verisi, A/B testi ve görev testi yok. Hiçbir "işe yarar" iddiası ölçülmüş değildir.
- Rakip kanıtı store sayfalarındaki 2–5 yorumdan geliyor; örüntü değil, örnek. Rakip raporunda antrenman programı üretimi görülmedi; diyet menü planlayıcısı (Yazio, MyFitnessPal, Lifesum) yaygın.
- `animasyon/*-v2.md` belgeleri programı kuran akışı değil, set ve öğün kayıt ekranlarını kapsar. Bu rapor onları yalnızca hareket kurallarının kurulum ekranlarına taşınabilirliği için kullanır.
- Sağlık ve beslenme değerleri (kalori tabanı, makro oranları, seviye tanımları, dinlenme süresi) tıbbi ya da antrenör doğrulaması almamıştır. Bu raporda "uzman onayı gerekir" işaretli maddeler karar değildir.

## 1. Özet tablosu

Acil bulgular, fikirlerden ayrı tutuldu (bölüm 2). Fikirler etki sırasına göre.

| # | Ad | Kategori | Maliyet | Native build? | Tahmini etki | Kanıt düzeyi |
|---|---|---|---|---|---|---|
| F1 | Hızlı başla: tek dokunuşla program ve menü | edinme | küçük | hayır (OTA) | Yüksek: ilk program süresi düşer | düşük: varsayılanlar kodda var, akış ölçülmedi |
| F2 | Diyet sırası: hedef onayı, öğün, kısıt, önizleme | tutma | küçük-orta | hayır (OTA) | Orta-yüksek | düşük-orta: psikoloji 3.1 ve E14 uzman görüşü |
| F3 | Kısıt sorusu: "yemeyeceğin var mı" + alerji / sevmediğim ayrımı | güven | orta | hayır (OTA); alerjen verisi ayrıca | Yüksek (güvenlik) | düşük: kod okuması; alerjen verisi denetlenmedi |
| F4 | Spor kurulumu: 4 adım ve tek karar | tutma | orta | hayır (OTA) | Orta | düşük: kod ve tasarım okuması |
| F5 | Seviye sorusunu tek ve açık sor (yeni / orta / ileri) | güven | küçük | hayır (OTA) | Orta | düşük; seviye tanımları onaysız |
| F6 | Sakatlık bilgisini tek yerde tut, spor kurulumunda yalnızca özet | güven | küçük | hayır (OTA) | Düşük-orta | yüksek: kod okundu (kayıtlı bilgiyle açılıyor) |
| F7 | Yatay geçiş (swipe) için çekirdek ScrollView paging | edinme | orta | hayır (OTA); cihaz testi şart | Düşük-orta | düşük: önerilen kalıp kodda yok |
| F8 | Spor C v2 sadeleştirme: tek ana bilgi, dinlenme şeridi açılır | tutma | orta | hayır (OTA) | Orta | düşük: tasarım önerisi, dinlenme sayacı kodda yok |

Önerilen sıra: acil bulgu A1 ve A2 (bölüm 2), sonra F1, F6, F2 (birlikte), F3 (alerjen veri işi ile), F5, F4, F7, F8. Gelir kategorisine madde yok: fiyat sınırı insan kararıdır (bölüm 8).

## 2. Acil bulgular (kod okumasından)

**A1. Kalori tabanı elle girişte atlanıyor.** `onboarding.ts` 351. satır: `kcal = input.kcalOverride ?? goalKcal(...)`. Kullanıcı kalori alanına elle bir değer yazınca `goalKcal` çalışmıyor; `goalKcal` içindeki taban (`max(BMR, 1200, TDEE×0.75)`, `knowledge/beslenme.md` §3) bu yolda uygulanmıyor. `OnboardingScreen.tsx` (`finalKcal = parseNum(kcalText) ?? ...`) ve `DietSetupScreen.tsx` (kalori düzenleme `MacroSheet`) için 1200 ya da taban aramasında ek bir kontrol bulunmadı. Taban yalnızca `miniAnalyze.ts` içinde (Mini önerileri) var.
- Neden acil: beslenme kuralı "bu tabanın gerekçesi korunmalı" diyor; bu yol onu sessizce aşıyor.
- Öneri: taban kontrolünü `buildTargets` içinde kcalOverride dalına da uygulamak ya da girişte uyarı göstermek. Engelleyici mi uyarı mı olacağı diyetisyen kararı (bölüm 8).
- Maliyet: küçük, `.ts` değişikliği (OTA). Risk: mevcut kullanıcılar için hedef değişebilir; önce bilgi verilmeli.

**A2. Spor stil-gün uyumsuzlukları.**
- `programGen.ts` `stylesFor(5)`: hiçbir stil 5 güne uymadığı için `fit.length ? fit : PROGRAM_STYLES` dalı tüm stilleri döndürür. Sonuç: 5 gün seçilince "Tüm vücut" (`defaultStyle(5)` = `full`) gelebilir. `knowledge/antrenman.md` §3 tüm vücudu 2, 3, 4 güne sınırlıyor. (Kod okuması; çalıştırılmadı.)
- `bodyPart` stili yalnızca 4 gün (`PROGRAM_STYLES`), ama `SPLITS` içinde `bro` 5 ve 6 gün ve `antrenman.md` §3 de `bro` için 5, 6 diyor. Sport kurulumu `bodyPart`'ı `bro`'ya eşliyor. İki kaynak çelişiyor; hangisinin doğru olduğu antrenör kararı.
- Maliyet: küçük (`stylesFor` fallback'i ve gün eşlemesi), OTA. Ama `bro` gün sayısı insan kararı.

## 3. Mevcut akış ve önerilen akış

### 3.1 Mevcut (kod)

**Spor (`SportSetupScreen.tsx`):** Mod seçimi (Üret / Kendim kur / Yapıştır) → Üret modunda tek kaydırmalı ekran içinde: gün (2–6), seviye (3), yer (3 çizim), bölünme (stile göre 1–3) → sakatlık kartı (kayıtlı bilgiyle açılır) → "Oluştur" → önizleme ızgarası (slot × versiyon) + hareket listesi → "Seçilenleri kaydet". Yani tek ekranda 4 soru, 1 güvenlik kartı ve 1 önizleme. Varsayılanlar: 4 gün, salon, seviye **Başlangıç** (sabit), bölünme `defaultStyle(4)` = tüm vücut.

**Diyet (`DietSetupScreen.tsx`):** Tek kaydırmalı ekran içinde: hedef kartı (kcal, 3 makro alanı, protein/kg, makro uyarısı) → su hedefi → mod seçimi → öğün sayısı (3–6) → tarz (4 seçenek) → kısıtlar (7 çip) → sevmediklerin (modal, arama) → hızlı yemek ve tatlı ara öğün anahtarları → "Menü oluştur" → önizleme (günlük ortalama, gün çipleri, düzenleyici). Varsayılanlar: 4 öğün, dengeli, kısıt yok, switch'ler kapalı.

**Onboarding (`OnboardingScreen.tsx`):** 7 adım (`locale`, `profile`, `activity`, `goal`, `goalDetail`, `result`, `theme`). Sakatlık sorusu `profile` adımında. Kalori ve makro hesabı `result` adımında; hedef adımında (`goalDetail`) ayrıca ayarlanabiliyor.

**Sorunlar (kod):**
- Spor ve diyet ekranları tek kaydırmalı uzun form. Her ekranda 6–8 karar aynı anda görünür.
- Diyet kalori ve makroları üç yerde ayarlanabiliyor (onboarding `goalDetail`, onboarding `result`, diyet kurulumu). Kullanıcı üç ayrı kez "hedef" görüyor.
- Sakatlık sorusu onboarding'de ve spor kurulumunda ayrı ayrı var (ikincisi kayıtlı bilgiyle açılıyor, ama kart olarak yine ekranda).
- Diyet kısıtlarında alerji ile sevmediğim ayrılmıyor. `dislikes` menüden tamamen çıkarılıyor (`DietOptions`), `restrictions` ise yalnızca 7 kategori (vejetaryen, vegan, kırmızı et yok, balık yok, laktozsuz, glutensiz, kuruyemişsiz). Yumurta, soya, kabuklu deniz ürünü gibi alerjen kategorisi yok.
- Kalori ve makro, spor kurulumunda "varsayılan" olarak görünmez; spor tarafında bu sorun yok.

### 3.2 Önerilen ana akış

**Spor: 4 karar, her adımda tek soru, son adım önizleme.**

| Adım | Soru | Varsayılan (önseçili) | Not |
|---|---|---|---|
| 1 | Haftada kaç gün? | 4 | 2–6 çip; yanında "önerilen" etiketi |
| 2 | Nerede çalışacaksın? | Salon | Mevcut çizimli üç seçenek |
| 3 | Ne kadar düzenli antrenman yaptın? | Yeni başlayan | `antrenman.md` §1 tanımları (onay bekliyor); F5 |
| 4 | Bölünme | Gün sayısına göre önerilen stil | Yalnızca gün sayısına uyanlar; uymayan gösterilmez (A2) |
| 5 | Önizleme ve kaydet | — | Mevcut ızgara ve hareket listesi korunur |

Sakatlık sorusu bu akışta yok; `profile` adımındaki kayıtlı bilgi kullanılır ve kartta özet olarak görünür, değiştirmek için tek dokunuş (F6).

**Diyet: 3 karar ve önizleme.**

| Adım | Soru | Varsayılan | Not |
|---|---|---|---|
| 1 | Hedef: kalori ve makro | Onboarding'den gelen değer | Salt okunur özet; "değiştir" ikincil (F2) |
| 2 | Günde kaç öğün? | 4 | 3–6; 1–2 öğün ayrı yol (mevcut FASTING_HINTS) |
| 3 | Yemeyeceğin bir şey var mı? | "Hayır" açık olarak seçili | F3 metni |
| 4 | Önizleme ve kaydet | — | Mevcut ortalama, gün çipleri, düzenleyici |

Tarz, sevmediklerin, hızlı yemek, tatlı ara öğün ve makro düzenleme "ayrıntılı kur" yoluna gider.

### 3.3 "Hızlı başla" ve "ayrıntılı kur" yolları

**Hızlı başla (tek dokunuş).** Ekranın üstünde bir özet kartı: "Spor: 4 gün · salon · yeni başlayan · tüm vücut" ve "Diyet: 4 öğün · dengeli · kısıt yok · 2000 kcal (hedefin)". Altında tek düğme: "Programı ve menüyü oluştur". Her satırın yanında "değiştir" bağlantısı. Önizleme aynı ekranda açılır, kaydetme bir kez daha onay ister.
- Kod karşılığı: spor ve diyetin varsayılanları zaten kodda (`days=4`, `place=gym`, `level=beginner`, `defaultStyle(4)`; `mealCount=4`, `style=balanced`, `restrictions=[]`). Yeni iş, bunları tek özet kartında göstermek.
- Güvenli varsayılan: seviye "yeni başlayan". Bilen ya da uzman kullanıcı için seviye değiştirme tek dokunuş; yanlış seviye ileri hareket vermez (`antrenman.md` §1: yeni başlayana ileri hareket verilmez).
- Diyet için "kısıt yok" varsayılanı ancak açıkça görünürse kabul edilebilir (F3): hızlı başla yolunda da kısıt satırı özet kartında kalır.

**Ayrıntılı kur (ayrı yol).** Spor: mevcut "Kendim kur" ve "Yapıştır" modları, ayrıca seviyeyi ve bölünmeyi ayrı adımlarda seçebilen yol. Diyet: tarz, sevmediklerin, hızlı yemek, tatlı ara öğün, makro düzenleme, 1–2 öğün elle kurulum. Bu yol mevcut kodu büyük ölçüde korur; değişiklik, hangi adımların hangi yolda göründüğüdür.

## 4. Kaydırma ile geçişler (swipe)

**Hangi adımlarda.** Yalnızca ayrıntılı kur yolunun adım adım ekranlarında (spor 1→4, diyet 1→3) ve önizleme dahil. Hızlı başla tek ekran, kaydırma yok. Onboarding'in 7 adımı için yalnızca düşünülebilir; kapsam dışı tutulmasını öneriyorum (sayısal girişler ve dil değişimi `resume` mekanizmasıyla yeniden kuruluyor).

**Yön ve geri dönüş.**
- Sola kaydır = ileri. Yalnızca geçerli bir cevap seçildiyse ilerler; aksi halde titreme yok, kısa metin uyarısı.
- Sağa kaydır = geri. Geri her zaman bir "Geri" düğmesiyle de yapılır.
- Önizleme adımında sola kaydırma "Kaydet" değildir; kaydetme yalnızca düğmeyle.
- İptal: üstteki "Kapat" düğmesi. Taslak doluysa onay sorusu ("Taslak silinsin mi?"). Kaydırarak iptal yok.

**Çakışmalar (kodda bilinen).**
- Kenar kaydırma: iOS'un sol kenardan geri jesti ve Android'in kenar geri hareketi, sağa kaydırmayla çakışır. Sağa kaydırma ekran kenarından 20 px içinde başlamamalı ya da hiç kullanılmamalı. Öneri: yalnızca düğme.
- Klavye: sakatlık metni, sevmediklerin arama kutusu ve spor kurulumunda "yapıştır" alanı yazarken yatay kaydırma kapalı olmalı.
- Erişilebilirlik: VoiceOver ve TalkBack kaydırmayı kendi jestleri için kullanır; birincil yol her zaman "Devam" / "Geri" düğmesi.

**Mevcut kod.** `src` içinde `pagingEnabled` ve yatay `ScrollView` yok (arama sonucu). Yatay kaydırma ile tarih değiştirme yok; `DietScreen` gün seçimi ‹ › düğmeleriyle. Tek `PanResponder` kullanımı `Mini.tsx` içinde. Yani bu bir yeni etkileşim kalıbı.

**Native paket gerekir mi?**
- `react-native-pager-view` gibi bir paket: yeni native paket. `CLAUDE.md` OTA kısıtı gereği yeni native build gerektirir. Önerilmez.
- `react-native-gesture-handler` ve `reanimated`: yeni paket (`package.json`'da yok). Önerilmez.
- Önerilen: React Native çekirdeğindeki `ScrollView` (`horizontal`, `pagingEnabled`, `scrollEnabled` ileri adımda kapalı olabilir) ve `Animated` ile `translateX`. Yeni paket yok, OTA ile gider. Alternatif ikinci yol: `PanResponder` (`Mini.tsx`'te kanıtlı kalıp), daha az doğal ama aynı kapsamda.
- Doğrulanacak: `KeyboardScroll` (dikey) içinde yatay paging'in Android'de çalışması; web önizlemesinde paging davranışı farklı olabilir; cihazda test şart.

**Hareketi azalt.** Sistem ayarı açıksa geçiş anlık olur (`animasyon` spec'lerindeki ortak kural). Kod karşılığı yok (`AccessibilityInfo.isReduceMotionEnabled` kullanılmıyor); bu da ayrı bir iş.

**Süre.** Geçiş 250–300 ms, `ease-out` (spec ile uyumlu).

## 5. Spor C v2 sadeleştirme

**Sorun.** `spor-C-v2.html` tek çerçevede üç bilgi bloğu taşıyor: blok yolu (hafta ve seans durumu), odak kartı (set, kg, tekrar, "Seti tamamla") ve dinlenme kartı (1:12, ayar, titreşim seçimi). Üstelik yalnızca odak kartı antrenman anında gerekli; blok yolu ve dinlenme ayarı ikinci sıradır. Ayrıca toplu giriş ekranı (`s2`) ayrı bir ekran olarak duruyor.

**Öneri (F8).**
- Odak ekranında tek ana bilgi: "Şimdi: set 2/3, kg × tekrar, Seti tamamla". Başka kart yok.
- Dinlenme sayacı, set tamamlanınca açılan bir şerit olarak gelir: kalan süre ve tek satırda ayar (−10 / +10). Titreşim seçeneği ve "sessiz" seçimi ayarlara taşınır.
- Blok yolu ayrı bir "Program" sekmesi ya da ayrıntı sayfası olur.
- Toplu giriş ayrı kalır (antrenman sonrası).
- Ayrıntıya açılır bilgiler: "Sonraki set", "dinlenme ayarı", "bu hafta / blok".

**Neden biz.** Rakip raporunda kilit ekranı ve widget var (Scale Up, Diyet 7/24), ama antrenman odağı yok. Bu, rakiplerle doğrudan karşılaştırma değil; yalnızca rakiplerde olmayan bir alanın sadeleştirilmesi.

**Maliyet.** Orta. JS bileşenleri, OTA. Dinlenme sayacı kodda yok: yeni iş. Kilit ekranı bildirimi (1a) ayrı, `expo-notifications` ile OTA olabilir; cihazda doğrulanmalı (`fikir-karar` 1a).

**Risk.**
- Set kaydı regresyonu: `GymModeScreen` ile çakışma riski (taslak).
- Dinlenme varsayılanı 90 sn yalnızca spor alanı uzmanı onayı bekliyor (`spor-hareket-v2.md` §3). Onay gelmeden sabit değer yazılmamalı.
- Etki bilinmiyor; psikoloji raporundaki 6 kişilik görev testi gerekir.

**Ölçüt.** Görev testinde (6 kişi) "bir set kaydet ve dinlenmeyi başlat" süresi; antrenman sırasında uygulamaya bakma sayısı (gözlem); dinlenme şeridi açılma oranı (uygulama içi olay).

## 6. Diyet programı

**Sıra.** Kalori hedefi (onay) → öğün sayısı → kısıtlar (önce yasak, sonra sevmediklerin) → önizleme. Tarz ve makro ayrıntıda.

**Kalori ve makro.** Makro oranları ve tarz çarpanları `beslenme.md` §4–§5'te "diyetisyen teyidi bekliyor". Bu yüzden makro düzenleme ana akışta olmamalı; hedef yalnızca özet olarak görünmeli. Makro toplamı ±%15 dışındaysa uyarı zaten var (`macroWarning`), ama kullanıcı yine de yanlış hedef kurabilir.

**Kalan kalori ve aşım dili.** `psikoloji-karar` 3.1: "kalan kalori" büyük kalsın, eksi işaret ve kırmızı olmasın, aşımda nötr metin ("hedefin X kcal üzerinde"), 0'da durur. Bu kurulum ekranına da uygulanır: hedef kartında sayı büyük ama nötr, düzenleme ikincil. Sayının gizlenmesi (D5) insan kararı ve klinik danışman görüşü ister.

**Öğün sayısı.** 3–6 üretici tarafından destekleniyor; 1–2 öğün elle kurulumda. Mevcut ipuçları (FASTING_HINTS) korunur. Öğün sayısı kısıtlardan önce sorulur, çünkü menü yapısını belirler.

**Kısıtlar: nasıl sorulur (F3).**
1. Tek soru: "Yemeyeceğin ya da yememen gereken bir şey var mı?" Yanıt: "Hayır" (açık seçenek, önseçili değil ama görünür) ya da "Evet".
2. "Evet" seçilince iki ayrı grup, ayrı başlıklarla:
   - "Alerjim ya da sağlık nedeniyle yemem gerekenler": sabit yasak, menüye hiç girmez. Bugün: vejetaryen, vegan, kırmızı et yok, balık yok, laktozsuz, glutensiz, kuruyemişsiz. Alerjen kategorileri eksik (yumurta, soya, kabuklu deniz ürünü gibi); eklenmesi için `foods.ts` içinde işaretleme gerekir (`beslenme.md` §7: yeni besin eklenirken kısıt işaretlenmeli). Veri işi ve uzman kararı.
   - "Sevmediğim yiyecekler": yumuşak tercih, atlanabilir, arama ile seçilir. Kodda bu da menüden çıkarılıyor (`DietOptions.dislikes`); kullanıcıya bu sert çıkarma açıkça söylenmeli ("bu besinler menüye girmez").
3. Vegan ve vejetaryen: "beslenme tercihi" olarak ayrı başlıkta; alerji gibi etiketlenmez.
4. Metin notu: "Sağlık durumun varsa menüyü bir hekim ya da diyetisyenle birlikte kontrol et." Bu bir sağlık yönlendirmesi: metin uzman onayı ister. Uygulama tıbbi durum sormuyor (`beslenme.md` §9), bu not bunu telafi etmez, yalnızca yönlendirir.
5. Kısıt seçilince kaç besinin kaldığı gösterilebilir (kod: `visibleFoods` ve `allowed`). Bu sayı, menünün çeşitliliğini gösterir; kısıt sızıntısı yoksa güvenli bir bilgidir.

**Neden biz.** Rakip raporunda Türk mutfağı ve Türkçe içerik eksikliği tekrar eden şikâyet (Yazio, Diyet 7/24). Bizim veri havuzumuz Türkçe; "alerji" ve "sevmediğim" ayrımı ve Türkçe ayrıntılı kısıt metni buradaki boşluğu doldurabilir. Bu bir iddia; kanıt yok, kullanıcı testi gerekir.

**Maliyet.** Orta: metin, sıra değişikliği ve alerjen veri işi. Kod OTA ile gider; alerjen veri değişikliği de `.ts` içinde olduğu için OTA; ama veri doğrulaması (`beslenme.md` §8: "foods.ts denetlenmedi") ayrı iştir.

**Risk.** Kısıt sızıntısı "kabul edilemez hata" (`beslenme.md` §7). Eksik alerjen kategorisi kullanıcıyı yanıltabilir: ekranda "alerji" yazması, ama kategori yoksa güvenli değildir. Bu yüzden alerjen kategorileri tamamlanana kadar metinde "alerji" kelimesi yerine "yasak" ya da "yememek istediklerim" de kullanılabilir (insan kararı).

**Ölçüt.** Kısıt sonrası üretilen menüde yasaklı besin sayısı = 0 (birim test); "Hayır" yanıtının oranı; kısıt ekranından sonra önizlemeye geçiş süresi.

## 7. Öneriler: ayrıntı

Her öneri için: ne yapar, neden biz, maliyet, risk, ölçüt. Sağlık ya da beslenme içeriği olanlar "uzman onayı" ile işaretli.

### F1. Hızlı başla (spor ve diyet)
- **Ne yapar:** Ekran açılınca özet kartı: spor (gün, yer, seviye, bölünme) ve diyet (öğün, tarz, kısıt, hedef). Tek düğme ile program ve menü oluşur; önizleme aynı ekranda; kaydetme ayrı onay.
- **Neden biz:** Kodda varsayılanlar zaten var; rakiplerde spor programı üretimi görülmedi, diyet menüsü ise yaygın. Spor ve diyeti tek kurulumda birleştirmek bizim özgün alanımız.
- **Maliyet:** Küçük. Yeni paket yok; `.tsx` (OTA).
- **Risk:** Varsayılanlar bilen kullanıcıya uymayabilir; "değiştir" bağlantılarının görünürlüğü kritik. Kısıt satırı görünmezse güvenlik açığı (F3 ile birlikte uygulanmalı). Sağlık: varsayılan kalori hedefi onboarding'den gelir; A1 düzeltilmeden hedef güvenilir değil.
- **Ölçüt:** Kurulum başlangıcından ilk kaydedilen programa süre; hızlı başla oranı; hızlı başlayıp sonra düzenleme oranı.

### F2. Diyet sırası: hedef onayı, öğün, kısıt, önizleme
- **Ne yapar:** Diyet kurulumu 3 karar ve önizleme olur (bölüm 3.2). Makro düzenleme ve tarz ayrıntıya taşınır.
- **Neden biz:** Üç kez "hedef" sorulan bir akış yerine tek yerde, nötr dille hedef. Psikoloji raporu (3.1, E14) ile uyumlu.
- **Maliyet:** Küçük-orta. `DietSetupScreen.tsx` yeniden düzen (OTA).
- **Risk:** Kalori ve makro hedeflerinin görünürlüğü; uzman onayı (sağlık). A/B ile ölçülmeli: kalan büyük ve sayı gizleme kolları (psikoloji 3.1, D5). Yeme bozukluğu eğilimi için klinik danışman ve etik onayı gerekir (psikoloji 7).
- **Ölçüt:** Diyet kurulumu tamamlama oranı; 30 gün tutma (psikoloji D30); "Atladım" oranı (koruyucu metrik).

### F3. Kısıt sorusu: yasak, sevmediğim, tercih ayrımı
- **Ne yapar:** Bölüm 6'daki sıralı kısıt akışı: tek soru, sonra üç ayrı grup (alerji/sağlık, sevmediğim, beslenme tercihi).
- **Neden biz:** Rakip raporunda kısıtın ayrımı görülmedi; ancak store yorumlarında porsiyon ve Türk mutfağı eksikleri tekrar ediyor (Yazio, Diyet 7/24, FatSecret); bu, kısıt ve sevmediklerin Türkçe ve doğru ayrılmasıyla ilgili.
- **Maliyet:** Orta. Metin ve akış OTA; alerjen kategorisi ve `foods.ts` işaretlemesi veri işi (`beslenme.md` §8: denetlenmedi). Native build yok.
- **Risk:** Yüksek. Sızıntı kabul edilemez (`beslenme.md` §7). Eksik kategori yanıltıcı olabilir. Uzman onayı gerekli. Hangi alerjenlerin kapsanacağı insan kararı.
- **Ölçüt:** Birim testi: kısıt seçilmiş menüde yasaklı besin sayısı = 0; kısıt sonrası "bu kısıtla X besin" sayısı; "Hayır" oranı.

### F4. Spor kurulumu: 4 adım ve tek karar
- **Ne yapar:** Bölüm 3.2'deki 4 adım ve önizleme. Her adımda tek soru; mevcut ızgara ve hareket listesi korunur.
- **Neden biz:** Tek uzun formdan adım adım akışa geçiş, "yeni başlayan" ve "bilen" kullanıcıların ikisini de daha az karıştırır (karar sayısı azalır). Bu iddia ölçülmedi.
- **Maliyet:** Orta. `SportSetupScreen.tsx` (677 satır) yeniden düzen; state mantığı (`programGen`) değişmez. OTA.
- **Risk:** Mevcut kullanıcıların alışkanlığı; `sport.setup.*` metinleri değişir (çeviri anahtarları, dil dosyaları doğrulanmalı).
- **Ölçüt:** Kurulum tamamlama oranı; adım başına bırakma; kaydedilen programın gün sayısı dağılımı (hangi gün sayısına yığıldığı).

### F5. Seviye sorusunu tek ve açık sor
- **Ne yapar:** Üç seçenek: "Yeni başlıyorum (1 yıldan az)", "Orta (1–3 yıl)", "İleri (3 yıldan fazla)". Hızlı başla varsayılanı yeni başlayan.
- **Neden biz:** Seviye hangi hareketlerin verileceğini belirler (`antrenman.md` §1). Kullanıcı bunu sadece "Kolay/Orta/Zor" olarak görüyor; süre tanımlı sorular daha net.
- **Maliyet:** Küçük. OTA.
- **Risk:** Seviye tanımları "Onay bekliyor" (`antrenman.md` tablo, bölüm 1). Eşikler antrenör onayı gerektirir. Kullanıcı yanlış seviye seçebilir; güvenli taraf yeni başlayan.
- **Ölçüt:** Seviye değiştirme oranı (kurulum sonrası); seviyeye göre hareket dağılımı (ileri hareket yeni başlayana verilmemeli: sızıntı sayısı = 0, birim test).

### F6. Sakatlık bilgisini tek yerde tut
- **Ne yapar:** Sakatlık sorusu onboarding'de kalır. Spor kurulumunda yalnızca özet satırı ("Korunan bölge: diz. Değiştir.") gösterilir; "Oluştur" basışında yeniden inceleme yalnızca bilgi değiştiyse.
- **Neden biz:** Kullanıcıya aynı soruyu iki kez sormamak; güvenlik filtresi (`antrenman.md` §7) tek kaynaktan çalışır.
- **Maliyet:** Küçük. OTA.
- **Risk:** Eskimiş bilgi: kullanıcı değiştirmezse filtre eski bölgeyle çalışır; "değiştir" yolu açık kalmalı. Güvenlik filtresi bozulmamalı; kayıtlı bilginin gösterimi `cautions` ile birebir eşleşmeli. Sakatlık metninin nereye gittiği (Mini'nin işleyişi) bu raporda doğrulanmadı; sağlık verisi olduğu için gizlilik kararı (bölüm 8).
- **Ölçüt:** Spor kurulumunda sakatlık adımına dönüş oranı (düşmeli); birim test: kayıtlı bölge program hareketlerinde sızmıyor (`cautionAllowed`).

### F7. Yatay geçiş (swipe) için çekirdek paging
- **Ne yapar:** Ayrıntılı kur adımları arasında sola/sağa kaydırma; düğmeler birincil, kaydırma ikincil (bölüm 4).
- **Neden biz:** Yeni bir etkileşim kalıbı; rakiplerde kurulum akışında kaydırma görülmedi (kanıt yok). Değer, adım geçişinin hızlanması ve "bir sonraki adım" hissi; ölçülmeli.
- **Maliyet:** Orta. Çekirdek `ScrollView` ve `Animated` ile yeni paket yok (OTA). Yeni native paket (`react-native-pager-view`, `gesture-handler`, `reanimated`) gerekmez ve önerilmez; `package.json` değiştirilmez.
- **Risk:** Klavye ve dikey kaydırma çakışması; kenar jesti; erişilebilirlik; web'de farklı davranış; cihazda doğrulanmadan yayına girmemeli.
- **Ölçüt:** Geri dönüş oranı; kaydırma kaynaklı yanlış adım sayısı (ayrı olay); klavye çakışma hata raporu = 0 (cihazda).

### F8. Spor C v2 sadeleştirme
- Bölüm 5'te ayrıntı. Tek ana bilgi, dinlenme şeridi açılır, blok yolu ve toplu giriş ayrı.
- **Maliyet:** Orta. OTA. Dinlenme sayacı yeni iş; bildirim (1a) ayrı, cihazda doğrulanır.
- **Risk:** Etki bilinmiyor; 90 sn varsayılanı uzman onayı bekliyor; titreşim varsayılanı ürün kararı (`spor-hareket-v2.md` §10).
- **Ölçüt:** Görev testi süresi (6 kişi); dinlenme şeridi açılma oranı.

## 8. İnsan kararı gerekenler

Bu maddeler benim karar alanım değil; kararları ilgili kişiye bırakıyorum.
- **Kalori tabanı (A1):** Elle girişte taban engel mi, uyarı mı olacak? Diyetisyen ve ürün sahibi kararı; `beslenme.md` §3 "gevşetilmesi bir diyetisyen kararı".
- **Bro gün sayısı (A2):** `bodyPart` 4 gün mü, `antrenman.md` §3'teki gibi 5–6 gün mü? Antrenör kararı. Tüm vücut 5 gün fallback'i de kapatılmalı mı?
- **Seviye tanımları ve eşikleri (F5):** Antrenör onayı (`antrenman.md` "Onay bekliyor").
- **Dinlenme süresi varsayılanı 90 sn (F8):** Spor alanı uzmanı onayı.
- **Alerjen kategorileri (F3):** Hangi alerjenler kapsanacak (yumurta, soya, kabuklu deniz ürünü gibi); veri eklemesi için `foods.ts` ve `beslenme.md` §7 işaretlemesi.
- **Kısıt metni ve sağlık notu (F3):** Uzman onaylı metin; "alerji" kelimesi kullanılıp kullanılmayacağı.
- **Kalori ve makro görünürlüğü (F2):** Sayı gizleme seçeneği (psikoloji D5) ve A/B kolları; klinik danışman ve etik onayı.
- **Sakatlık bilgisinin gizliliği (F6):** InjuryCard'ın Mini'ye gönderdiği metnin nereye gittiği doğrulanmalı; sağlık verisi.
- **Fiyatlandırma:** Hızlı başla ya da ayrıntılı kur ücretli katmanda mı olacak? Ücretsiz / ücretli sınırı bilinmeden fiyat kararı verilmez (ajan kuralı); kullanıcıya soru olarak bırakıldı.
- **Swipe'ın kullanılıp kullanılmayacağı (F7):** Düğme birincil, kaydırma ikincil önerisi; kaydırmanın hiç olmayabileceği ürün kararı.
- **Hızlı başla kısıt varsayılanı (F1/F3):** "Kısıt yok" önseçili mi, yoksa kısıt sorusu zorunlu mu? Ürün ve güvenlik kararı.
- **Diyet tarzı çarpanları (`beslenme.md` §5):** Düşük karbonhidrat ×0.55 ve Akdeniz ×1.15 onay bekliyor; kurulumda gösterilen tarz seçenekleri bu çarpanlara bağlı.

## 9. Sonraki adım

Hiçbir kod değiştirilmedi. Acil bulgu A1 ve A2 için kod düzeltmesi, insan kararları (bölüm 8) netleştikten sonra bir ajan görevi olarak planlanmalı. Önerilen ilk ölçüm: 6 kişilik görev testi (psikoloji 6.2) ve birim testleri (kısıt sızıntısı, seviye sızıntısı, kalori tabanı).

# Tur 2 — Parti 3: Merak ve bağlılık (karşı savunma)

Tarih: 2026-11-05. Yazan: Parti 3 savunucu ajanı. Yalnızca bu dosya yazıldı; uygulama kodu değiştirilmedi.

**Kanıt sınırı.** Tur 1 kanıtlarına ek olarak bu turda şunları yeniden okudum: `onboarding.ts` 64–70, `SportScreen.tsx` 180–213, `StreakFlame.tsx` tamamı, `notifications.ts` 180–219. Ayrıca `isReduceMotion` / `reduceMotion` / `BackHandler` / `widgetURL` aramaları yapıldı (kaynak kodda sonuç yok; yalnızca `docs/` altında geçiyor). Parti 2'nin ölçüm betikleri tekrar çalıştırılmadı; menü ortalamaları ve kalori simülasyonları kabul edilerek değerlendirildi. Cihaz testi ve kullanım verisi yok.

---

## 1. Parti 1 önerilerinin merak ve bağlılık açısından değerlendirmesi

**Genel görüş.** Parti 1'in yönü merakı öldürmek zorunda değil. Sadelik ile merak aynı yerde çatışmıyor; çatışan yer süs, tekrarlayan uyarı ve belirsizliktir. Parti 1 kendi tur 1 metninde sadeliğin merakı azalttığını "bilerek kabul edilen bedel" olarak yazdı. Bu bedel zorunlu değil. Merak, belirsizlikten değil bilginin değerinden gelir. Sadeleşirken "sıradaki adım" görünür kalırsa ikisi birlikte korunur.

**Öğe bazında:**

- **Tek giriş noktası** (Spor'da üç "+ Plan", iki "Salon modu / Salonda başla", menüyü yeniden kurma iki yerden). Destekliyoruz. Ama merak açısından her işin tek giriş noktası "sıradaki" kartı olmalı: "Bugünün antrenmanı" tek kart, ana ekranda ve Spor'da aynı yer.
- **Kurulum adım modeli** (Diyet'in Spor'un adım modeline geçmesi). Destekliyoruz, ama adım göstergesi (örn. "2/4") korunmalı. Küçük ilerleme göstergesi bir sonraki adım merakıdır. Koşul: gösterge sayı olarak kalır, uyarı rengi kullanmaz.
- **Üzerine yazmadan önce onay.** Tam destek. Merak kaybı yok, güven kazancı var.
- **Jargon sadeleştirme** (RPE, Tahmini kalori, "Yaptım ✓"). Terimi silmek yerine tek satır açıklama öneriyoruz: "RPE: son setin zorluğu (1–10)". "Yaptım" toplu işaretleme olduğu için (bkz. §2.2 ve §3, madde 1) etiketi değil davranışı değiştirmek gerekiyor.
- **Mini'de örnek cümle ve açık sınır.** Destekliyoruz. Parti 1'in "kaydedildi sandım ama kaydolmadı" riski, Parti 2'nin onaysız yazım bulgusuyla aynı kökten geliyor.
- **Mini'yi gizleme seçeneği.** Kısmen. Varsayılan açık kalsın: Mini hem günlük özetin hem sallama merakının tek kanalı. Ayarlar'da "Mini'yi gizle" anahtarı eklenebilir. Parti 1'in "sallama kapatma yolu yok" tespiti haklı; buna "eğlence efektleri" anahtarı ile cevap veriyoruz.
- **Ana ekran yedi bölüm.** Kısmen kabul. Üstte "sıradaki öğün" kartı ve hafta şeridi kalmalı. Gidişat grafiği silinmemeli; altta katlanabilir bir bölüme taşınabilir.
- **Halka merkezleri boş.** Destekliyoruz. Merkeze değer koymak okunabilirliği artırır ve "bu sayı nereden" merakını doğal olarak açar.

**Korunması gereken merak öğeleri (sadeleşme sırasında dokunulmamalı):**
1. "Sıradaki öğün" kartı (Parti 1 de övdü).
2. Hafta şeridi ve halkalar (değer merkezde).
3. Rozetlerde "sonraki hedef" (`AchievementsScreen.tsx` 52).
4. Tanıtım turu, ilk açılışta bir kez (`App.tsx` 277–291).
5. Mini sallama, kapatılabilir biçimde (`Mini.tsx` 403–419).
6. Hedefe ulaşıldı kutlaması, veriye bağlı (`ChartScreen.tsx` 339).
7. Gidişat grafiği (ana ekranda ya da katlı bölümde).

---

## 2. Parti 2 bulgularına kabul ve itirazlar

**Öncelik.** Bu bulgular bağlılıktan önce gelir ve bu tur için kabul ediyoruz: tuzuk "bağlılık yalnızca gerçek değerden" diyor. Yanlış hedef değer değildir. Önerilerimizde doğruluk maddeleri merak maddelerinin üstünde olmalı.

- **2.1 Kalori hedefi (kabul, öncelik 1).** `onboarding.ts` 64–70'te okundu: katsayılar 1.20 / 1.30 / 1.40 / 1.55 / 1.75 ve varsayılan 1.30; `knowledge/beslenme.md` §2 değerleri ise 1.20 / 1.375 / 1.55 / 1.725 / 1.90. Kullanıcı yanlış hedefe göre "yeşil" görünebilir ya da "aştı" uyarısı alabilir. Bu bağlılığı doğrudan etkiler. **Yeme bozukluğu riski işaretli:** hedef sapması ve kalori aşımı dili birlikte, hedeften hızlı açığa itebilir. Parti 2'nin "−0,75 kg/hafta" çıkarımı 7700 kcal/kg varsayımına dayanan bir tahmin; kesin değil, bu fark bile tek başına dikkate alınmalı. Sağlık iddiası yapmıyoruz; eşik kararı diyetisyene ait.
- **2.2 Katch-McArdle (kabul).** Merak etkisi yok. Ama kullanıcıya gösterilen hedefte kaynağı (formül) belirtilmeli; bu §4'teki ortak öneri 2'de yer alıyor.
- **2.3 Menü hedef sapması (kabul).** Bağlılık için en pahalı bulgu: kullanıcı menüyü izler, hedefi tutturamaz. Mini'nin "bugün hedefin altındasın" gibi bir sonraki adımı da bu sayılara dayanırsa yanlış yönlendirir. Ölçüm betiğini tekrar etmedik, ama mantık `knowledge` ile uyumsuzluğa dayanıyor.
- **2.4 Besin veri tabanı (kabul, karar insan uzmanın).** Alkol ve lif istisnası merak açısından önemsiz; ama "Bira 140 kcal" gibi kayıtlar güveni bitirir. İtiraz yok.
- **2.5 Sakatlık sızıntısı (kabul, öncelik 1 güvenlik).** Ek olarak: merak mekanikleri (rozet, "yeni hareket dene") sakatlık etiketi olmayan ya da eksik etiketli hareketleri öne çıkarmamalı. Filtre düzelene kadar rozet ve "sonraki adım" önerileri yalnızca filtrelenmiş havuzdan seçilmeli.
- **2.6 Sıfır set kasları (kabul).** Ek: `achievements.ts` 132–221'deki 11 yolun rozetleri, eksik kas gruplarını (baldır, core, kalça) ödüllendirmiyorsa bu yolu zaten dengesiz bırakır. Rozet tanımlarında kas grubu dengesi de kontrol edilmeli.
- **2.7 Antrenman kalorisi 192 kcal (kabul).** `calories.ts` yorumu 300–500 diyor, hesap süreyi yansıtmıyor. Paylaşılabilir "yakılan kalori" gösterimi yanlışsa sahte başarı üretir. Ya kaldırılmalı ya "tahmini, formülle" etiketiyle gösterilmeli.
- **2.8 Knowledge güncelliği (kabul).** Bakım bulgusu, itiraz yok.
- **3.2 ve 3.3 Mini kota ve onaysız yazım (kabul, öncelik yüksek).** Parti 3 tur 1'de Mini'yi merak kanalı olarak savundu; onaysız yazım bu kanalı tehlikeli kılıyor. Kullanıcı "Mini kaydetti" diye güvenir, yanlış kalori birikir. Önizleme ve tek dokunuşla onay, bir dokunuşluk sürtünme ekler; bunu kabul ediyoruz.

**İtirazlarımız (sınırlı):**
- Parti 2 "açıklama ve geri alma" mekanizmasını bağlılık olarak sunuyor. Biz bunu merak öğesi de sayıyoruz: "neden bu sayı" sorusu kullanıcıya bir şey öğretir (tuzuk: "yeni bilgi kullanıcıya bir şey öğretsin"). Aynı mekanizma iki tarafı birleştiriyor; bağlılık ile merakı ayırmıyoruz.
- Parti 2 "gamification bu tarafın alanı" diyor. Biz de kabul ediyoruz: rozet ve seri yanlış veriye dayanıyorsa değer üretmez. Bu, bizim de temel ilkemiz.
- Parti 2'nin R7 (eksik besin bayrakları) ve R8 (tahlil verisinin saklama politikası) bulgularına itirazımız yok; bunlar güven maddesi.

---

## 3. Kendi tur 1 önerilerimin yeniden değerlendirilmesi

| Öneri | Doğrulanan (kod) | Varsayım (kullanıcı etkisi) |
|---|---|---|
| 1. Spor SERİ'sini birikime çevir | `SportScreen.tsx` 185–190: seri, ardışık "done" günlerinin sayısı. `StreakFlame.tsx` 23–25: kırılınca alev soğuk çiziliyor; 43 ve 60: sonsuz döngüler. Kod kanıtı sağlam. | Kayıp hissinin davranışı değiştirdiği. Uygulama içi ölçüm yok; psikoloji raporu aynı yönde ama uygulama verisi değil. |
| 1a. "Yaptım" toplu işaretleme | `SportScreen.tsx` 211–213: `markTodayDone` bugünün bütün bekleyen planlarını işaretliyor. Seri de "done" bayrağından hesaplandığı için tek dokunuşla şişiyor. Kanıt sağlam. | Kullanıcının bunu fark edip ne kadar kullandığı bilinmiyor. |
| 2. Bildirimleri koşullu ve nötr yap | `notifications.ts` 206–208 yorumu: yerel bildirim tetiklendiğinde kaydı okuyamıyor, bu yüzden metin "işaretlediysen yok say" diyor. **Tur 1 önerim bu mimariyle uygulanamaz.** Düzeltme: öğün işaretlendiğinde o günün takip bildirimi yeniden planlanmalı. Yeni paket gerekmez, `expo-notifications` zaten kullanılıyor. | Bildirim yükünün bırakmaya yol açtığı; bu da tahmin. "{h} saattir su girmedin" (`water.ts` 115) tur 1'de okundu, bu turda yeniden okunmadı. |
| 3. Kırmızıdan çıkarma | `KiloWidget.swift` 127: `remaining < 0 ? Tok.bad : Tok.text`. Kırmızı kodda var. Parti 2 bulgusu yeni kanıt: hedef yanlışsa "aştın" kırmızısı yanlış hedefe dayanıyor. | Kırmızının zarar verdiği; psikoloji raporu K1 ve genel tasarım ilkesi. Uygulama içi ölçüm yok. |
| 4. Hareket azaltma | `isReduceMotion` / `reduceMotion` aramasında kaynak kodda sonuç yok; `ana-hareket-v2.md` 73 aynı şeyi söylüyor. En güçlü kanıtlı öneri. | Vestibüler hassasiyeti olan kullanıcı oranı uygulamada ölçülmedi; ama erişilebilirlik gereği zaten zorunlu. |

**Sonuç.** Tur 1'de kanıtladığımız kod kusurları sağlam: seri kodu, toplu işaretleme, kırmızı renk, hareket kontrolünün yokluğu. Asıl varsayım, "bağlılık sağlıklıdır" ve "kayıp hissi bırakmaya yol açar" tezleridir. Uygulamanın kullanıcı verisi yok; bu tezler ölçülmeden kanıtlı sayılmamalı. Bildirim önerisi ise tur 1'de eksikti ve düzeltildi.

---

## 4. Ortak öneri listesi (üç tarafın da kabul edebileceği en fazla 5 madde)

1. **Toplu "hepsini yapıldı" kalkar.** Her plan satırı ayrı onaylanır, "Atlandı" durumu eklenir; seri ve haftalık sayı yalnızca onaylı kayıtlardan hesaplanır. (P1: tek karar ve onay; P2: veri bütünlüğü; P3: sahte ilerleme.)
2. **Her hedef ve program sayısının yanında tek satır kaynak** gösterilir (formül, onaylı tablo ya da tahmin). Kalori hedefi onaylı tabloya hizalanana kadar "diyetisyen onayı bekliyor" etiketi taşır. (P1: açıklama; P2: kaynak; P3: "neden bu sayı" merakı.)
3. **Mini'nin kayıt ve besin yazımı önizleme ve tek dokunuşla onayla yapılır.** Besin değeri `foods.ts` ile eşleşirse eşleşme gösterilir; eşleşmezse "tahmin" etiketi taşır. Sunucuda kullanıcı başına kota. (Üç taraf da.)
4. **Hareket azaltma ve eğlence efektleri kapatılabilir.** `AccessibilityInfo.isReduceMotionEnabled` kontrolü eklenir; Ayarlar'da "eğlence efektleri" anahtarı olur; sonsuz döngüler (`StreakFlame.tsx` 43/60, Mini boşta döngüleri, `ExerciseAnim.tsx` 180) bu anahtara bağlanır. (P1: kapatma yolu; P3: hareket; P2: erişilebilirlik ve pil nötr.)
5. **Kalori aşımı dili nötrleşir.** "Aştın" ve "hedefin X kcal üzerinde" yerine tarafsız toplam dili; widget'ta kırmızı kaldırılır. Yeme bozukluğu riski işaretli: hedef doğrulanana kadar bu değişiklik zorunlu sayılmalı. (P1: ceza dili yok; P2: hedef doğruluğu önce ama dil ayrı iş; P3: kırmızı kaldırılır.)

Listede olmayan ama önerdiğimiz maddeler (tek tarafın önerisi): bildirimlerin yeniden planlanması (P3), sakatlık ve kas hacmi etiketlerinin düzeltilmesi (P2), rozet tanımlarında kas grubu dengesi (P3 + P2).

---

## 5. Puanlar (Parti 3, 7 başlık, 1–5)

| # | Başlık | Tur 1 | Tur 2 | Gerekçe |
|---|---|---|---|---|
| 1 | Ne kadar kullanışlı? | 3 | 3 | Halka, hafta şeridi ve Mini komutları iş görüyor. Parti 2'nin menü ve kalori bulguları gerçek değerin doğruluğunu düşürüyor ama hâlâ kullanılabilir. Değişmedi. |
| 2 | Ne kadar kullanıcı dostu? | 3 | 3 | Parti 1'in tek giriş ve jargon bulgularını kabul ediyoruz. Hareket azaltma ve geri tuşu hâlâ açık. Parti 1'in 4 puanına katılmıyoruz. Değişmedi. |
| 3 | Kullanıcıyı bağlama (sağlıklı mı?) | 3 | 2 | Tur 1'de "doğru sayı" tabanını varsaymıştık; Parti 2 bu tabanın kalori ve menüde kanıtlı olarak bozuk olduğunu gösterdi. Birikim ve rozet tek başına 3 yaptırmaz. Toplu işaretleme ve kırmızı dil bağlılığı da zedeliyor. |
| 4 | Yapması gereken iş ve doğruluk | 2 | 2 | Tur 1 zaten 2 verdi; Parti 2'nin kanıtları (kalori, sızıntı, sıfır set, besin verisi) bunu doğruluyor. Kayıt akışlarının çoğu doğru olduğu için 1'e düşmüyor. |
| 5 | Mini: kullanım ve verimlilik | 3 | 2 | Onaysız besin yazımı ve kota yok (Parti 2 §3.2–3.3, kabul). Gün özeti ve komutlar iyi; merak kanalı olarak değeri korunuyor. |
| 6 | Geçiş ve merak | 2 | 2 | Sert geçiş, sınırlı keşif, tur ve rozet "sonraki hedef" iyi. Parti 1'in sadeleşmesi bu puanı düşürmeden uygulanabilir; hedef 3–4. Değişmedi. |
| 7 | Diğer (güven, performans, erişilebilirlik, bakım) | 2 | 2 | Hareket azaltma yok, geri tuşu belirsiz, sakatlık sızıntısı güvenlik, widget native bakım yükü. Parti 2 bulguları durumu kötüleştirse de tur 1 zaten 2 verdi. Değişmedi. |

Toplam: tur 1 18 / 35, tur 2 16 / 35.

---

## Karar bekleyenler

- Kalori hedefinin onaylı tabloya hizalanması ya da tablonun imzalı güncellenmesi (diyetisyen).
- Sakatlık etiketleri ve "bench press" ailesinin kapsamı (antrenör).
- Spor "seri" ile psikoloji kararındaki "seri reddi" arasındaki tutarsızlığın yönü (ürün sahibi).

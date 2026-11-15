# Tasarım seçenekleri

Bu klasördeki dosyalar **taslak önizlemelerdir**; uygulamaya kurulmuş bir şey yoktur.
Açmak için HTML dosyasına çift tıklayın (tarayıcıda açılır). Tüm sayılar örnek veridir.

## Fikir 10 — Ana ekran widget'ı

Kaynak: `docs/inovasyon/fikirler-2026-11-04.md`, bölüm 10. Renkler `src/theme.ts`
(gece ve gündüz temaları), şişe ve alev çizimi `BottleGauge.tsx` ve `StreakFlame.tsx`
ile aynı şekillerden.

Her dosyada iOS ve Android telefon ana ekranı, koyu ve açık tema, widget'lar gerçek
boyut oranlarında (iOS küçük 170×170 pt, orta 364×170 pt, büyük 364×382 pt; Android
2×2, 4×2, 4×4 benzer ölçülerde) ve her widget'ın yanında ne gösterdiği, dokununca ne
açıldığı ve platform sınırı yazılı.

| Seçenek | Dosya | Boyutlar | Özet |
|---|---|---|---|
| A — Günün özeti | `widget-A.html` | küçük, orta | Kalan kalori, su ve bugünün kilosu; ortada P/Y/K ilerlemesi. Salt okunur, düğme yok. |
| B — Su odaklı | `widget-B.html` | küçük, orta | Şişe göstergesi ve tek dokunuşla su ekleme (+200 ml; ortada +500 ml, +1 L). Widget'tan veri yazar. |
| C — Haftalık ilerleme | `widget-C.html` | orta, büyük | Son 7 günün kilo çizgisi, antrenman serisi ve bugünün antrenmanı. Salt okunur. |

Kısa karşılaştırma:

| | A | B | C |
|---|---|---|---|
| Widget'tan veri yazma | yok | var | yok |
| iOS sürüm sınırı | iOS 14+ | düğme için iOS 17+ | iOS 14+ |
| Native iş (göreli) | en az | en çok (paylaşılan depolama, eşitleme) | orta (iki platformda grafik) |
| Konumlandırma mesajı | diyet planı + kalan kalori | yok, kolaylık | beslenme + antrenman bir arada |

### Seçim için öneri

Tek widget yapılacaksa **A (orta boyut, küçükle birlikte)** en düşük riskli olanı: fikir
dosyasındaki "diyet planı ve kalan kalori birlikte" gerekçesine doğrudan karşılık geliyor,
widget'tan veri yazılmadığı için eşitleme sorunu çıkmıyor. **B** günlük kullanımı en çok
kolaylaştıran seçenek ama widget'tan Supabase'e yazma yolu ayrıca kurulmalı; ikinci adım
olarak düşünülebilir. **C** antrenman farkını gösteriyor ama günlük kararı desteklemiyor;
A ile birlikte büyük boyut olarak sunulabilir. Karar sizin.

Ortak açık noktalar: kalan kalori eksiye düştüğünde (hedef aşıldığında) dil ve renk;
P/Y/K renklerinin uygulamadaki makro renkleriyle eşlenmesi; widget'tan belirli bir ekrana
açılmak için derin bağlantı (deep link) gerekip gerekmediği.

## Önemli teknik not: widget native kod ve mağaza sürümü gerektirir

Ana ekran widget'ı Expo/React Native ile yazılan JavaScript koduyla yapılamaz:

- **iOS:** ayrı bir WidgetKit uzantısı (Swift/SwiftUI) ve uygulamayla veri paylaşmak için
  App Group gerekir. Etkileşimli düğmeler (B) yalnızca iOS 17+ ve App Intents ile çalışır.
- **Android:** ayrı bir App Widget (Kotlin; RemoteViews ya da Jetpack Glance) ve paylaşılan
  depolama gerekir.
- Bu, `app.json`'a yeni bir eklenti (config plugin) ve yeni native kod demektir. Sonuç:
  **yeni native build ve mağaza sürümü** (TestFlight / App Store, Android APK / Play).
- **OTA (EAS Update) ile gönderilemez.** Widget'a bağlı JS kodu OTA ile eski sürümlere
  giderse, o sürümlerde widget modülü olmadığı için uygulama çökebilir; sahada en az iki
  sürüm bulunduğu için JS tarafının widget modülünün varlığını kontrol etmesi gerekir.
- Sonradan yapılacak her widget değişikliği (düzen, yeni boyut) yine native build ister.

Bu tasarımlar yalnızca seçim içindir; uygulamaya kurulması önerilmiyor. Native build'e
girip girmeme kararı ürün sahibine aittir.

## Palet kararı (taslak)

Karşılaştırma raporu: `docs/inovasyon/tasarim/palet-karari.md` (2026-11-05).
Üç taslak palet (`palet-secenekleri.json`) için WCAG 2.x kontrast oranları hesaplandı.

| Palet | Dosya | Özet |
|---|---|---|
| A — Sakin Teal (koyu) | `palet-karari.md` (bölüm 2, 5) | Tüm metin çiftleri geçiyor; koyu varsayılan için önerilen, alan sınırı (`border`) düzeltilmeli. |
| B — Enerji Mercan (koyu) | `palet-karari.md` (bölüm 2, 4) | Vurgu ve hata rengi aynı kırmızı ailesinde; kalori aşımında ceza algısı riski yüksek. Önerilmiyor. |
| C — Açık Güven (açık) | `palet-karari.md` (bölüm 2, 5) | Tüm metin çiftleri geçiyor; varsayılan değil, açık tema seçeneği olarak sunulabilir. |

Üç palette de form alanı sınırı 3:1 eşiğinin altında kalıyor. Karar kullanıcıya ait.

## Yeni ekran tasarımları: spor, diyet, ana ekran (2026-11-05)

Her ekran üç seçenekte (A sade, B zengin, C yenilikçi). Her dosya koyu ve açık sürümü yan yana gösterir (dar ekranda alt alta); şablon JavaScript ile kopyalanır, dosyayı tarayıcıda açmak yeterli. Taslaktır, uygulamaya kurulmuş değildir.

**Renkler (palet henüz seçilmedi):** Tüm dosyalarda A (Sakin Teal) kullanılır.
- Koyu: `palet-secenekleri.json` A değerleri (bg `#0B1220`, card `#131D2E`, text `#F1F5F9`, textDim `#A8B5C7`, accent `#5BC0BE`, border `#26364D`).
- Açık: `palet-secenekleri.json`'da A için açık karşılık yok; `src/theme.ts` gündüz değerleri (bg `#F4F7FC`, card `#FFFFFF`, text `#0D1726`, textDim `#4E5F7A`, accent `#0E7490`, border `#D7E0EE`).
- Palet değiştirilebilir: her dosyada renkler `.frame.dark` ve `.frame.light` içindeki CSS değişkenlerinde; tek bloğu değiştirmek yeter.

**Kontrast (WCAG 2.x):** Metin çiftleri 4,5:1 üstünde. Koyu: metin/kart 15,4; textDim/kart 8,1; accent/kart 7,8. Açık: metin/kart 18,0; textDim/kart 6,5; accent/kart 5,4; accent/zemin 5,0. Kart kenarlığı (~1,3:1) yalnızca dekoratiftir; etkileşimli düğmelerin kenarı textDim kullanır (3:1 üstü). Bu tasarımlarda form alanı yok.

**Kalori ve kilo değerleri örnektir.** Her dosyada bunu yazan bir not var. Kalori aşımı nötr dille yazılır; kırmızı ve sallanma kullanılmaz (`psikoloji-2026-11-05.md`, E14 ve öneriler).

| Ekran | Seçenek | Dosya | Fark (tek cümle) |
|---|---|---|---|
| Spor | A Sade | `spor-A.html` | Tek "bugün" kartı, 4 yuvalı hafta şeridi ve hareket listesi. |
| Spor | B Zengin | `spor-B.html` | Blok ilerlemesi, 3 sayılık özet, "geçen / hedef / set" tablosu, kas grubu dağılımı ve son antrenmanlar. |
| Spor | C Yenilikçi | `spor-C.html` | Dikey "blok yolu" ve tek set odağı (kg ve tekrar sayacı); dinlenme sayacı planlanan, kodda bulunamadı. |
| Diyet | A Sade | `diyet-yeni-A.html` | Tek büyük "kalan kalori" sayacı, üç makro çubuğu ve öğün kartlarında yalnızca Yedim/Atladım. |
| Diyet | B Zengin | `diyet-yeni-B.html` | Halka ve makrolar, dünkü aşımın nötr bilgisi, haftalık kalori grafiği, öğün ayrıntıları ve günlük sınırlar. |
| Diyet | C Yenilikçi | `diyet-yeni-C.html` | Öğünü bir tabak olarak gösterir (kalori payı), gün için tek sayı yerine hedef bandı. |
| Ana ekran | A Sade | `ana-yeni-A.html` | Tek "sırada" kartı, dört ölçüt kartı ve tek satırlık hedef/rozet. |
| Ana ekran | B Zengin | `ana-yeni-B.html` | Dört çubukla günün özeti, kilo eğilimi, rozet/tarif kartları ve dört hızlı kayıt düğmesi. |
| Ana ekran | C Yenilikçi | `ana-yeni-C.html` | Üç halkayla gün özeti (beslenme, su, antrenman), haftalık ritim ve kilo eğilimi. |

**Hareketlenebilecek öğeler (animatör için, animasyon yazılmadı):**
- spor-A: "Başlat" düğmesi; hafta şeridindeki şimdiki yuva; hareket noktaları; ilerleme çubuğu.
- spor-B: blok çubuğu ve istatistik sayıları; set noktaları; kas grubu çubukları; son antrenman listesi.
- spor-C: blok yolundaki şimdiki düğüm; set noktaları; kg ve tekrar sayıları; sıradaki satır geçişi; dinlenme sayacı (planlanan).
- diyet-yeni-A: kalan kalori sayacı ve çubuk; Yedim/Atladım seçim geçişi.
- diyet-yeni-B: kalori halkası; haftalık çubuklar; makro çubukları; öğün açılır/kapanır.
- diyet-yeni-C: tabak dilimleri (öğün değişince); hedef bandında "şu an" işaretinin kayması; öğün durum kutuları.
- ana-yeni-A: "sırada" kartı; kilo sayacı; su çubuğu.
- ana-yeni-B: özet çubukları; kilo çizgisi (çizilme); hızlı kayıt düğmeleri.
- ana-yeni-C: üç halkanın dolumu; haftalık noktaların açılması; kilo çizgisi.

**Açık noktalar:**
- Hacim ve kas grubu dağılımı egzersiz verisinden hesaplanacak; hesap doğrulanmadı.
- Diyet C'deki tabak yüzdeleri öğünün gram değerlerinden türetilir; yemek verisi bu hesaba uygun olmalı.
- Hedef bandı yeni bir kavram; kullanıcıya açıklama metni gerekir.

## Revizyon v2 (2026-11-05)

Kullanıcı geri bildirimiyle yeni dosyalar üretildi. Eski dosyalar (`ana-yeni-A/B/C.html`, `spor-A/B/C.html`, `diyet-yeni-A/B/C.html`) silinmedi, karşılaştırma için duruyor. Palet henüz seçilmedi: tüm dosyalarda Sakin Teal (A), koyu ve açık sürüm. Kalori, kilo ve su değerleri örnektir.

| Dosya | Tek satır özet |
|---|---|
| `ana-yeni-C-v2.html` | Üç halka birim ve değerle; haftanın günleri ayın gün numarasıyla; "Sıradaki" iki kutu (öğün, hızlı öğün ekle). |
| `kilo-giris-C.html` | Kilo girişi ekranı: tartı simgeli "Kilo gir", haftalık trend ve yeni giriş noktası. |
| `ana-yeni-A-v2.html` | Tek dokunuşlu "Sırada" kartı, bardak simgeli su kaydı, değer girişi isteyen kilo, tek akış "Öğün ekle", rozet görselli bildirim. |
| `spor-C-v2.html` | Odak ekranı ve dinlenme sayacı (90 sn, 30–300 sn); antrenman sonrası toplu giriş ekranı. |
| `spor-C-bildirim.html` | Kilit ekranı kartı: dinlenme bitişi, "Yaptım / Atla". Live Activity sonraki sürüm. |
| `diyet-yeni-C-v2.html` | Üstte haftanın günleri; tek kutuda kalan kalori, hedef bandı ve öğün tabağı; bugünün menüsü ve ayrı düzenleme düğmeleri. |

### Değişen maddeler

**ana-yeni-C-v2.html** (ana ekran C, 1–3 ve kilo bağlantısı)
- Halka açıklamaları birim ve değerle: "Beslenme 1.200 / 2.000 kcal", "Su 1,2 / 2,5 L", "Antrenman ✓ yapıldı / — yapılmadı". Ortadaki sayı kalan kcal (800).
- "Bu hafta": gün adının altında ayın gün numarası (Pzt 2 ... Paz 8).
- "Sıradaki": sol "Sıradaki öğün", sağ "Hızlı öğün ekle" (kamera simgesi, fotoğraf ekranına gider).
- Kilo kartı dokunulabilir; `kilo-giris-C.html` açılır.

**kilo-giris-C.html** (ana ekran C, 4)
- Tartı simgesi, "Kilo gir" düğmesi, sayı alanı ve "Bitti" çubuğu (sayı klavyesi için).
- Grafik: haftalık trend çizgisi, soluk günlük noktalar, yeni giriş kesikli halka ile nötr renkte.
- Kilo kartı hatırlatma sıklığı: kapalı / haftalık / günlük (varsayılan haftalık). Hedefe kalan kilo gizli.

**ana-yeni-A-v2.html** (ana ekran A, A1, A2, A3, A10, rozet)
- A1–A2 "Sırada": ayrı düğme yok, kartın tamamına dokununca sonraki adım; basınca kart %98'e küçülür ve hafif vurgulanır.
- A3 su: sabit "+200 ml" yok; 10 bardak (250 ml, örnek). Boş bardağa dokununca ekle, son dolu bardağa dokununca geri al.
- Kilo: "+0,2 / −0,2" yok; kilo kartı kilo giriş ekranını açar.
- A10 "Öğün ekle": tek akış, besin arama önde; yanında kamera simgesi; soru yok.
- Rozet bildirimi: rozet görseli bildirim kartında görünür (örnek rozet).

**spor-C-v2.html** (spor C)
- Odak kartı (set 2/3, kg ve tekrar) ve dinlenme sayacı: 1:12 kalan, başlangıç 1:30, −10/−5/+5/+10, aralık 0:30–5:00. Sayaç "planlanan · kodda yok" olarak işaretli.
- Bitişte dil: "Sıradaki set için hazır"; titreşim ya da sessiz görsel; kırmızı yok.
- Toplu giriş: bugünkü setler tek listede, "Düzelt" ile kg ve tekrar değiştirilir, "Atlandı" durumu görünür.

**spor-C-bildirim.html** (spor C, 1a ve 1b)
- Kilit ekranı kartı: "Dinlenme bitti", sıradaki set, "Yaptım" ve "Atla".
- "Yaptım" yalnızca mevcut ağırlık ve tekrarı yazar; ağırlık değişikliği uygulama içinde yapılır.
- Live Activity bu sürümde yok; sonraki sürüm.

**diyet-yeni-C-v2.html** (diyet C)
- "Öğün tabağı" başlığı kaldırıldı; üstte haftanın günleri.
- Protein, yağ, karbonhidrat yüzde ve gramları alt alta; tabak 118 px, kutu içinde.
- Hedef bandı ve tabak tek kutuda; bandın altındaki açıklama silindi.
- Kalan kalori büyük; aşım nötr metin ("Hedefin 120 kcal üzerinde", textDim, kırmızı yok).
- Bugünün menüsü tek ekranda. "Bu güne özel değişiklik" ve "Haftalık menü düzenle" ayrı düğmeler. "Öğün ekle" bugüne öğün ekler. "Fotoğrafla ekle" tahmini kalori ile öğüne yazar; tahmin satırlar "tahmini" işaretli.

### Açık noktalar

- Dinlenme varsayılanı 90 sn: `knowledge/antrenman.md` dinlenme süresi içermiyor; spor alanı uzmanı onayı gerekir.
- "Kilo gir" ifadesi: psikoloji raporu (3.3) "gir" yerine "Kilo ekle" öneriyor; kullanıcının istediği "Kilo gir" yazıldı, karar ürün sahibinde.
- Antrenman halkası: "✓ / —" ifadesi "✓ yapıldı / — yapılmadı" olarak yazıldı.
- Tarih düzeltmesi: 5 Kasım 2026 Perşembe. Eski `ana-yeni-*.html` ve `diyet-yeni-*.html` dosyalarında "Çarşamba" yazıyor; yeni dosyalarda düzeltildi.
- Tarayıcı taşma testi (375 px) bu ortamda yapılamadı; yerleşim statik kontrolle hazırlandı.

## Kurulum v3 (2026-11-05)

Kurulum ekranları için yeni taslaklar. Renkler Palet A (Sakin Teal), koyu ve açık; tüm değerler CSS değişkeninde, her dosyada `.frame.dark` ve `.frame.light` içinde. Kalori, gram, kilo ve dinlenme değerleri örnektir. Hiçbir dosya uygulamaya kurulmadı; animasyon yazılmadı.

| Dosya | Özet | En önemli üç değişiklik |
|---|---|---|
| `spor-kurulum-v3.html` | Giriş (Önerilenle başla / Kendim ayarlayayım), dört adım (seviye, hedef, gün, yer), özet. Yatay kaydırmalı; yan noktalar ilerlemeyi gösterir. | 1. Tek dokunuşla önerilen program. 2. Her adımda tek karar, seçenek en fazla 5. 3. Bölünme ve sakatlık özette "Ayrıntılar" altında. |
| `diyet-kurulum-v3.html` | Hedef onayı (rakam yok), hedef ayrıntısı, öğün, yemeyeceğin, özet. Makrolar "Ayrıntı" ile açılır. | 1. İlk ekranda kalori ve makro rakamı yok. 2. 1000 kcal altı girişte "Emin misin?" uyarısı; engel yok. 3. Alerji ve sevmediğim ayrı gruplar; 1–2 öğün "Başka sayı" altında. |
| `spor-C-v3.html` | Odak (tek ana bilgi), dinlenme şeridi (set bitince), bugünkü setler (toplu giriş). | 1. Blok yolu ve program ayrıntısı kapalı bir "Ayrıntılar" altında. 2. Dinlenme varsayılanı 60 sn, 30–300 sn, adım −10/−5/+5/+10. 3. Kilit ekranı kartı (`spor-C-bildirim.html`) değiştirilmedi. |
| `kurulum-kaydet-onay.html` | Spor ve diyet için kaydetmeden önce onay (mevcut ve yeni karşılaştırması) ve kaydettikten sonra tek geri alma. | 1. Üzerine yazma yalnızca mevcut veri varsa onaylanır. 2. Geri alma bir kez, süre örnek 24 saat. 3. Bu güne özel menü değişikliklerinin yeniden kurulduğu açıkça yazılı. |

### Açık karar noktaları

1. **Kalori alt sınırı:** tasarımda uyarı eşiği 1000 kcal (koordinatör kararı). `knowledge/beslenme.md` §3 taban olarak 1200 kcal yazıyor. Bu çelişki diyetisyen teyidi bekliyor; tasarım sabit bir "önerilen" değer göstermez.
2. **Bodypart gün sayısı:** `bodyPart` kodda 4 gün, `antrenman.md` §3 bro için 5–6 gün diyor. Gün seçiminde varsayılan kesinleşmedi; tasarımda "önerilen" etiketi var, kesin sayı yazılmadı. Tüm vücut 5 gün fallback'i de kararı bekliyor.
3. **Swipe kullanımı:** kaydırmalı geçiş kullanılacak (koordinatör kararı); kullanıcı test edecek. Kenar geri hareketiyle çakışma ve klavye davranışı yalnızca cihazda doğrulanır.
4. **Dinlenme varsayılanı:** 60 sn (koordinatör kararı). Spor alanı uzman onayı kaydı yok; titreşim varsayılanı ürün kararı.
5. **Alerjen kapsamı:** yumurta, soya ve kabuklu deniz ürünü kategorileri yok; `foods.ts` işaretlemesi ve `beslenme.md` §7 gerekir.
6. **Geri alma süresi ve kapsamı:** 24 saat örnektir; program mı, menü mü, yoksa set kayıtları da dahil mi kararı bekliyor. Set kayıtlarının korunması bir tasarım önerisidir, kod doğrulanmadı.

### Öğe sayımı

Her ekranda en fazla 5 karar öğesi (seçenek, çip, satır veya kontrol grubu). Geri, Devam ve yan ilerleme noktaları gezinti sayılır.

## Kurulum v4 (2026-11-05)

Kullanıcı geri bildirimi (A–G) uygulandı. Renkler Palet A (Sakin Teal), koyu ve açık. Kalori, gram, set ve dinlenme değerleri örnektir. Hiçbir dosya uygulamaya kurulmadı; animasyon yazılmadı. Kalori ölçeği için üç ek belirteç eklendi: gri ölçek (`--scale`), koyu yeşil önerilen bölge (`--zone`), beyaz nokta (`--dot`). Kontrast: metin 15:1'in üstünde, ölçek ve bölge sınırı 3:1'in üstünde.

| Dosya | Özet | En önemli üç değişiklik |
|---|---|---|
| `spor-kurulum-v4.html` | Giriş (varsayılanla başla / kendim ayarlayayım), 5 adım (düzey, hedef, gün, yer, aktivite), özet. | 1. Yer kaynak odaklı ("Salon ekipmanı var", "Birkaç ekipmanım var", "Ekipmansız (vücut ağırlığı)") ve önceden seçili değil. 2. Yeni "Yaptığın aktiviteler" adımı, en fazla 5 seçenek; kapsam kararı bekliyor. 3. Program türü etiketi gün sayısına göre ("Üst ve alt vücut, dönüşümlü · haftada 4 gün"); düzey davranış sorusu ve "Bilmiyorum, öner". |
| `diyet-kurulum-v4.html` | Hedef onayı, kalori (girdiye bağlı çubuk), öğün, alerji, tercih ve serbest metin, Mini onayı, özet. | 1. Kalori çubuğu ve durum metni girdiye bağlı; "Emin misin?" yalnızca 1000 kcal altında, "Evet" / "Geri dön". 2. Öğün 1, 2, 3, 4 tek seçim; "Başka sayı" kaldırıldı; 4 "varsayılan" etiketiyle. 3. "Menünde olmasını istemediklerin" serbest metin; her madde Mini onayından geçer, eşleşmeyen madde kaydedilmez. Alerji ayrı, yapısal ve "Tıbbi güvence değildir" notlu. |
| `kurulum-kaydet-onay-v4.html` | Spor ve diyet için kaydetmeden önce onay; kaydettikten sonra tek geri alma. | 1. "Üst/alt" ve "Dengeli" yerine olgusal fark (eski → yeni); eski etiket kayıtlı değilse "etiket kayıtlı değil" yazılır. 2. Spor onayında hafta şeridi (antrenman günleri ve hareket sayısı; set sayısı yok). 3. Geri alma örnek 24 saat, "süre karar bekliyor" işaretli. |
| `spor-hareket-duzenle-v4.html` | Gün listesi; "Değiştir", "×", "Hareket ekle"; filtrelenmiş havuz. Özetten açılır. | 1. Havuz yalnızca yer ve seviye filtresinden geçen hareketleri gösterir; serbest ad yazılamaz. 2. Hacim ve set sayısı yok; kas grubu boşalırsa nötr uyarı, engel yok. 3. Boş gün kuralı karar bekliyor. |
| `spor-C-v4-etkilesimli.html` | Tıklanabilir taslak, 375 px, koyu ve açık. Dış bağımlılık yok. | 1. Tek ana bilgi: hareket, set ve hedef; sete dokunmak tamamlar. 2. Dinlenme 60 sn; −10 / −5 / +5 / +10; Başlat ve Durdur; bitince "Sıradaki set için hazır", kırmızı yok. 3. Sonraki set ve hareket geçişi; "Hareketleri düzenle" bağlantısı; kayıt yazılmaz. |

Not: Spor kurulumunda da "önerilen" yerine "varsayılan" kullanıldı (diyetle tutarlı). Çiplerdeki değerler örnektir.

### Açık karar noktaları (v4)

1. **Alerjen kategorileri** (yumurta, soya, kabuklu deniz ürünü, susam): ekranda "kategori listesi karar bekliyor". `foods.ts` işaretlemesi ve `beslenme.md` §7 gerekir. Diyetisyen.
2. **Kalori uyarı eşiği**: tasarımda 1000 kcal, `beslenme.md` §3 taban 1200 kcal. Diyetisyen teyidi.
3. **Öğün varsayılanı (4)** ve "varsayılan" etiketinin kalkacağı onay: diyetisyen.
4. **Serbest metnin Mini'ye gönderilmesi**, saklama süresi ve "tıbbi güvence değildir" metni: gizlilik onayı ve diyetisyen.
5. **Dış mekan aktiviteleri**: programa girip girmeyeceği, süre ve kapsam. Ekranda "kapsam kararı bekliyor".
6. **Gün sayısı → program türü eşlemesi** ve 5–6 gün etiketi (`antrenman.md` §3 ile `bodyPart` 4 gün çelişkisi). Karar bekliyor.
7. **Düzey cevabı → düzey eşlemesi**: antrenör onayı.
8. **Hacim ve set sınırı**: `antrenman.md` §6 tanımsız. Uyarılar sayı kullanmıyor.
9. **Boş gün kuralı** ve "kas grubu 0 hareket" uyarısının eşiği: spor alanı uzmanı.
10. **Geri alma süresi (24 saat örnek) ve kapsamı** (program mı, menü mü, set kayıtları mı): karar bekliyor.
11. **Dinlenme varsayılanı** 60 sn, aralık 30–300 sn, titreşim: spor alanı onayı.
12. **Havuz filtresi** (Fikir 1 düzeltmesi) uygulanmadan ekran gerçek veriyle çalışmaz; bu bir tasarımdır.

## Kurulum v5 (2026-11-05)

Kullanıcı kararları uygulandı. Palet A (Sakin Teal), koyu ve açık; renkler CSS token. Kalori çubuğunda kırmızı ve yeşil yok. Değerler örnektir. Hiçbir dosya uygulamaya kurulmadı; animasyon yazılmadı.

| Dosya | Özet | En önemli üç değişiklik |
|---|---|---|
| `spor-kurulum-v5.html` | Hedef sorusu ilk ekran; program yolu (gün 1–7, düzey, ekipman en sonda); serbest spor yolu (aktivite, isteğe bağlı saat ya da süre, tahmini harcama); özet. | 1. İlk soru "Nasıl bir spor programı istiyorsun?"; ekipman en sonda, kaynak odaklı adlarla. 2. Serbest spor ayrı yol; süre ve saat isteğe bağlı, boşsa 60 dk; kalori "tahmini" etiketiyle, boy ve yaş istenmez. 3. Program türü gün sayısına göre, "Antrenör onayı bekliyor" işaretiyle. |
| `diyet-kurulum-v5.html` | Hedef, kalori (8 px, üç bölge), uyarı, öğün (1–4, varsayılan 3), alerji (yapısal), tercih (Mini metni), Mini onayı, özet. | 1. Kalori çubuğu mavi / teal / ocher; her bölgenin metin etiketi var; ortadaki çizgi ve gri ölçek yok; "1000" eksen etiketi gerçek konumunda. 2. Yalnızca tercih metni Mini'ye gider; maddeler varsayılan onaysız gelir, her birini sen onaylarsın. 3. Aydınlatma metni; boş özet satırı "Belirtilmedi (güvence değildir)". |
| `kurulum-kaydet-onay-v5.html` | Spor ve diyet için kaydetmeden önce onay; kaydettikten sonra tek geri alma. | 1. Geri alma bir sonraki kayda kadar (öneri); 24 saat sayacı kalktı. 2. Set ve öğün kayıtları geri alma kapsamı dışında. 3. Spor onayında program türü "Antrenör onayı bekliyor" işaretli. |
| `spor-hareket-duzenle-v5.html` | v4 içeriği aynen; yalnızca sürüm etiketi ve özete dönüş bağlantısı v5'e gider. | 1. Boş gün kuralı karar bekliyor. 2. Havuz filtresi v4 ile aynı. 3. Özete dönüş `spor-kurulum-v5.html`. |
| `spor-C-v5-etkilesimli.html` | v4 etkileşimli taslak; yalnızca "Hareketleri düzenle" bağlantısı v5 ekranına gider. | 1. Dinlenme 60 sn, −10 / −5 / +5 / +10 aynı. 2. Kayıt yazılmaz. 3. Bağlantı `spor-hareket-duzenle-v5.html`. |

Mini onayı ve alerji ayrımı: alerji sorusu yapısal seçimdir ve Mini'ye gitmez; Mini'ye yalnızca "Beslenme tercihin" serbest metin kutusu gönderilir. Metin boşsa "yok" sayılır ve devam edilir. Mini eşlemesi tasarımda örnektir, gerçek yanıt değildir.

### Karar bekleyenler (v5)

1. **Antrenör onayı:** gün → program eşlemesi (1 ve 7 gün dahil), 5–6 gün etiketi ve bölünme (`bodyPart` 4 gün ile `antrenman.md` §3 çelişkisi).
2. **Antrenör onayı:** düzey eşlemesi ("birkaç aydır düzenli" dahil).
3. **Antrenör onayı:** hacim sınırı (haftalık kas grubu min ve maks set). Uyarılar sayı kullanmıyor.
4. **Diyetisyen:** kalori uyarı eşiği 1000 ya da 1200 kcal. Tasarım 1000 kullanır.
5. **Diyetisyen:** alerjen kategorileri (yumurta, soya, kabuklu deniz ürünü, susam).
6. **Diyetisyen:** tahmini harcama için MET değerleri. Spor taslağındaki oranlar örnektir.
7. **Gizlilik:** Mini'ye metin gönderimi için sağlayıcı adı ve saklama süresi. Aydınlatma metni bu karara bağlı.
8. **Ürün:** geri alma süresi (öneri: bir sonraki kayda kadar) ve kapsamı (program ve menü; set kayıtları dışarıda).
9. **Ürün:** serbest spor aktivite kaydının nereye yazılacağı.
10. **Spor alanı:** dinlenme varsayılanı 60 sn ve boş gün kuralı.

## Spor ekranı taslağı — Yön 3 Hibrit, Aşama 1 (2026-11-08)

Kaynak: `docs/inovasyon/spor-ekran-fikir-2026-11-08.md`. Tek dosya, dört sekme, koyu/açık tema düğmesi. Sayılar yer tutucu.

| Dosya | Özet |
|---|---|
| `spor-taslak-2026-11-08.html` | Bugün (boş), Bugün (dolu), Kayıt alt sayfası, Mini'ye sor. Aşama 2 bölümleri (ilerleme, adımlar, kalori, ağrı check-in, Bana kur, gün kaydırma) soluk ve "sonraki aşama" etiketli. |

Açık sorular: zorluk üçlüsünde varsayılan seçim olacak mı; boş durumda "Bana kur" Aşama 2'ye kalınca birincil düğme kurulum ekranı mı; hafta hedefi (Y) programsız kullanıcıda nereden gelir; Mini kayıtta her zaman onay kartı mı yoksa doğrudan kayıt + geri al mı.

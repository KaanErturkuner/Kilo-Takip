# Diyet ekranı: hareket spesifikasyonu

Tarih: 2026-11-05. Girdi: `docs/inovasyon/tasarim/diyet-yeni-A.html`, `diyet-yeni-B.html`, `diyet-yeni-C.html`, `README.md` (Yeni ekran tasarımları, Diyet), `docs/inovasyon/psikoloji-spor-diyet-ana-2026-11-05.md` (D1–D7, T3, T9, T10, T14), `src/components/ui.tsx` (`useSmoothValue`, `AnimatedBar`).

Kanıt sınırı: Bu bir tasarım önerisidir. Hareketin yeme davranışına, kayda ya da kiloya etkisi bilinmiyor; etki için A/B testi ve klinik danışman görüşü gerekir. Bu rapor tıbbi bir değerlendirme değildir. Süre ve easing değerleri genel arayüz pratiğinden ve depo kurallarından alındı; kullanıcıyla test edilmedi. Yeme bozukluğu riskine dair psikoloji raporundaki bulgular (T3, T9, T10) hareket kararlarının gerekçesidir; hareketin bu riski azalttığı kanıtlanmış değildir.

Palet seçilmedi. Spec renk değerine bağlı değil; anlam renkle değil metin, şekil ve konumla taşınır.

Temel ilke: kalori eksiye geçtiğinde, hedef aşıldığında ya da öğün atlandığında hareket nötr kalır. Kırmızı, sallanma, uyarı simgesi, üstü çizili metin ve "ceza" çerçevesi yok.

## 1. Ortak kurallar

- Süre: mikro etkileşim 120–220 ms, geçiş 250–350 ms. Döngü yok: nefes alan vurgu, yanıp sönen öğün, dönen yükleme göstergesi yok.
- Easing: `ease-out` tek tip (RN: `Easing.out(Easing.cubic)`). Overshoot ve `Easing.back` yok.
- Sallanma, titreşim, konfeti ve ödül animasyonu yok.
- Giriş (S1) ve açılışta değer çubukları: ekran ilk açıldığında bir kez; ilk çizimde sayılar ve çubuklar son değerde durur (`useSmoothValue` ile aynı kalıp).
- Atlama: değer değişmediyse, uygulama arka plandaysa, hareketi azalt açıksa, kalori gizleme modu açıksa (bkz. S16).

## 2. Hareket tablosu

| No | Öğe | Tetikleyici | Ne olur | Süre | Easing | Hareketi azalt | RN uygulaması |
|---|---|---|---|---|---|---|---|
| D1 | Giriş: kalan kalori kartı, öğün kartları | Ekran ilk açılışı (oturumda bir kez) | Opaklık 0→1, dikey kayma 8→0 px; kartlar 40 ms aralıkla, en fazla 3 kart | 280 ms (kart başına), toplam ≤ 360 ms | ease-out | Anlık | `Animated` opaklık + transform, native açık |
| D2 | Kalan kalori sayacı (A, B, C) | Öğün işaretleme, gün değişimi, veri gelişi | Sayı önceki değerden yenisine sayılır | 300 ms | ease-out | Anlık | JS (metin), native kapalı; `useSmoothNumber` süresi 420 → 300 ms |
| D3 | Kalori çubuğu (A) | D2 ile aynı | Genişlik (scaleX, sol köken) | 300 ms | ease-out | Anlık | `scaleX`, native açık |
| D4 | Yedim / Atladım seçimi | Dokunma | Düğme zemini ve kenarlığı 0→seçili; seçili metin ağırlığı aynı kalır (kayma yok) | 180 ms | ease-out | Anlık | Arka plan rengi `Animated` yerine iki katmanın opaklığı (native açık) |
| D5 | Atlanan öğünün durum metni | "Atladım" seçilince | Durum metni "işaretsiz" ya da "atlandı" olarak 0→1 opaklık; üstü çizgi yok | 200 ms | ease-out | Anlık | Metin opaklığı, native açık |
| D6 | Makro çubukları (protein, karbonhidrat, yağ) | Öğün işaretleme | scaleX; hedef aşılırsa çubuk tam dolu kalır, etiket "+12 g" gibi nötr yazılır, renk değişmez | 250 ms | ease-out | Anlık | `scaleX`, native açık |
| D7 | Kalori halkası (B) | D2 ile aynı | Yay uzunluğu eski değerden yeniye; aşımda halka tam dolu kalır, metin nötr | 300 ms | ease-out | Anlık | `react-native-svg` + `Animated` (JS, native kapalı; mevcut paket) |
| D8 | Haftalık çubuklar (B) | Veri değişimi (ilk açılışta yok) | Çubuk başına scaleX; 7 çubuk 20 ms aralıkla | 250 ms (çubuk), toplam ≤ 370 ms | ease-out | Anlık | `scaleX`, native açık |
| D9 | Öğün açılır / kapanır (B) | Öğün başlığına dokunma | Gövde yüksekliği 0 ↔ içerik | 250 ms | ease-out | Anlık | RN yerleşik `LayoutAnimation` (yeni paket yok); Android'de cihazda doğrulanmalı |
| D10 | Tabak dilimi (C) | Öğün değişince | Dilim yayı eski açıdan yeni açıya | 300 ms | ease-out | Anlık | `react-native-svg` + `Animated` (JS) |
| D11 | Hedef bandında "şu an" işareti (C) | Ekran odağa gelince ya da kullanıcı yenileyince | İşaret yeni konuma kayar. Dakikalık zamanlayıcı yok, sürekli kayma yok | 300 ms | ease-out | Anlık | `Animated` translateX, native açık |
| D12 | Öğün durum kutuları (C) | Durum değişimi | Kutu dolgusu 0→1 | 180 ms | ease-out | Anlık | Opaklık, native açık |
| D13 | Gün değiştirme (‹ ›) | Düğme | Eski içerik kayar ve solar; yön geriye ya da ileriye göre değişir | 250 ms | ease-out | Anlık | Opaklık + translateX, native açık |
| D14 | Kalori aşımı (kalan eksiye geçti) | Öğün işaretleme ile hedef aşılınca | Sayı 0'a kadar sayılır (D2, 300 ms). Ardından etiket "hedefin üstünde X kcal" olarak 0→1 opaklıkla değişir. Çubuk ve halka tam dolu kalır; renk, uyarı simgesi, sallanma yok | 300 ms + 200 ms etiket | ease-out | Anlık | D2 ve metin opaklığı |
| D15 | Yedim tek dokunuş kaydı | Dokunma | Basış ölçeği 1→0,98 (geri 160 ms), sonra D4 | Basış 120 ms, durum 180 ms | ease-out | Ölçek yok, anlık | Pressable + native ölçek |
| D16 | Kayıt onayı (isteğe bağlı kısa bildirim) | Kayıt başarılı | Bildirim 8 px aşağıdan 0→1 opaklık; 2,5 sn sonra kaybolur. Ses yok | 220 ms (giriş), 200 ms (çıkış) | ease-out | Anlık | Native açık |
| D17 | Yükleme (iskelet) | Veri bekleniyor | İskelet sabit, döngüsüz. Veri gelince içerik 0→1 opaklık | 250 ms | ease-out | Anlık | Native açık |
| D18 | Boş durum (gün için öğün yok) | Ekran | Metin ve "Öğün ekle" düğmesi D1 ile girer | 280 ms | ease-out | Anlık | Native açık |
| D19 | Kayıt hatası | Kayıt başarısız | Hareket yok. Metin nötr: "Kaydedilemedi, tekrar dene" ve düğme | 0 ms | — | — | — |

## 3. Değer değişimi

- Kalan kalori (D2): hedef ile alınan toplamın farkıdır. Hedef aşıldığında sayı 0'da durur ve etiket D14'e geçer. Eksi işaret kullanılmaz (psikoloji raporu D1).
- Makrolar (D6): hedef aşılsa bile çubuk tam dolu kalır, etiket nötr fark yazar. Renk değişimi yok (D4 raporu).
- Halka (D7) ve tabak (D10): değer aşımında tam dolu kalır; tabak yüzdeleri öğünün gram değerinden türetilir, hesap doğrulanmadı (README açık nokta).
- Hedef bandı (D11): yeni bir kavramdır. Kullanıcıya açıklama metni gerekir; hareket açıklamaya bağlı değildir.
- Kalori gizleme (D5 önerisi, S16): kullanıcı sayıları gizlerse D2, D3, D7 ve D14 devre dışı kalır; yerine öğün işaretleri (D4, D12) ve protein çubuğu (D6) kalır.

## 4. Geri bildirim

- Öğün işaretleme (D4, D12, D15): kısa, durum değişimi kadar. Kutlama yok.
- Atlama (D5): metin değişimi. Üstü çizgi, uyarı rengi ve yargı dili yok.
- Hedef aşımı (D14): yalnızca sayı ve nötr etiket.
- Kayıt onayı (D16): isteğe bağlı; tek ve kısa.

## 5. Yükleme, boş durum ve gün değişimi

- Yükleme (D17): iskelet sabit. Döner gösterge yok.
- Boş durum (D18): giriş D1 kalıbıyla tek sefer.
- Gün değişimi (D13): içerik ve sayılar aynı anda değişir; sayılar D2 ile 300 ms sayar. Hızlı art arda geçişte son seçilen gün animasyonu kazanır, eski animasyon iptal edilir.

## 6. Hareketi azalt (reduced motion)

- Sistem ayarı açıksa: D1–D17'nin tümü anlık. Sayılar son değere atlar, çubuklar ve halka son konumda durur, öğün gövdesi anında açılır/kapanır.
- Bilgi hareketsiz de okunur: sayı, etiket, metin ve dolgu durumu. Hareket kaybolunca bilgi kaybolmaz.
- RN: `AccessibilityInfo.isReduceMotionEnabled()` ve `reduceMotionChanged` dinleyicisi. Web önizlemesi: `@media (prefers-reduced-motion: reduce)`.
- Mevcut kodda bu kontrol yok (arama sonucu 0). `useSmoothValue` (`ui.tsx`, 420 ms) her zaman animasyon yapar. Yeni hook eklenmeli; yeni paket gerekmez.

## 7. Tetikleyiciler (özet)

- Kullanıcı eylemi: Yedim/Atladım, gün değişimi, öğün açılır/kapanır, kayıt.
- Veri gelişi: sunucudan ya da yerel depodan değer değişimi; değer aynıysa yok.
- Ekran durumu: ilk açılış (D1), odağa gelme (D11), boş durum (D18), yükleme (D17).
- Atlama: değer aynıysa; hareketi azalt açıksa; kalori gizleme açıksa (D2, D3, D7, D14 için).

## 8. Süre ve easing özeti

- Mikro (120–220 ms): D4, D5, D12, D15 basış, D16 giriş ve çıkış (200–220 ms), D14 etiket (200 ms).
- Geçiş (250–350 ms): D1, D2, D3, D6, D7, D8, D9, D10, D11, D13, D17, D18.
- Döngü: yok.
- Easing: `ease-out`. Overshoot yok.
- Mevcut sapma (referans): `useSmoothNumber` ve `useSmoothValue` 420 ms; 350 ms üst sınırı aşıyor. Bu spec'te 300 ms önerilir.

## 9. React Native uygulanabilirliği

- Tüm hareketler RN `Animated` ve yerleşik `LayoutAnimation` ile yapılabilir. `react-native-reanimated` `package.json`'da yok ve eklenmez.
- Native sürücü açık: opaklık, transform, `scaleX` (D3, D6, D8, D12, D13, D16, D17).
- Native sürücü kapalı: sayı metni (D2), `react-native-svg` yay animasyonu (D7, D10).
- D9 (`LayoutAnimation`): yeni mimaride Android'de cihazda doğrulanmalı. Doğrulanmazsa öğün gövdesi anlık açılır; bu hareket kaybı değildir.
- Yeni native paket: gerekmiyor. Dokunsal geri bildirim (titreşim) önerilmiyor; eklenirse `expo-haptics` gerekir ve yeni native build ister (`CLAUDE.md` OTA kısıtı).
- Ekran bildirimi (D16) yerel bildirim değildir; uygulama içi bir bileşendir.

## 10. Tasarımcıya bırakılanlar

- D5 metninin tonu: "işaretsiz" ya da "atlandı". Psikoloji raporundaki D2 önerisine göre gün toplamı "planlanan X kcal" olarak yazılır; bu metin tasarımcının kararıdır.
- D14 etiketinin tam metni ("hedefin üstünde X kcal"). Bu spec yalnızca yapısını tanımlar.
- Kalori gizleme seçeneğinin yeri ve varsayılan değeri (D5 önerisi): insan kararı; klinik danışman görüşü şart.
- Tabak (C) ve hedef bandı (C) için kullanıcıya açıklama metni.

## 11. Önizleme

`docs/inovasyon/tasarim/animasyon/diyet-hareket.html`: giriş, kalan kalori sayacı (hedefin altı ve üstü), makro çubukları, Yedim/Atladım seçimi, gün değişimi, tabak dilimi ve kalori gizleme modu için örnekler. "Tekrar oynat" düğmeleri ve "Hareketi azalt" anahtarı içerir. Renkler gösterim içindir.

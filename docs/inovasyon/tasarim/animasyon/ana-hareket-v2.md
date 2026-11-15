# Ana ekran: hareket spesifikasyonu v2

Tarih: 2026-11-05. Girdi: `docs/inovasyon/tasarim/ana-yeni-A-v2.html`, `kilo-giris-C.html`, `ana-yeni-C-v2.html`, `README.md` (Revizyon v2, ana ekran ve kilo maddeleri), `docs/inovasyon/psikoloji-karar-2026-11-05.md` (3.3 kilo girişi, H1–H7, K8), `docs/inovasyon/tasarim/animasyon/ana-hareket.md` (v1, korunuyor), `src/components/BadgeToast.tsx`, `src/components/BottleGauge.tsx`, `src/components/ui.tsx`, `package.json`.

Kanıt sınırı: Bu bir tasarım önerisidir. Hareketin geri dönüşe, alışkanlığa ya da kilo değişimine etkisi bilinmiyor; etki için A/B testi gerekir. Günlük kilo değeri su, glikojen ve tuz ile dalgalanır (K8); grafik hareketi bu dalgalanmayı bir yargı gibi göstermemelidir.

Kapsam: sıradaki kart (N), su bardakları (W), kilo kartı ve kilo giriş ekranı (K), rozet bildirimi (B), hızlı öğün kamerası (C), yükleme ve boş durum (Y).

Önizleme: `docs/inovasyon/tasarim/animasyon/ana-hareket-v2.html`. Renkler gösterim içindir; palet seçilmedi.

## 1. Ortak kurallar

- Süre: mikro etkileşim 120–220 ms, geçiş 250–350 ms. Döngü yok: nabız atan kart, yanıp sönen rozet, dönen yükleme göstergesi yok.
- Easing: `ease-out` tek tip (RN: `Easing.out(Easing.cubic)`). Yaylanma yok; `Easing.back` kullanılmaz.
- Sallanma, konfeti, kutlama ve ses yok. Su hedefi ya da rozet için de yok.
- Giriş: ana ekran oturumda ilk açıldığında bir kez. Sekme dönüşünde tekrar yok.
- Atlama: değer aynıysa, uygulama arka plandaysa, hareketi azalt açıksa.

## 2. Hareket tablosu

| No | Öğe | Tetikleyici | Ne olur | Süre | Easing | Hareketi azalt | RN uygulaması |
|---|---|---|---|---|---|---|---|
| N1 | Giriş: sırada kartı, kilo ve su kutuları | Uygulama açılışı (oturumda bir kez) | Opaklık 0→1, dikey kayma 8→0 px; kutular 40 ms aralıkla | 280 ms (kutu başına), toplam ≤ 400 ms | ease-out | Anlık | `Animated` opaklık + transform, native açık |
| N2 | Sırada kartına dokunma, basış | Dokunma | Kart ölçeği 1→0,98 ve hafif vurgu; bırakınca 1 | Basış 120 ms, geri 160 ms | ease-out | Ölçek yok, vurgu kalır | `Pressable` + `Animated`, native açık |
| N3 | Sırada kartı: sonraki öğüne geçiş | N2'den sonra dokunma tamamlanınca | Eski içerik solar (120 ms); yeni içerik 16 px sağdan 0→1 opaklıkla yerine gelir (250 ms). Toplam ≤ 370 ms. Tüm öğünler bitince nötr metin: "Bugünkü öğünler tamam" | 120 + 250 ms | ease-out | Anlık | Opaklık ve translateX native açık |
| W1 | Su bardağı dolumu (250 ml adımı) | Boş bardağa dokunma | Bardağın içindeki sıvı alttan yukarı 100 %→0 translateY ile 250 ms'de dolar. Her dokunma tam bir 250 ml adımı ekler | 250 ms | ease-out | Anlık | Sıvı katmanı `translateY` native açık |
| W2 | Su bardağı boşalması | Son dolu bardağa dokunma | Sıvı aşağı kayar; 250 ml geri alınır | 200 ms | ease-out | Anlık | Aynı katman, native açık |
| W3 | Su toplamı ve bardak sayısı | W1 / W2 | Litre metni 160 ms'de yeni değere yazılır (yalnızca 1 adım değişir); "N bardak" metni anında | 160 ms | ease-out | Anlık | Metin JS |
| K1 | Kilo kartı basışı | Dokunma | Kart ölçeği 1→0,98; bırakınca 1 | 120 ms basış, 160 ms geri | ease-out | Ölçek yok | Native açık |
| K2 | Kilo giriş ekranı açılışı | K1 sonrası | Ekran sağdan 100 %→0 ile kayar (ileri geçiş) | 300 ms | ease-out | Anlık | Gezinme geçişi (mevcut navigasyon), süre ayarlanır; yeni paket yok |
| K3 | Kilo kartı sayacı | Yeni kilo kaydı | Sayı önceki değerden yenisine sayılır; fark metni ve ok nötr renkte, renk kullanılmaz | 300 ms | ease-out | Anlık | Metin JS; `useSmoothNumber` süresi 300 ms |
| K4 | Yeni kilo noktası kesikli halka | "Kilo ekle" sonrası | Kesikli halka 0,8→1 ölçek ve 0→1 opaklıkla belirir; kesikli desen hareket etmez (dash kayması yok) | 220 ms | ease-out | Anlık | `react-native-svg` (`15.16.0`, kurulu); JS |
| K5 | Haftalık trend çizgisi | K4'ten sonra | Çizgi soldan sağa yeniden çizilir (sadece yeni kayıtta); en son parça uzar | 300 ms | ease-out | Anlık, çizgi tam görünür | `react-native-svg` `strokeDashoffset`, JS |
| K6 | İlk açılışta trend çizgisi | Kilo ekranı ilk açılışı | Çizgi bir kez çizilir; sonra değişmez | 300 ms | ease-out | Anlık | Aynı, JS |
| K7 | Hedefe kalan kilo (A kutusu) | Kilo değişimi | K3 ile aynı kural | 300 ms | ease-out | Anlık | Metin JS |
| B1 | Rozet bildirimi belirmesi | Rozet kazanılınca | Kart 8 px aşağıdan 0→1 opaklık; yaylanma yok | 280 ms | ease-out | Anlık | `Animated` opaklık + transform, native açık |
| B2 | Rozet görselinin yerine oturması | B1 ile aynı anda | Görsel tek geçişte: ölçek 0,96→1,03 (200 ms), sonra 1,03→1,00 (100 ms). Monoton iki parça, sekme yok; tek sefer, döngü yok | 300 ms | ease-out (her parça) | Görsel anında 1,00 | `Animated` scale, native açık |
| B3 | Rozet bildirimi kapanması | 3 sn sonra ya da kapatma | Kart 8 px aşağıya, 1→0 opaklık | 200 ms | ease-out | Anlık | Native açık |
| B4 | Rozet sayacı | Yeni rozet | "12 / 40" sayısı sayılır | 160 ms | ease-out | Anlık | Metin JS |
| C1 | Hızlı öğün kamerası açılışı | Kamera simgesine dokunma | Fotoğraf ekranı alttan 100 %→0 ile modal olarak açılır | 300 ms | ease-out | Anlık | Modal gezinme geçişi, süre ayarlanır; yeni paket yok |
| C2 | Deklanşör | Fotoğraf çekme | Yalnızca basış ölçeği 1→0,98 (120 ms); flaş ve parlama yok | 120 ms | ease-out | Ölçek yok | Native açık |
| C3 | Kamera ekranı kapanışı | "Kapat" ya da geri | Ekran alttan aşağı kayar | 250 ms | ease-out | Anlık | Modal kapanış, native gezinme |
| C4 | Tahmin bekleme (fotoğraf sonrası) | Fotoğraf gönderildi | Metin "Tahmin ediliyor" ve iskelet; döner gösterge yok | — | — | Aynı | Native açık |
| Y1 | Yükleme (iskelet) | Veri ya da eşitleme bekleniyor | İskelet sabit, döngüsüz. Veri gelince içerik 0→1 opaklık | 250 ms | ease-out | Anlık | Native açık |
| Y2 | Eşitleme metni | Eşitleme | Metin "Eşitleniyor" olarak sabit; dönen gösterge yok. Hata: nötr "Bağlantı yok, kayıtlar bu cihazda" | 200 ms (metin değişimi) | ease-out | Anlık | Metin, native açık |
| Y3 | Boş durum (bugün için kayıt yok) | Ekran | Metin ve düğme N1 kalıbıyla, tek seferlik | 280 ms | ease-out | Anlık | Native açık |

## 3. Değer değişimi

- Su (W1–W3): adım 250 ml'dir. Bardak sayısı 10 ile sınırlıdır (2,5 L, örnek). 10 bardak dolunca daha fazla bardak yoktur; hedef aşımı için ek bardak eklenmesi ürün kararıdır.
- Kilo (K3, K7): "dün 78,4 → 78,2" gibi nötr fark metni. Artış ve düşüş için renk kullanılmaz (psikoloji H1); ok yalnızca yön bilgisidir.
- Sırada kartı (N3): sıradaki öğün işaretlemeye ya da başka bir eyleme bağlıdır; animasyon yalnızca görüntü değişimini tanımlar, veri yazımını değil.
- Kilo eğilimi (K5, K6): haftalık trend çizgisi ana görünümdür; günlük nokta soluk kalır, yeni nokta kesikli halkayla belirir.

## 4. Geri bildirim

- Su (W1, W3): dolum ve sayı, en fazla 300 ms, tek hareket.
- Kilo (K3, K4, K5): yeni nokta ve çizgi, en fazla 520 ms (220 + 300) sıralı. Ses ve kutlama yok.
- Rozet (B1–B4): kart girişi ve sayaç. Konfeti, yaylanma ve sallanma yok.
- Hedef dolunca (su): yalnızca dolu durum, sallanma yok.

## 5. Yükleme, eşitleme ve boş durum

- Yükleme (Y1): iskelet sabit. Döner gösterge ve kayan parıltı yok.
- Eşitleme (Y2): metin değişir; gösterge yok. Hata nötr; kırmızı ya da uyarı simgesi yok.
- Boş durum (Y3): tek seferlik giriş. Su kutusu boşken de N1 kalıbıyla belirir.

## 6. Hareketi azalt (reduced motion)

- Sistem ayarı açıksa N1–N3, W1–W3, K1–K7, B1–B4, C1–C3 ve Y1–Y3 anlık geçer. Sayılar son değere atlar; sıvı son seviyede durur; çizgi tamamen çizili gelir; rozet görseli 1,00'da durur.
- Rozet bildirimi (B1–B3) yine de belirir ve bilgi metni olarak okunur; kapanma süresi 3 sn'dir. Ekran okuyucu kullanıcıları için kapatma düğmesi ya da daha uzun süre öneriliyor (tasarımcıya ve ürüne bırakıldı).
- Bilgi hareket olmadan okunur: sayı, metin ve dolgu durumu.
- RN: `AccessibilityInfo.isReduceMotionEnabled()` ve `reduceMotionChanged`. Web önizlemesi: `@media (prefers-reduced-motion: reduce)`. Mevcut kodda bu kontrol yok (arama sonucu 0). Yeni hook gerekir; yeni paket gerekmez.

## 7. Tetikleyiciler

- Kullanıcı eylemi: sırada kartı, su bardağı, kilo kartı ve "Kilo ekle", kamera simgesi, deklanşör, rozet kazanma.
- Veri gelişi: eşitleme sonucu değer değişimi; değer aynıysa yok.
- Ekran durumu: ilk açılış (N1, K6), boş durum (Y3), yükleme (Y1).
- Atlama: değer aynıysa; hareketi azalt açıksa; uygulama arka plandaysa.

## 8. Süre ve easing özeti

- Mikro (120–220 ms): N2, N3 (120), W2 (200), W3 (160), K1, B3 (200), B4 (160), C2 (120), C3 (250 kapanış geçişi), Y2 (200).
- Geçiş (250–350 ms): N1, N3 (250), W1 (250), K2 (300), K3 (300), K5 (300), B1 (280), B2 (300), C1 (300), Y1 (250), Y3 (280).
- K4 (220 ms) mikro aralığın üst sınırında.
- Döngü: yok. Easing: `ease-out`. Overshoot yok.
- Mevcut sapmalar (referans, düzeltilmesi önerilir):
  - `BadgeToast.tsx`: 520 ms ve `Easing.out(Easing.back(2))` (yaylanma). Bu spec 280 ms `ease-out` ve B2'deki tek geçişli görsel yerleşmesini önerir.
  - `BottleGauge.tsx`: su dolunca 900 ms sallanma ve konfeti (`party`). Bu spec'e göre kaldırılmalı. Ana ekranın su kutusu için de geçerli.
  - `useSmoothValue` ve `useSmoothNumber` (`ui.tsx`): 420 ms; 300 ms önerilir.

## 9. React Native uygulanabilirliği

- Tüm hareketler RN `Animated` ile yapılabilir; `react-native-svg` (`15.16.0`, kurulu) ile halka ve çizgi. `react-native-reanimated` `package.json`'da yok ve eklenmez.
- Native sürücü açık: opaklık, transform, `scaleX` (N1–N3, W1–W2 sıvı, B1–B3, C2, C3, Y1, Y3).
- Native sürücü kapalı: sayı metni (W3, K3, K7, B4), halka ve çizgi (K4, K5, K6; `strokeDashoffset`).
- Gezinme (K2, C1, C3): mevcut navigasyon kütüphanesinin geçiş süresi ayarıyla yapılır. Süre varsayılandan farklıysa navigator ayarıyla yapılır; yeni native paket gerekmez.
- Rozet bildirimi: `BadgeToast` yeniden yazılır; zamanlayıcı JS'te (`setTimeout`). Yerel bildirim değildir.
- Yeni native paket: gerekmiyor. Dokunsal geri bildirim (titreşim) ve yerel bildirim bu spec'te yok; eklenirse yeni native build gerekir (`CLAUDE.md` OTA kısıtı).

## 10. Tasarımcıya ve insan kararına bırakılanlar

- Hero: kilo mu, bugünün işleri mi (psikoloji H6). Varsayılan ürün ve klinik danışman kararı.
- BMI satırı: varsayılan gizli mi (psikoloji H2). Klinik danışman görüşü gerekir.
- Kilo giriş düğmesi metni: "Kilo gir" (v2 tasarımı) ya da "Kilo ekle" (psikoloji 3.3). Hareket metne bağlı değildir; karar ürün sahibine ait.
- Kilo kartı hatırlatma sıklığı (kapalı / haftalık / günlük, varsayılan haftalık): ürün ve klinik danışman kararı.
- Rozet ve tarif kartlarının görsel düzeni. Hareket yalnızca giriş, sayaç ve görsel yerleşmesini tanımlar.
- Rozet bildirimi süresi ve kapatma düğmesi: erişilebilirlik kararı.
- Haftalık ritim noktalarının anlamı: tamamlanan işler mi, planlanan günler mi. Hareket bunu değiştirmez.

## 11. Önizleme

`docs/inovasyon/tasarim/animasyon/ana-hareket-v2.html`: sırada kartı (basış ve geçiş), su bardakları (250 ml adım), kilo kartı ve kilo giriş ekranı (kesikli halka ve trend çizgisi), rozet bildirimi (belirme, görsel yerleşmesi, kapanma), hızlı öğün kamerası (alttan modal) ve yükleme. "Hareketi azalt (önizleme)" anahtarı içerir. Renkler gösterim içindir.

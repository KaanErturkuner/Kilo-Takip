# Ana ekran: hareket spesifikasyonu

Tarih: 2026-11-05. Girdi: `docs/inovasyon/tasarim/ana-yeni-A.html`, `ana-yeni-B.html`, `ana-yeni-C.html`, `README.md` (Yeni ekran tasarımları, Ana ekran), `docs/inovasyon/psikoloji-spor-diyet-ana-2026-11-05.md` (H1–H7, T3, T7, T11, T14, T16), `src/components/BottleGauge.tsx`, `src/components/BadgeToast.tsx`, `src/components/ui.tsx` (`useSmoothValue`, `AnimatedBar`).

Kanıt sınırı: Bu bir tasarım önerisidir. Hareketin geri dönüşe, alışkanlığa ya da kilo değişimine etkisi bilinmiyor; etki için A/B testi gerekir. H5 (günlük tek dokunuşlu ritim) için alışkanlık literatürü genel düzeyde (T7) desteklenir, uygulamaya özgü kanıt yoktur. Süre ve easing genel arayüz pratiği ve depo kurallarından alındı; kullanıcıyla test edilmedi.

Palet seçilmedi. Spec renk değerine bağlı değil; anlam renkle değil metin, şekil ve konumla taşınır. Kilo değişimi renkle yargılanmaz; yön ok ve metinle, renk nötr kalır (H1).

## 1. Ortak kurallar

- Süre: mikro etkileşim 120–220 ms, geçiş 250–350 ms. Döngü yok: nabız atan kart, yanıp sönen rozet, dönen yükleme göstergesi yok.
- Easing: `ease-out` tek tip (RN: `Easing.out(Easing.cubic)`). Overshoot yok; `Easing.back` kullanılmaz.
- Sallanma, konfeti ve kutlama yok. Su hedefi tamamlandığında da yok (bkz. A3).
- Tek seferlik giriş: ana ekran oturumda ilk açıldığında bir kez. Sekme dönüşlerinde tekrar yok.
- İlk çizimde değer animasyonu yok: sayılar ve halkalar son değerde durur. İstisna: kilo eğilim çizgisi, ilk açılışta bir kez çizilir (A9). Gerekçe: eğilimin yönü, çizgi çizilirken daha kolay okunur; bu bir değer yargısı değildir.
- Atlama: değer aynıysa, uygulama arka plandaysa, hareketi azalt açıksa.

## 2. Hareket tablosu

| No | Öğe | Tetikleyici | Ne olur | Süre | Easing | Hareketi azalt | RN uygulaması |
|---|---|---|---|---|---|---|---|
| A1 | Giriş: "sırada" kartı, hero, dört ölçüt kutusu | Uygulama açılışı (oturumda bir kez) | Opaklık 0→1, dikey kayma 8→0 px; kutular 40 ms aralıkla, en fazla 4 kutu | 280 ms (kutu başına), toplam ≤ 400 ms | ease-out | Anlık | `Animated` opaklık + transform, native açık |
| A2 | "Sırada" kartı içeriği | Sıradaki iş değişince (öğün işaretlenince, antrenman bitince) | Eski içerik solar, yeni içerik 0→1 | 200 ms | ease-out | Anlık | Opaklık, native açık |
| A3 | Su sayacı ve çubuğu (A, B) | "+200 ml" dokunma; geri alma | Sayı sayılır (160 ms adım); çubuk scaleX; hedefe ulaşınca yalnızca dolu çubuk ve "hedefe ulaşıldı" metni. Şişe sallanması ve konfeti yok | Sayı 160 ms, çubuk 300 ms | ease-out | Anlık | Çubuk `scaleX` native açık; sayı JS |
| A4 | Kilo sayacı (A, B) | Yeni kilo girişi | Sayı önceki değerden yenisine sayılır. Fark metni ve ok nötr renkte | 300 ms | ease-out | Anlık | JS (metin); `useSmoothNumber` süresi 300 ms'e çekilmeli |
| A5 | Kalan kalori (A tile, B) | Öğün işaretleme | Sayı 0'a kadar sayılır; hedef aşılırsa etiket "hedefin üstünde X kcal" olur (diyet D14 ile aynı). Renk ve sallanma yok | 300 ms + 200 ms etiket | ease-out | Anlık | JS + opaklık |
| A6 | "Bu hafta 2 / 4" sayacı (A) | Antrenman tamamlanınca | Sayı 160 ms sayar | 160 ms | ease-out | Anlık | JS (metin) |
| A7 | Üç halka (C: beslenme, su, antrenman) | Değer değişimi (ilk açılışta yok) | Yay uzunluğu eski değerden yeniye; tam dolu halka değişmez | 300 ms | ease-out | Anlık | `react-native-svg` + `Animated` (JS, mevcut paket) |
| A8 | Haftalık ritim noktaları (C) | Günlük iş tamamlanınca | Nokta dolar; 40 ms aralıkla. Bugünkü nokta sabit, yanıp sönmez | 180 ms | ease-out | Anlık | Opaklık + ölçek, native açık |
| A9 | Kilo eğilim çizgisi (B, C) | İlk açılış: bir kez çizilir. Yeni kayıt: çizgi yeniden çizilir | Çizgi soldan sağa; yeni nokta eklenince son parça uzar | 300 ms | ease-out | Anlık | `react-native-svg` `strokeDashoffset` (JS) |
| A10 | Hızlı kayıt düğmeleri (B, dört düğme) | Dokunma | Basış ölçeği 1→0,98 (geri 160 ms). Başarıda etiket "Eklendi" olur, 1,2 sn sonra eski etikete döner | Basış 120 ms, etiket 180 ms | ease-out | Ölçek yok, anlık | Pressable + `Animated`, native açık |
| A11 | Rozet bildirimi (BadgeToast) | Rozet kazanılınca | Kart 8 px aşağıdan 0→1 opaklık; yaylanma yok. Konfeti yok | 280 ms (giriş), 200 ms (çıkış) | ease-out | Anlık | Mevcut `BadgeToast.tsx`: 520 ms + `Easing.back(2)`, bu spec'e göre değişmeli |
| A12 | Rozet ve tarif kartları sayaçları (B) | Yeni rozet | "12 / 40" sayısı sayılır | 160 ms | ease-out | Anlık | JS |
| A13 | Yükleme (iskelet), eşitleme | Veri ya da eşitleme bekleniyor | İskelet sabit, döngüsüz. Veri gelince içerik 0→1 | 250 ms | ease-out | Anlık | Opaklık, native açık |
| A14 | Eşitleme metni | Eşitleme sürerken / bitince | Metin "Eşitleniyor" olarak sabit. Dönen gösterge yok. Hata: nötr metin "Bağlantı yok, kayıtlar bu cihazda" | 200 ms (metin değişimi) | ease-out | Anlık | Metin, native açık |
| A15 | Boş durum (bugün için kayıt yok) | Ekran | Metin ve düğme A1 kalıbıyla girer | 280 ms | ease-out | Anlık | Native açık |
| A16 | Hedefe kalan kilo (A tile) | Kilo değişimi | A4 ile aynı | 300 ms | ease-out | Anlık | JS |
| A17 | Ekran geçişi (ana → diyet/spor/ayarlar) | Gezinme | Platform gezinme geçişi kullanılır; özel süre ve sallanma yok | Platform varsayılanı | — | Platform | Mevcut navigasyon ayarı; yeni paket gerekmez |

## 3. Değer değişimi

- Su (A3): hedef 2,5 L (örnek). Dolu çubuk tek başına durum bilgisidir; hedef aşılırsa çubuk dolu kalır, metin nötr ("2,7 L, hedefin üstünde").
- Kilo (A4, A16): yeni kayıtta sayı ve fark değişir. Fark metni "dün 78,4 → 78,2" gibi nötr yazılır; artış ve düşüş için renk kullanılmaz (H1, T11). Ok yalnızca yön bilgisidir, dönme animasyonu yok.
- BMI satırı: varsayılan gizli önerisi (H2) insan kararıdır; hareket tanımı yoktur.
- Kalan kalori (A5): diyet spec'iyle aynı kural. Eksi işaret, kırmızı, uyarı yok.
- Hero seçimi (H6): kilo ya da bugünün işleri. Kullanıcı seçimi değişince A2 kalıbıyla içerik solar (200 ms).

## 4. Geri bildirim

- Su ekleme (A3): sayı ve çubuk, en fazla 300 ms, tek hareket.
- Hızlı kayıt (A10): basış ve etiket değişimi. Kutlama yok.
- Rozet (A11, A12): kart girişi ve sayaç. Rozet yaylanması, konfeti, sallanma yok.
- Hedef dolunca (su, halkalar): yalnızca dolu durum. Sallanma ve ses yok.

## 5. Yükleme, eşitleme ve boş durum

- Yükleme (A13): iskelet bloklar sabit. Döner gösterge ve kayan parıltı yok.
- Eşitleme (A14): metin değişir, gösterge yok. Hata durumu nötr; kırmızı ya da uyarı simgesi yok.
- Boş durum (A15): giriş A1 kalıbıyla tek seferlik.

## 6. Hareketi azalt (reduced motion)

- Sistem ayarı açıksa: A1–A16 anlık. Sayılar son değere atlar, çubuklar ve halkalar son konumda durur, kilo çizgisi tamamen çizili gelir.
- Bilgi hareketsiz okunur: sayı, metin, ok ve dolgu. Hareket kaybolunca bilgi kaybolmaz.
- RN: `AccessibilityInfo.isReduceMotionEnabled()` ve `reduceMotionChanged` dinleyicisi. Web önizlemesi: `@media (prefers-reduced-motion: reduce)`.
- Mevcut kodda bu kontrol yok (arama sonucu 0). `useSmoothValue` ve `BottleGauge` her zaman animasyon yapar. Yeni hook eklenmeli; yeni paket gerekmez.

## 7. Tetikleyiciler (özet)

- Kullanıcı eylemi: su ekleme, hızlı kayıt, öğün işaretleme, kilo girişi, antrenman tamamlama.
- Veri gelişi: eşitleme sonucu değer değişimi; değer aynıysa yok.
- Ekran durumu: ilk açılış (A1, A9, A13), sıradaki iş değişimi (A2), boş durum (A15).
- Atlama: değer aynıysa; hareketi azalt açıksa; uygulama arka plandaysa.

## 8. Süre ve easing özeti

- Mikro (120–220 ms): A6, A8, A10 basış ve etiket, A12, A14 metin.
- Geçiş (250–350 ms): A1, A2, A3 çubuk, A4, A5, A7, A9, A11 giriş, A13, A15, A16.
- Döngü: yok.
- Easing: `ease-out`. Overshoot yok.
- Mevcut sapmalar (referans, bu spec'te düzeltilmesi önerilir):
  - `BadgeToast.tsx`: 520 ms ve `Easing.back(2)` (yaylanma). 350 ms üst sınırını aşıyor ve overshoot içeriyor. 280 ms `ease-out` önerilir.
  - `BottleGauge.tsx`: su dolunca 900 ms doğrusal sallanma ve konfeti (`party`, 2,2 sn). Bu spec'e göre kaldırılmalı. Bu, ana ekranın su kutucuğu için de geçerlidir.
  - `useSmoothValue` ve `useSmoothNumber`: 420 ms; 350 ms üst sınırını aşıyor. 300 ms önerilir.

## 9. React Native uygulanabilirliği

- Tüm hareketler RN `Animated` ve `react-native-svg` ile yapılabilir (ikisi de mevcut). `react-native-reanimated` `package.json`'da yok ve eklenmez.
- Native sürücü açık: opaklık, transform, `scaleX` (A2, A3 çubuk, A8, A11, A13).
- Native sürücü kapalı: sayı metni (A3, A4, A5, A6, A12, A16), halka ve çizgi (A7, A9).
- Gezinme (A17): mevcut navigasyon kütüphanesinin varsayılan geçişi kullanılır. Süre değiştirilecekse navigator ayarıyla yapılır; yeni native paket gerekmez.
- Yeni native paket: gerekmiyor. Dokunsal geri bildirim (titreşim) ve yerel bildirim bu spec'te yok; eklenirse yeni native build gerekir (`CLAUDE.md` OTA kısıtı).

## 10. Tasarımcıya ve insan kararına bırakılanlar

- Hero: kilo mu, bugünün işleri mi (H6). Varsayılan ürün ve klinik danışman kararı.
- BMI satırı (H2): varsayılan gizli mi. Klinik danışman görüşü gerekir.
- "Kilo rengi" (H1): spec renk kullanmaz; tasarımcının renk seçimi bu yargıyı yeniden getirmemeli.
- Rozet ve tarif kartlarının görsel düzeni (B). Hareket yalnızca giriş ve sayaçları tanımlar.
- Haftalık ritim noktalarının (C) anlamı: tamamlanan işler mi, planlanan günler mi. Hareket bunu değiştirmez.

## 11. Önizleme

`docs/inovasyon/tasarim/animasyon/ana-hareket.html`: giriş, su ekleme, kilo girişi, kalan kalori aşımı (nötr), hızlı kayıt, rozet kartı, halka ve eşitleme durumu için örnekler. "Tekrar oynat" düğmeleri ve "Hareketi azalt" anahtarı içerir. Renkler gösterim içindir.

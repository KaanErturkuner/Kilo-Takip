# Spor ekranı: hareket spesifikasyonu

Tarih: 2026-11-05. Girdi: `docs/inovasyon/tasarim/spor-A.html`, `spor-B.html`, `spor-C.html`, `README.md` (Spor bölümü), `docs/inovasyon/psikoloji-spor-diyet-ana-2026-11-05.md` (S1–S7, T5, T6, T12, T13), `src/components/ui.tsx` (`useSmoothValue`, `AnimatedBar`), `src/components/BottleGauge.tsx`, `package.json`.

Kanıt sınırı: Bu bir tasarım önerisidir. Hareketin tutmaya, kayda ya da antrenman uyumuna etkisi bilinmiyor; etki için A/B testi gerekir. Süre ve easing değerleri genel arayüz pratiği ve bu depodaki kurallardan alındı; kullanıcıyla test edilmedi. Psikoloji raporundaki kanıt düzeyleri (T5 seri, T6 kayıp korkusu, T12 kaçırma dili) hareket kararlarına gerekçe olarak yazıldı, hareketin kendisi için ayrıca kanıt yok.

Palet seçilmedi. Bu spec renk değerine bağlı değildir: anlam renkle değil metin, şekil ve konumla taşınır. Önizlemedeki renkler yalnızca gösterim içindir.

## 1. Ortak kurallar

- Süre: mikro etkileşim 120–220 ms, ekran ve kart geçişi 250–350 ms. Döngüsel animasyon yok: dönen spinner, yanıp sönen vurgu, nefes alan halka ve iskelet kayması (shimmer) yok.
- Easing: tüm girişler ve değer değişimleri `ease-out` (RN: `Easing.out(Easing.cubic)`). `Easing.back` ve yaylanma (overshoot) kullanılmaz.
- Sallanma ve titreşim yok: hedef aşımında, hedefe ulaşmada ya da kayıt atlandığında gövde, şişe ya da sayı sallanmaz. Konfeti ve ödül animasyonu yok.
- Tek seferlik giriş: ekran ilk açıldığında bir kez oynar. Sekme geri dönüşlerinde ve odak değişimlerinde giriş animasyonu tekrarlanmaz.
- İlk çizimde değer animasyonu yok: sayılar ve çubuklar açılışta son değerde durur (mevcut `useSmoothValue` kalıbıyla aynı).
- Atlama koşulları: değer değişmediyse, uygulama arka plandaysa, "hareketi azalt" açıksa.

## 2. Hareket tablosu

| No | Öğe | Tetikleyici | Ne olur | Süre | Easing | Hareketi azalt | RN uygulaması |
|---|---|---|---|---|---|---|---|
| S1 | Giriş: Bugün kartı, hareket listesi, hafta şeridi | Ekran ilk açılışı (oturumda bir kez) | Opaklık 0→1, dikey kayma 8→0 px. Kartlar 40 ms aralıkla, en fazla 3 kart | 280 ms (kart başına), toplam ≤ 360 ms | ease-out | Anlık | `Animated.timing`, opacity + transform, native sürücü açık |
| S2 | Antrenmanı başlat düğmesi basış | Dokunma | Ölçek 1→0,98; bırakınca geri döner | Basış 120 ms, geri 160 ms | ease-out | Ölçek yok, anlık | Pressable + `Animated` ölçek, native açık |
| S3 | Hafta şeridi: tamamlanan yuva | Antrenman bitince | Yuva zemini ve kenarlığı 0→vurgu; ✓ işareti görünür | 200 ms | ease-out | Anlık | Üst üste binen katmanın opaklığı, native açık |
| S4 | Hafta şeridi: şimdiki yuva | Ekran açılışında bir kez | Kenarlık katmanı opaklık 0→1; sonra sabit kalır (yanıp sönme yok) | 250 ms (bir kez) | ease-out | Anlık | Opaklık, native açık |
| S5 | Set noktası doldurma | Set kaydı (Yaptım) | Nokta ölçek 0,8→1, dolgu 0→vurgu | 180 ms | ease-out | Anlık | `Animated` ölçek ve opaklık, native açık |
| S6 | Set geri alma | "Geri al" | Dolgu vurgudan boşa; ölçek 1→0,8 | 200 ms | ease-out | Anlık | Aynı katman, native açık |
| S7 | İlerleme çubuğu (hareket) | Set kaydı, geri alma | Çubuk genişliği (scaleX, sol köken) | 300 ms | ease-out | Anlık | `scaleX`, native açık (not: köşe yuvarlaklığı ölçeklenir; cihazda kontrol) |
| S8 | Kg ve tekrar sayacı (C) | +/− düğmesi | Sayı metni önceki değerden yenisine sayılır | 160 ms adım; hızlı basışta her basış 160 ms ile yeniden başlar, en çok 220 ms | ease-out | Anlık | JS (metin), native kapalı |
| S9 | Sıradaki satır geçişi (C) | Son set kaydı, sonraki harekete geçiş | Yeni hareket satırı sağdan 16 px kayar ve 0→1 opaklık | 280 ms | ease-out | Anlık | Opaklık + transform, native açık |
| S10 | Blok yolu, şimdiki düğüm (C) | Yeni düğüm aktif olunca | Düğüm ölçek 0,9→1; vurgu opaklığı 0→1; sonra sabit | 250 ms | ease-out | Anlık | Native açık |
| S11 | Kas grubu çubukları (B) | Veri değişimi (kayıt sonrası) | Önceki değerden yenisine scaleX; çubuklar 20 ms aralıkla. İlk açılışta yok | 280 ms (çubuk), gecikme 20 ms | ease-out | Anlık | `scaleX`, native açık |
| S12 | Blok ilerlemesi ve 3 istatistik sayısı (B) | Kayıt sonrası değer değişimi | Blok çubuğu scaleX; sayılar S8 ile aynı mantık | 300 ms (çubuk), 160 ms adım (sayı) | ease-out | Anlık | Çubuk native açık, sayı JS |
| S13 | Son antrenman listesi (B) | Ekran ilk açılışı | Liste öğeleri aynı anda opaklık 0→1 | 200 ms | ease-out | Anlık | Native açık |
| S14 | Haftalık hedef halkası | Antrenman tamamlanınca | Yay uzunluğu eski değerden yeniye | 300 ms | ease-out | Anlık | `react-native-svg` + `Animated` (JS, native kapalı; mevcut paket) |
| S15 | Antrenman tamamlandı | Oturum "Bitti" | Halka S14'le dolar; "Bugün tamam" metni 0→1 opaklık. Konfeti yok | 200 ms (metin) | ease-out | Anlık | Metin opaklığı, native açık |
| S16 | Dinlenme sayacı (planlı, kodda yok) | Dinlenme başlayınca | Sayaç metni saniyede bir değişir, animasyonsuz. Süre bitince "Sıradaki set" metni 0→1 | 200 ms (bitiş) | ease-out | Anlık | Metin: ekran içi zamanlayıcı; arka plan için bkz. bölüm 9 |
| S17 | Ağrı check-in alt sayfası (planlı, S4) | Oturum sonu | Alt sayfa dikey kayma 24→0 px + opaklık. Seçim: kenarlık ve metin ağırlığı değişir; sallanma yok | Sayfa 300 ms, seçim 160 ms | ease-out | Anlık | Native açık |
| S18 | Hedef aşımı (ör. tekrar hedefin üstünde) | Değer girişi | Yalnızca sayı sayılır. Renk değişimi, sallanma, uyarı simgesi yok | 160–220 ms | ease-out | Anlık | S8 ile aynı |
| S19 | Yükleme (iskelet) | Veri bekleniyor | İskelet bloklar sabit ve döngüsüz. Veri gelince içerik 0→1 opaklık | 250 ms | ease-out | Anlık (iskelet fade yok) | Native açık |
| S20 | Boş durum (program yok, hiç antrenman yok) | Ekran | Metin ve düğme S1 ile girer; görsel sabit | 280 ms (giriş) | ease-out | Anlık | Native açık |
| S21 | Kaydetme hatası | Kayıt başarısız | Hareket yok. Metin nötr: "Kaydedilemedi, tekrar dene" ve düğme | 0 ms | — | — | — |

## 3. Değer değişimi

- Set ve tekrar sayıları (S8): kullanıcı +/− ile değiştirir. Sayı 160 ms içinde yeni değere gelir. Hızlı basışta takılma olmaz, her basış animasyonu yeniden başlatır.
- Hareket ilerlemesi (S7): set kaydıyla artar, geri alınca azalır. Çubuk hiçbir zaman hedefin ötesine geçmez; hedef aşıldığında çubuk dolu kalır ve tekrar sayısı nötr metinle yazılır.
- Kas grubu dağılımı (S11): tasarım dosyasında hacim hesabı doğrulanmadı (README "Açık noktalar"). Hareket yalnızca hesaplanmış bir değer değiştiğinde oynar; hesap değişirse bu spec yeniden okunmalı.
- Seri (S1 kararına bağlı): psikoloji raporu seriyi kaldırmayı ya da planlı günlere göre yeniden tanımlamayı öneriyor. Seri kaldırılırsa bu spec'te karşılığı olan satır yoktur; seri ekranda kalırsa kırılma için hareket tanımlanmaz (kırmızı, sallanma ya da "kırıldı" animasyonu yasak).

## 4. Geri bildirim

- Kayıt (S5, S7, S8 birlikte): nokta, çubuk ve sayı en fazla 300 ms içinde birlikte değişir. Tek bir kayıtta birden çok ayrı animasyon zincirlenmez.
- Tamamlama (S14, S15): halka ve kısa metin. Konfeti, rozet patlaması, sesli ya da titreşimli geri bildirim yok.
- Hedef aşımı (S18): yalnızca sayının kendisi değişir.
- Geri alma (S6): kayıt animasyonunun ters yönü, aynı süre.

## 5. Yükleme ve boş durum

- Yükleme (S19): iskelet bloklar sabit gösterilir. Döner ikon ya da kayan parıltı yok. Veri 300 ms'den uzun sürerse metin "Yükleniyor" olarak yazılır, animasyon eklenmez.
- Boş durum (S20): giriş S1 ile aynı, tek seferlik. Düğme ("Program oluştur" ya da "Antrenman ekle") dokunmayla S2 kalıbını kullanır.

## 6. Hareketi azalt (reduced motion)

- Sistem ayarı açıksa: S1–S19'un tümü anlık geçer. Sayılar son değere atlar, çubuklar son konuma gider, iskelet ve giriş opaklığı yoktur.
- Geri bildirim hareket olmadan da okunur: dolgu, ✓ işareti, metin ve "Bugün tamam" yazısı durum bilgisini taşır. Hareket kaybolunca bilgi kaybolmaz.
- RN uygulaması: `AccessibilityInfo.isReduceMotionEnabled()` (ilk okuma) ve `AccessibilityInfo.addEventListener('reduceMotionChanged', ...)` (anlık değişim). Web önizlemesi: `@media (prefers-reduced-motion: reduce)`.
- Mevcut kodda bu kontrol yok (arama sonucu 0). `useSmoothValue` (`ui.tsx`, 420 ms) her zaman animasyon yapar. Yeni hook eklenmeli; yeni paket gerekmez.

## 7. Tetikleyiciler (özet)

- Kullanıcı eylemi: düğme, set kaydı, +/−, geri alma, dinlenme başlatma.
- Veri gelişi: sunucudan ya da yerel depodan yeni değer gelince, değer değiştiyse.
- Ekran durumu: ilk açılış (S1, S4, S13, S20), oturum sonu (S15, S17).
- Atlama: değer aynıysa; reduced motion açıksa; uygulama arka plandaysa.

## 8. Süre ve easing özeti

- Mikro (120–220 ms): S2, S3, S5, S6, S8, S15 metin, S18.
- Geçiş (250–350 ms): S1, S4, S7, S9, S10, S11, S12, S14, S17, S19, S20.
- Döngü: yok. Genel kural 2 sn'ye kadar döngüye izin verir; bu ekran için psikoloji raporunun dikkat dağıtma uyarısı nedeniyle hiçbir döngü tanımlanmadı.
- Easing: `ease-out` tek tip; overshoot yok.
- Mevcut koddaki sapmalar (referans, bu spec'te düzeltilmesi önerilir): `useSmoothValue` 420 ms (350 ms üst sınırı aşıyor); `BottleGauge` 900 ms doğrusal sallanma ve konfeti (hedef dolunca; bu spec'e göre yasak).

## 9. React Native uygulanabilirliği

- Tüm hareketler RN'nin yerleşik `Animated` API'siyle yapılabilir. `react-native-reanimated` `package.json`'da yok ve eklenmez.
- Native sürücü açık: opaklık, transform (ölçek, kayma), `scaleX`. Native sürücü kapalı: sayı metni (S8, S12) ve `react-native-svg` yay animasyonu (S14).
- Sayı animasyonu için mevcut `useSmoothNumber` kullanılabilir, süre 160–300 ms aralığına çekilmeli.
- Yeni native paket: gerekmiyor. Dokunsal geri bildirim (titreşim) önerilmiyor; eklenirse `expo-haptics` gerekir ve yeni native build ister (`CLAUDE.md` OTA kısıtı).
- Uyarı: planlı dinlenme sayacı uygulama arkaplana geçince de sürmeli istenirse yerel bildirim ya da arka plan zamanlayıcısı gerekir; bu muhtemelen yeni native paket (`expo-notifications` ya da eşdeğeri) demektir ve OTA ile gönderilemez. S16 yalnızca ekran içi sayaç olarak tanımlanmıştır.
- Ağrı check-in (S17) sayfa bileşeni mevcut kalıpla yapılabilir; yeni paket gerekmez.

## 10. Tasarımcıya bırakılanlar

- Dinlenme sayacının görsel düzeni (S16). Planlanmış, kodda yok.
- Kg ve tekrar sayacının yerleşimi (C seçeneğinde tek set odağı).
- Kas grubu çubuklarının hesabı ve etiketi (B).
- Hafta şeridinde "şimdiki yuva" ile "tamamlanan" yuvanın ayrımı, renksiz (kenarlık kalınlığı ya da işaret) olmalı.

## 11. Önizleme

`docs/inovasyon/tasarim/animasyon/spor-hareket.html`: giriş, set kaydı, ilerleme, halka, ağrı check-in seçimi ve yükleme için kısa örnekler. "Tekrar oynat" düğmeleri ve "Hareketi azalt" anahtarı içerir. Renkler yalnızca gösterim içindir ve değiştirilebilir.

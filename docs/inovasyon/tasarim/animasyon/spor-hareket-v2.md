# Spor ekranı: hareket spesifikasyonu v2

Tarih: 2026-11-05. Girdi: `docs/inovasyon/tasarim/spor-C-v2.html`, `spor-C-bildirim.html`, `README.md` (Revizyon v2, spor maddeleri), `docs/inovasyon/psikoloji-karar-2026-11-05.md` (3.2 dinlenme sayacı, K4–K9, 6.2 açık noktalar), `docs/inovasyon/fikir-karar-2026-11-05.md` (1a, 1b), `spor-hareket.md` (v1, korunuyor), `src/components/ui.tsx` (`useSmoothValue`, 420 ms), `package.json`.

Kanıt sınırı: Bu bir tasarım önerisidir. Dinlenme sayacının ya da hareketlerin antrenman uyumuna, tutmaya ya da kayda etkisi bilinmiyor; etki için A/B testi ve psikoloji raporundaki 6 kişilik görev testi gerekir. Dinlenme süresi (K4) kaynak olarak doğrulanmadı; varsayılan değer uzman onayı bekliyor.

Kapsam: odak kartı (G), dinlenme sayacı (R), kilit ekranı kartı (L; yalnızca spec, önizleme yalnızca kapanışı gösterir), toplu giriş (T), yükleme ve boş durum (Y).

Önizleme: `docs/inovasyon/tasarim/animasyon/spor-hareket-v2.html`. Renkler gösterim içindir; palet seçilmedi.

## 1. Ortak kurallar

- Süre: mikro etkileşim 120–220 ms, geçiş 250–350 ms. Döngü yok. Dinlenme sayacında bile sürekli ilerleme animasyonu yok: sayaç her saniye adım adım değişir.
- Easing: `ease-out` tek tip (RN: `Easing.out(Easing.cubic)`). Yaylanma (`Easing.back`) yok.
- Kırmızı, sallanma, konfeti, yanıp sönme, titreşen uyarı yok. Süre dolunca ya da hedef aşılınca yalnızca metin değişir.
- Giriş: ekran ilk açılışta bir kez oynar. Sekme dönüşlerinde tekrarlanmaz.
- Anlam renkle değil metinle ve konumla taşınır (WCAG 1.4.1, K6).

## 2. Hareket tablosu

| No | Öğe | Tetikleyici | Ne olur | Süre | Easing | Hareketi azalt | RN uygulaması |
|---|---|---|---|---|---|---|---|
| G1 | Giriş: odak kartı, dinlenme kartı | Ekran ilk açılışı | Opaklık 0→1, dikey kayma 8→0 px; kartlar 40 ms aralıkla | 280 ms | ease-out | Anlık | `Animated` opaklık + transform, native açık |
| G2 | "Seti tamamla" basışı | Dokunma | Ölçek 1→0,98; bırakınca 1 | Basış 120 ms, geri 160 ms | ease-out | Ölçek yok | `Pressable` + `Animated`, native açık |
| G3 | Set noktası doldurma | Set kaydı | Nokta ölçek 0,8→1, dolgu 0→vurgu | 180 ms | ease-out | Anlık | `Animated`, native açık |
| G4 | Set geri alma | "Geri al" | Dolgu boşalır; nokta 1→0,8 | 200 ms | ease-out | Anlık | Aynı katman, native açık |
| G5 | Kg ve tekrar değeri | +/− dokunma | Yeni değer 4 px aşağıdan 0→1 opaklıkla girer; önceki değer anında gider. Hızlı basışta her basış süreyi yeniden başlatır, en çok 220 ms | 160 ms | ease-out | Anlık | Metin JS; opaklık ve transform native açık |
| G6 | Sıradaki hareket satırı | Son set kaydı | Yeni satır sağdan 16 px kayar, 0→1 opaklık | 280 ms | ease-out | Anlık | Native açık |
| R1 | "Başlat" basışı | Dokunma | Ölçek 1→0,98 | 120 ms | ease-out | Ölçek yok | Native açık |
| R2 | Sayaç rakamı (1 sn adımı) | Her saniye | Animasyonsuz değişir | 0 ms | — | Aynı | JS metin |
| R3 | Ayar adımı (−10/−5/+5/+10) | Dokunma | Rakam 4 px aşağıdan 0→1 opaklık; ilerleme çubuğu yeni orana kayar | 160 ms | ease-out | Anlık | Opaklık ve transform native; çubuk `scaleX` native |
| R4 | İlerleme çubuğu (kalan / toplam) | Her saniye | Animasyonsuz adım (sürekli kayma yok, dikkat çekici hareket olmasın diye) | 0 ms | — | Aynı | `scaleX`, native açık |
| R5 | Ayar sınırı (30 sn, 300 sn) | Sınıra gelince | Sınır düğmesi opaklık 0,4 olur; renk değişmez, uyarı yok | 160 ms | ease-out | Anlık | Opaklık native açık |
| R6 | Bitiş: "Sıradaki set için hazır" | Sayaç 0'a inince | Metin 0→1 opaklıkla belirir; kart kenarlığı vurgu rengine 250 ms (kenarlık yerine üst katman opaklığı önerilir); rakam 0:00'da kalır | Metin 200 ms, kenarlık 250 ms | ease-out | Anlık | Metin ve katman opaklığı native; kenarlık rengi JS |
| R7 | Bitişte titreşim (ayar açıksa) | Sayaç 0 | Tek kısa titreşim (200 ms), tekrarlanmaz. Ayar kapalıysa yalnızca R6 | — | — | Titreşim kullanıcının ayrı ayarıdır; hareketi azaltmak titreşimi kapatmaz | `Vibration` (RN çekirdek), yeni paket yok |
| R8 | Sıfırlama | "Sıfırla" | Rakam toplam süreye 160 ms'de yazılır; çubuk dolar | 160 ms | ease-out | Anlık | Native açık (çubuk), JS (rakam) |
| L1 | Kilit ekranı kartı belirmesi | Dinlenme bitişi (zamanlanmış bildirim) | Sistem çizer; uygulama animasyon tanımlamaz | — | — | Sistem ayarı | Bildirim, OS sunar |
| L2 | "Yaptım" / "Atla" sonrası kapanış | Dokunma | Kart kapanır (sistem); uygulama içinde kayıt ya da atlama metni 200 ms belirir | 200 ms | ease-out | Anlık | OS; uygulama kısmı native açık |
| L3 | Kayıt hatası | "Yaptım" yazılamadı | Hareket yok. Metin nötr: "Kaydedilemedi, uygulamada tekrar dene" | 0 ms | — | — | — |
| T1 | Toplu giriş listesi | Ekran açılışı | En fazla 5 satır, 40 ms aralıkla 0→1 opaklık | 200 ms | ease-out | Anlık | Native açık |
| T2 | Düzelt (kg, tekrar) | Dokunma | G5 ile aynı kural | 160 ms | ease-out | Anlık | Aynı |
| T3 | "Atlandı" durumu | Atla işaretlenince | Durum metni 0→1 opaklık; üstü çizgi ve uyarı rengi yok | 180 ms | ease-out | Anlık | Native açık |
| Y1 | Yükleme | Veri bekleniyor | İskelet sabit, döngüsüz. 300 ms sonra "Yükleniyor" metni; döner gösterge yok | — | — | Aynı | Native açık |
| Y2 | Boş durum (set ya da program yok) | Ekran | Metin ve düğme G1 kalıbıyla, tek seferlik | 280 ms | ease-out | Anlık | Native açık |

## 3. Dinlenme sayacı: davranış kuralları

- Aralık 30 sn – 5 dk. Adımlar −10 / −5 / +5 / +10. Varsayılan 90 sn: spor alanı uzmanı onayı bekliyor (`knowledge/antrenman.md` dinlenme süresi içermiyor). Değer uydurulmaz; onay gelmeden kodda sabit olarak yazılmaz.
- Sayaç çalışırken ayar kalanı ve toplamı birlikte değiştirir. Sayaç bitmişken ayar kalanı yazar ama başlatmaz; başlatmak için "Başlat" gerekir.
- Süre dolunca sayaç durur ve negatife inmez. "Geç kaldın", kırmızı ve sayaç baskısı yok (K4 ve psikoloji 3.2).
- Sayaç yalnızca ekran açıkken görsel olarak güncellenir. Arka plan bitişi için R6 ve R7 yerine zamanlanmış bildirim kullanılır (bölüm 6).

## 4. Geri bildirim

- Set kaydı (G3, G5, G6 birlikte): nokta, değer ve satır en fazla 300 ms içinde değişir. Tek kayıtta birden çok ayrı animasyon zincirlenmez.
- Dinlenme bitişi (R6, R7): metin ve kenarlık vurgusu; titreşim yalnızca ayar açıksa ve tek sefer.
- Geri alma (G4, R8): kayıtın ters yönü, aynı süre.
- Set sayısı tamamlanınca ek kutlama yok.

## 5. Yükleme ve boş durum

- Yükleme (Y1): iskelet sabit. 300 ms'den uzun sürerse yalnızca "Yükleniyor" metni.
- Boş durum (Y2): tek seferlik giriş. Düğme ("Program oluştur", "Antrenman ekle") G2 kalıbını kullanır.
- Kaydetme hatası (L3): hareket yok, nötr metin.

## 6. Hareketi azalt (reduced motion)

- Sistem ayarı açıksa G1–G6, R1–R5, R8, T1–T3 ve Y2 anlık geçer. Rakamlar son değere atlar; çubuklar son konumda durur.
- Bilgi hareket olmadan okunur: "Sıradaki set için hazır" metni anlık görünür; set noktası dolgusu ve sayılar durumu taşır.
- Titreşim (R7) hareket değildir; kullanıcının kendi titreşim ayarıyla belirlenir ve hareketi azaltma tercihiyle kapanmaz. Ürün kararı olarak onaylanmalı.
- RN: `AccessibilityInfo.isReduceMotionEnabled()` ve `reduceMotionChanged` dinleyicisi. Web önizlemesi: `@media (prefers-reduced-motion: reduce)`. Mevcut kodda bu kontrol yok (arama sonucu 0). Yeni hook gerekir; yeni paket gerekmez.

## 7. Tetikleyiciler

- Kullanıcı eylemi: set kaydı, geri alma, +/−, Başlat, Sıfırla, Atla, bildirimde Yaptım/Atla.
- Zamanlayıcı: sayaç her saniye (yalnızca rakam, animasyonsuz); sayaç 0 (R6, R7).
- Ekran durumu: ilk açılış (G1, T1, Y2), yükleme bitişi (Y1).
- Atlama: değer aynıysa; hareketi azalt açıksa; uygulama arka plandaysa (görsel güncelleme durur, dönüşte son değer okunur).

## 8. Süre ve easing özeti

- Mikro (120–220 ms): G2, G3, G4, G5, R1, R3, R5, R8, T2, T3, L2, L3 metin.
- Geçiş (250–350 ms): G1, G6, R6 kenarlık, T1, Y2.
- Animasyonsuz: R2, R4, L1 (sistem).
- Döngü: yok.
- Easing: `ease-out`. Overshoot yok.
- Mevcut sapma (referans): `useSmoothValue` 420 ms (`ui.tsx`), 350 ms üst sınırını aşıyor. Bu spec 300 ms önerir.

## 9. React Native uygulanabilirliği

- Tüm hareketler RN'nin yerleşik `Animated` API'siyle yapılabilir. `react-native-reanimated` `package.json`'da yok ve eklenmez.
- Native sürücü açık: opaklık, transform, `scaleX` (G1–G6, R1, R3, R4, R6 katmanı, R8 çubuk, T1, T3, Y2).
- Native sürücü kapalı: sayaç ve kg/tekrar metni (R2, G5, R3 rakamı), kenarlık rengi (R6 kenarlığı; bunun yerine üst katman opaklığı önerilir).
- Titreşim: `Vibration` RN çekirdeğinde; yeni paket yok (`expo-haptics` eklenmez).
- Yeni native paket: gerekmiyor. Dinlenme bitişi arka plandayken bildirim, mevcut `expo-notifications` (`~58.1.6`, `src/notifications.ts` zaten öğün, su ve ölçüm hatırlatmalarını zamanlıyor) ile kurulabilir. Bildirim eylemleri ("Yaptım", "Atla") için kategori tanımı gerekir; bu, paketin API'siyle yapılır ama native izin ve kategori kurulumu cihazda doğrulanmalıdır. OTA ile gidip gitmediği kesin değil; doğrulanana kadar "native build riski var" diye işaretlenir (`CLAUDE.md` OTA kısıtı).
- Canlı etkinlik (Live Activity) bu sürümde yok; yeni native işlemdir, sonraki sürüme bırakılır.

## 10. Tasarımcıya ve insan kararına bırakılanlar

- Dinlenme varsayılanı 90 sn: spor alanı uzmanı onayı.
- Titreşim varsayılanı (açık ya da kapalı): ürün kararı (psikoloji 6.2).
- Bitmişken ayarın davranışı (bölüm 3): tasarımcıya bırakıldı, bu spec yalnızca "başlatmaz" kuralını tanımlar.
- Kilit ekranı kartının metni ve "Yaptım" kapsamı: yalnızca mevcut ağırlık ve tekrarı yazar (`spor-C-bildirim.html`).
- Kg ve tekrar sayacının yerleşimi ve "Düzelt" düğmesinin konumu.

## 11. Önizleme

`docs/inovasyon/tasarim/animasyon/spor-hareket-v2.html`: odak kartı (set noktası, kg ve tekrar), dinlenme sayacı (±adım, sınır, Başlat, "Bitişi göster", titreşim seçeneği), kilit ekranı kartının kapanışı, yükleme ve boş durum. "Hareketi azalt (önizleme)" anahtarı içerir. Önizlemede sayaç gerçek zamanlıdır; hızlı bitiş için "Bitişi göster" kullanılır. Renkler gösterim içindir.

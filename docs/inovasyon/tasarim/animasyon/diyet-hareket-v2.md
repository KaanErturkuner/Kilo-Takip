# Diyet ekranı: hareket spesifikasyonu v2

Tarih: 2026-11-05. Girdi: `docs/inovasyon/tasarim/diyet-yeni-C-v2.html`, `README.md` (Revizyon v2, diyet maddesi), `docs/inovasyon/psikoloji-karar-2026-11-05.md` (E14, D1–D7 öneriler), `docs/inovasyon/tasarim/animasyon/diyet-hareket.md` (v1, korunuyor), `src/components/ui.tsx` (`useSmoothNumber`, 420 ms), `package.json`.

Kanıt sınırı: Bu bir tasarım önerisidir. Hareketin yeme davranışına, kayda ya da kiloya etkisi bilinmiyor. Yeme bozukluğu riskine dair psikoloji bulguları (E14) hareket kararlarının gerekçesidir; hareketin bu riski azalttığı kanıtlanmış değildir. Bu spec tıbbi bir değerlendirme değildir; klinik danışman görüşü gerekir.

Temel ilke: kalori eksiye geçtiğinde, hedef aşıldığında ya da öğün atlandığında hareket nötr kalır. Kırmızı, sallanma, uyarı simgesi, üstü çizili metin ve "ceza" çerçevesi yok.

Kapsam: kalan kalori ve hedef bandı (E), öğün durumu (O), fotoğrafla ekleme (F), gün değişimi (G), yükleme ve boş durum (Y).

Önizleme: `docs/inovasyon/tasarim/animasyon/diyet-hareket-v2.html`. Renkler gösterim içindir; palet seçilmedi.

## 1. Ortak kurallar

- Süre: mikro etkileşim 120–220 ms, geçiş 250–350 ms. Döngü yok: nefes alan vurgu, yanıp sönen öğün, dönen yükleme göstergesi yok.
- Easing: `ease-out` tek tip (RN: `Easing.out(Easing.cubic)`). Overshoot yok.
- Sallanma, titreşim, konfeti ve ödül animasyonu yok.
- Giriş: ekran ilk açılışta bir kez. Sekme dönüşünde tekrar yok.
- Atlama: değer değişmediyse, uygulama arka plandaysa, hareketi azalt açıksa.

## 2. Hareket tablosu

| No | Öğe | Tetikleyici | Ne olur | Süre | Easing | Hareketi azalt | RN uygulaması |
|---|---|---|---|---|---|---|---|
| E1 | Giriş: tek kutu (kalan kalori, hedef bandı, tabak) | Ekran ilk açılışı | Opaklık 0→1, dikey kayma 8→0 px; bölümler 40 ms aralıkla | 280 ms (bölüm başına), toplam ≤ 360 ms | ease-out | Anlık | `Animated` opaklık + transform, native açık |
| E2 | Kalan kalori sayacı | Öğün eklenmesi, gün değişimi, veri gelişi | Sayı önceki değerden yenisine sayılır; değer 0'da durur, eksi yazılmaz | 300 ms | ease-out | Anlık | Metin JS; `useSmoothNumber` süresi 420 → 300 ms |
| E3 | Aşım etiketi (nötr) | Kalan 0'a inip hedef aşılınca | Etiket "Hedefin X kcal üzerinde" olarak 0→1 opaklık, 4 px aşağıdan. Renk değişmez, sayı 0'da kalır | 200 ms | ease-out | Anlık | Metin ve transform native açık |
| E4 | Hedef bandı dolumu | E2 ile aynı | Dolum (sol köken) yeni orana kayar. Hedef aşılırsa dolum tam genişlikte durur; band rengi değişmez | 300 ms | ease-out | Anlık | Dolum `scaleX` native açık (sol köken doğrulanmalı) |
| E5 | Hedef bandında "şu an" işareti | Ekran odağa gelince ya da yenilemede | İşaret yeni konuma kayar. Dakikalık zamanlayıcı ve sürekli kayma yok | 300 ms | ease-out | Anlık | `Animated` translateX native açık |
| E6 | Tabak dilimleri (protein, yağ, karbonhidrat) | Öğün değişince | Dilim yayı eski açıdan yeniye | 300 ms | ease-out | Anlık | `react-native-svg` + `Animated` (JS, mevcut paket) |
| E7 | Tabak yüzdesi ve gram sayısı | E6 ile aynı | Yüzde sayımı 160 ms; gram metni aynı anda yazılır | 160 ms | ease-out | Anlık | Metin JS |
| O1 | "Yedim" / "Atladım" seçimi | Dokunma | Düğme zemini ve kenarlığı 0→seçili; metin ağırlığı sabit (kayma yok) | 180 ms | ease-out | Anlık | İki katmanın opaklığı, native açık |
| O2 | Atlanan öğün durum metni | "Atladım" | "atlandı" metni 0→1 opaklık; üstü çizgi yok | 200 ms | ease-out | Anlık | Metin opaklığı, native açık |
| O3 | Basış geri bildirimi | Dokunma | Ölçek 1→0,98; bırakınca 1 | 120 ms basış, 160 ms geri | ease-out | Ölçek yok | `Pressable` + `Animated`, native açık |
| O4 | Makro çubukları (protein, yağ, karbonhidrat) | Öğün işaretleme | Çubuk `scaleX` ile yeni orana; hedef aşılırsa tam dolu, etiket "+12 g" gibi nötr | 250 ms | ease-out | Anlık | `scaleX` native açık |
| O5 | Öğün durum kutusu | Durum değişimi | Kutu dolgusu 0→1 | 180 ms | ease-out | Anlık | Opaklık native açık |
| F1 | Fotoğrafla ekle: bekleme | "Fotoğrafla ekle" | Satırda iskelet bloklar ve "Tahmin ediliyor" metni. Döner gösterge yok | — | — | Aynı | Native açık |
| F2 | Tahminin yerleşmesi | Tahmin gelince | Satır 4 px aşağıdan 0→1 opaklıkla yerleşir. "tahmini" etiketi satırın içindedir ve animasyon boyunca kalır: hiçbir kare etiketi gizlemez | 220 ms | ease-out | Anlık (satır anında görünür) | Opaklık ve transform native açık |
| F3 | Tahmin sonrası kalan kalori | F2 ile birlikte | E2 kuralıyla sayılır (tahmini değerin kadar düşer) | 300 ms | ease-out | Anlık | Metin JS |
| F4 | Tahmin başarısız | Sonuç gelmez | Hareket yok. Metin nötr: "Tahmin yapılamadı, elle ekle" | 0 ms | — | — | — |
| G1 | Gün değişimi (‹ ›) | Düğme | İçerik yön değişimine göre 16 px kayar ve solar; sayılar E2 ile sayar | 250 ms | ease-out | Anlık | Opaklık + translateX native açık |
| G2 | Hızlı art arda geçiş | Birden çok dokunma | Son seçilen gün kazanır; eski animasyon iptal edilir | — | — | — | Animasyon kimliği ile iptal |
| Y1 | Yükleme | Veri bekleniyor | İskelet sabit, döngüsüz; veri gelince içerik 0→1 opaklık | 250 ms | ease-out | Anlık | Native açık |
| Y2 | Boş durum (gün için öğün yok) | Ekran | Metin ve "Öğün ekle" düğmesi E1 kalıbıyla, tek seferlik | 280 ms | ease-out | Anlık | Native açık |
| Y3 | Kayıt hatası | Kayıt başarısız | Hareket yok. Metin nötr: "Kaydedilemedi, tekrar dene" | 0 ms | — | — | — |

## 3. Değer değişimi

- Kalan kalori (E2): hedef ile alınan toplamın farkı. Negatif değer hiç gösterilmez; 0'da durur ve etiket E3'e geçer. Eksi işaret kullanılmaz (psikoloji E14).
- Hedef bandı (E4, E5): bant kavramı yenidir; kullanıcıya kısa açıklama metni gerekir. Hareket açıklamaya bağlı değildir.
- Hedef aşımı: sayı, çubuk ve halka tam değerde ya da 0'da kalır; yalnızca nötr metin değişir.
- Tabak (E6, E7): yüzdeler öğünün gram değerinden türetilir; hesap doğrulanmadı (README açık noktası). Hesap değişirse hareket yeniden değerlendirilir.
- Fotoğraf tahmini (F2, F3): tahmin, kullanıcı onaylamadan kesin değer gibi görünmez. "tahmini" etiketi her zaman görünür.

## 4. Geri bildirim

- Öğün işaretleme (O1, O5, E2): en fazla 300 ms tek hareket. Kutlama yok.
- Atlama (O2): metin değişimi. Üstü çizgi, uyarı rengi ve yargı dili yok.
- Hedef aşımı (E3): yalnızca sayı ve nötr etiket.
- Kayıt onayı: isteğe bağlı kısa bildirim (220 ms giriş, 200 ms çıkış, 2,5 sn sonra kapanır). Ses yok. Bu bir uygulama içi bileşendir, yerel bildirim değildir.

## 5. Yükleme, boş durum ve gün değişimi

- Yükleme (Y1, F1): iskelet sabit. Döner gösterge yok.
- Boş durum (Y2): tek seferlik giriş.
- Gün değişimi (G1): içerik ve sayılar aynı anda değişir; hızlı geçişte son seçim kazanır (G2).

## 6. Hareketi azalt (reduced motion)

- Sistem ayarı açıksa E1–E7, O1–O5, F2, G1 ve Y1–Y2 anlık geçer. Sayılar son değere atlar; dolum ve halka son konumdadır; öğün gövdesi anında açılır.
- Bilgi hareket olmadan okunur: sayı, etiket, metin ve dolgu durumu. "tahmini" etiketi hareketsiz de görünür.
- RN: `AccessibilityInfo.isReduceMotionEnabled()` ve `reduceMotionChanged`. Web önizlemesi: `@media (prefers-reduced-motion: reduce)`. Mevcut kodda bu kontrol yok; yeni hook gerekir, yeni paket gerekmez.

## 7. Tetikleyiciler

- Kullanıcı eylemi: Yedim/Atladım, öğün ekleme, gün değişimi, fotoğrafla ekleme, basış.
- Veri gelişi: değer değiştiyse; aynıysa yok.
- Ekran durumu: ilk açılış (E1), odağa gelme (E5), yükleme (Y1), boş durum (Y2).
- Atlama: değer aynıysa; hareketi azalt açıksa.

## 8. Süre ve easing özeti

- Mikro (120–220 ms): E3 etiket (200), O1 (180), O2 (200), O3 (120/160), O5 (180), E7 (160), G1 hızlı geçiş, F2 (220).
- Geçiş (250–350 ms): E1, E2, E4, E5, E6, O4 (250), G1 (250), Y1 (250), Y2 (280).
- Döngü: yok. Easing: `ease-out`. Overshoot yok.
- Mevcut sapma (referans): `useSmoothNumber` ve `useSmoothValue` 420 ms. Bu spec 300 ms önerir.

## 9. React Native uygulanabilirliği

- Tüm hareketler RN `Animated` ile yapılabilir ve `react-native-svg` (`15.16.0`, kurulu) ile tabak ve halka. `react-native-reanimated` `package.json`'da yok ve eklenmez.
- Native sürücü açık: opaklık, transform, `scaleX` (E4, O1–O5, F2, G1, Y1, Y2).
- Native sürücü kapalı: sayı metni (E2, E7, F3), `react-native-svg` yay animasyonu (E6).
- Dolum için sol köken: RN'de `transformOrigin` sürümde desteklenmiyorsa dolum genişlikle (yüzde) JS'te çizilir; bu durumda native kapalı olur. Cihazda doğrulanmalı.
- "Tahmin" yerleşmesi (F2): mevcut `FoodPhotoScreen` akışına bağlanır; yeni paket gerekmez.
- Yeni native paket: gerekmiyor. Dokunsal geri bildirim (titreşim) önerilmiyor; eklenirse `expo-haptics` gerekir ve yeni native build ister (`CLAUDE.md` OTA kısıtı).

## 10. Tasarımcıya ve insan kararına bırakılanlar

- Tabak yüzdelerinin ve gram hesabının yemek verisine bağlanması. Hesap doğrulanmadı.
- Hedef bandının açıklama metni ve "şu an" işaretinin etiketi.
- "Kalan kalori" büyük ve nötr kalır; aşım etiketinin tam metni tasarımcının seçimidir (örnek: "Hedefin 120 kcal üzerinde"). Bu spec yalnızca yapısını tanımlar.
- "Tahmini" etiketinin metni ve yeri: her zaman görünür olmalı; konumu tasarımcıya bırakılır.
- Kalori gizleme seçeneği (psikoloji D5 önerisi): varsayılan ve yeri insan kararı; klinik danışman görüşü gerekir. Bu hareketler gizleme açıkken devre dışı kalır ve yerine öğün durumu ile makro çubukları kalır.
- Tahmin başarısızken elle ekleme akışı: ürün kararı.

## 11. Önizleme

`docs/inovasyon/tasarim/animasyon/diyet-hareket-v2.html`: kalan kalori ve hedef bandı (artış ve aşım), tabak dilimleri, Yedim/Atladım, fotoğraf tahmini (bekleme, yerleşme, "tahmini" etiketi), gün değişimi ve yükleme. "Hareketi azalt (önizleme)" anahtarı içerir. Renkler gösterim içindir.

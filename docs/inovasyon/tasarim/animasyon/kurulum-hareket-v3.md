# Kurulum hareket spesifikasyonu v3

Tarih: 2026-11-05. Kapsam: spor ve diyet kurulum akışı (kaydırmalı adımlar), kalori uyarısı, kaydet onayı ve tek geri alma.
Girdi: `kurulum-kaydet-onay.html`, `spor-kurulum-v3.html`, `diyet-kurulum-v3.html`, `spor-C-v3.html`, `README.md` (Kurulum v3 bölümü), `animasyon/spor-hareket-v2.md` (ortak kurallar ve kanıt sınırı kalıbı).
Önizleme: `docs/inovasyon/tasarim/animasyon/kurulum-hareket-v3.html`. Renkler Palet A (Sakin Teal), koyu ve açık; palet henüz seçilmedi.

## Kanıt sınırı

- Bu bir tasarım önerisidir. Hiçbir hareket cihazda ya da kullanıcıyla ölçülmedi. Tamamlama, tutma ve kayıt doğruluğu üzerindeki etkisi bilinmiyor; etki için A/B testi ya da görev testi gerekir.
- Süreler hedeftir. `ScrollView` sayfalamasının süresini işletim sistemi belirler; 250–350 ms aralığı cihazda ölçülmeden kesin sayılmaz.
- Önizleme tarayıcıda çalıştırılmadı; yalnızca betiğin sözdizimi kontrol edildi (node ile). Sürükleme, kenar bandı ve açılır pencere davranışı tarayıcıda elle doğrulanmalı.
- Koordinatör kararları (kaydırma, 60 sn dinlenme, 1000 kcal uyarı eşiği) uzman onayıyla kesinleşmiş değildir. `knowledge/beslenme.md` §3 taban olarak 1200 kcal yazıyor; uyarı metni ve eşik diyetisyen teyidine kadar değişebilir. Dinlenme süresi bu dosyanın kapsamında değil ama aynı 60 sn varsayılanı kullanır (`knowledge/antrenman.md` dinlenme süresi içermiyor).

## Kesin kararlar (girdi)

- Adım geçişi kaydırmalıdır (yatay).
- Dinlenme varsayılanı 60 sn; kullanıcı 30–300 sn arasında −10 / −5 / +5 / +10 ile değiştirir.
- 1000 kcal altı girişte "Emin misin?" uyarısı açılır. Engel yoktur.
- Mikro hareketler 120–220 ms, ekran geçişleri 250–350 ms.
- Döngü yok. Kırmızı, sallanma, titreme ya da yanıp sönme yok.
- Hareketi azalt desteği var.

## Ortak kurallar

- Easing: `ease-out` (RN: `Easing.out(Easing.cubic)`). Overshoot ve `Easing.back` yok.
- Süre sınırları: mikro 120–220 ms, geçiş 250–350 ms, döngü yok.
- Uyarı dili nötr: metin ve konum taşır, renk ya da sarsıntı taşımaz. Kalan süre ve kalori değeri yalnızca metin olarak güncellenir; geri sayım animasyonu yok.
- Tek dokunuş en fazla bir kısa zincir başlatır. Zincir en çok iki geçiş içerir (B akışı ve D akışı bilinçli olarak bu sınırda).
- Titreşim bu akışta eklenmez.
- Giriş animasyonları ekran ilk açılışta ve adım geçişinde bir kez oynar; sekme dönüşünde tekrarlanmaz.

## (a) Adım kaydırma

**a1. Yatay geçiş**
- Giriş: yeni adım ileri yönde sağdan, geri yönde soldan gelir; önceki adım aynı süreyle ters yönde kayar. Solma yok.
- Süre: 300 ms. Easing: `ease-out`.
- Tetikleyici: yatay sürükleme (mesafe ekran genişliğinin %25'i üzerinde ya da hız 0,3 px/ms üzerinde) veya "Devam" / "Geri" düğmesi.
- Hareketi azalt: anlık geçiş; sayfa değişir, animasyon yok.
- RN: `ScrollView` yatay, `pagingEnabled`, `onMomentumScrollEnd` ile adım indeksi. Düğmeler `scrollTo({ x, animated: true })` çağırır. Kaydırma native; süre OS'e ait, cihazda ölçülür.

**a2. İlerleme noktası dolumu**
- Giriş: aktif nokta 6 px'ten 18 px'e uzar; önceki noktalar dolar. Uzama ve dolum `transform: scaleX` ile yapılır, genişlik ya da yükseklik değiştirilmez.
- Süre: 180 ms. Easing: `ease-out`. a1 ile aynı anda başlar, gecikme yok.
- Tetikleyici: a1 ile aynı.
- Hareketi azalt: anlık.
- RN: `Animated.View` içinde `transform: [{ scaleX }]`, native sürücü açık. Dolum rengi de aynı katmanda; renk değişimi gerekirse JS, kısa ve kritik değil.

**a3. Geri kayma (eşik altı bırakma)**
- Giriş: sürükleme eşiğin altında bırakılırsa panel 200 ms'de yerine döner. Uç adımda ileri ya da geri yönde sürüklemede direnç uygulanır (hareket %35'e iner, ardından yerine döner).
- Süre: 200 ms. Easing: `ease-out`. Yaylanma yok.
- Tetikleyici: parmağın kalkması.
- Hareketi azalt: anlık.
- RN: `Animated.timing` (`Animated.spring` kullanılmaz; overshoot üretir).

**a4. Kenar koruması ve klavye**
- Sürükleme ekran kenarının 20 px bandından başlarsa adım kaydırması başlamaz. Bu, iOS kenar geri hareketi ve Android sistem geri hareketiyle çakışmayı azaltmak için önerilir.
- Sayı klavyesi açıkken (girdi odağında) yatay kaydırma kapalıdır. Klavye kuralı: sayı klavyesinde `KeyboardDoneBar` ya da `Screen doneBar` (`CLAUDE.md`).
- RN: `ScrollView` kendi kenar bandını tanımlamaz. Kenar koruması için kaydırma alanı yan kenarlarda boşlukla sınırlandırılır ya da dış bir kapsayıcı kullanılır. **Cihazda doğrulanmalı:** kenar geri hareketiyle çakışma, iOS ve Android ayrı ayrı.

## (b) "Önerilenle başla" ve özet kartının açılışı

**b1. Basış**
- Giriş: düğme 1 → 0,98 ölçeğe küçülür, bırakılınca geri döner.
- Süre: basış 120 ms, geri dönüş 160 ms. Easing: `ease-out`.
- Tetikleyici: "Önerilenle başla" dokunuşu.
- Hareketi azalt: ölçek yok; anlık.
- RN: `Pressable` + `Animated.View` `transform: [{ scale }]`, native açık.

**b2. Özete geçiş**
- Giriş: a1 ile aynı yatay geçiş; giriş ekranından özet ekranına tek kayma. Ara ekranlar gösterilmez.
- Süre: 300 ms. Easing: `ease-out`. b1 bittikten hemen sonra başlar.
- Tetikleyici: b1 bitişi.
- Hareketi azalt: anlık.
- RN: `scrollTo({ x: 2 * width, animated: true })`. Native açık.

**b3. Özet kartının açılışı**
- Giriş: kart 8 px aşağıdan yukarı kayar ve 0'dan 1'e solar. Kart, b2 kayması sürerken 120 ms gecikmeyle başlar.
- Süre: 280 ms. Easing: `ease-out`.
- Tetikleyici: özet ekranına girişle birlikte.
- Hareketi azalt: anlık.
- RN: `Animated.View` opaklık ve `transform`, native açık.

**b4. Satır girişi**
- Giriş: dört satır 40 ms aralıkla solar (0'dan 1'e). Her satır 180 ms sürer; ilk satır kartla birlikte, son satır yaklaşık 360 ms'de başlar.
- Süre: satır başına 180 ms. Easing: `ease-out`.
- Tetikleyici: b3 ile aynı giriş.
- Hareketi azalt: anlık.
- RN: `Animated.stagger` ya da elle gecikme; opaklık native açık.

Toplam: tek dokunuştan yaklaşık 0,55 sn içinde kart ve satırlar tamamlanır. Bu, uygulama için bir hedef; kullanıcı etkisi ölçülmedi.

## (c) Kalori uyarı penceresi

**c1. Pencerenin açılışı**
- Giriş: pencere 24 px aşağıdan yukarı kayar ve 0'dan 1'e solar. Arka plan 0'dan %50 karartmaya geçer.
- Süre: 250 ms. Easing: `ease-out`.
- Tetikleyici: "Devam" dokunuşu ve girdi bir sayıysa 1000 kcal altında. Girdi boşsa ya da 1000 ve üzeriyse pencere açılmaz. Yazarken kontrol edilmez, yalnızca "Devam"da: uyarı titremesi ve yanlış alarm olmaz.
- Hareketi azalt: anlık.
- RN: RN çekirdeğindeki `Modal` (saydam) ya da `View` + `Animated`. Opaklık ve `transform` native açık. Android geri tuşu pencereyi kapatır (`onRequestClose`), adımı geri almaz. **Cihazda doğrulanmalı.**
- Klavye: sayı klavyesi açıkken "Devam" basılırsa önce klavye kapanır (`Keyboard.dismiss()`), pencere klavye kapandıktan sonra açılır. Sürenin kısa tutulması için beklemenin en çok 300 ms olması önerilir; cihazda doğrulanmalı.

**c2. "Evet"**
- Giriş: pencere 200 ms içinde kapanır (1'den 0'a solar, 16 px aşağı kayar). Ardından a1 ile sonraki adıma geçilir.
- Süre: kapanış 200 ms, geçiş 300 ms. Easing: `ease-out`.
- Tetikleyici: "Evet" dokunuşu.
- Hareketi azalt: anlık.
- RN: kapanış `Animated`, geçiş `scrollTo`. Engel yok; kayıt akışı devam eder.

**c3. "Geri dön"**
- Giriş: pencere 200 ms içinde kapanır. Odak kalori alanına döner. Girilen değer aynen kalır.
- Süre: 200 ms. Easing: `ease-out`.
- Tetikleyici: "Geri dön" dokunuşu ya da karartmaya dokunma.
- Hareketi azalt: anlık.
- RN: kapanış `Animated`, odak `TextInput.focus()`.

Kurallar: iki düğme aynı görsel ağırlıkta (ikisi de birincil ya da ikisi de ikincil). Kırmızı yok. Pencerede "Engel yok" ve bir sağlık durumu notu nötr metinle yazılır.

## (d) Kaydet onayı ve bir kez geri al

**d1. Onay penceresinin açılışı**
- Giriş: c1 ile aynı kalıp: 24 px kayma, 0'dan 1'e solma, karartma.
- Süre: 250 ms. Easing: `ease-out`.
- Tetikleyici: "Kaydet" dokunuşu, yalnızca mevcut veri varsa. İlk kurulumda onay açılmaz; doğrudan kaydedilir.
- "Yeni" kartının vurgusu statiktir (arka plan rengi), hareket yoktur.
- Hareketi azalt: anlık.
- RN: c1 ile aynı. Tasarım dosyası bu onayı ayrı bir ekran olarak gösteriyor; önerilen biçim alt pencere (bağlam kaybolmaz). Tasarımcıya bırakıldı.

**d2. Kaydetme başarılı, "bir kez geri al" bildirimi**
- Giriş: onay penceresi 200 ms'de kapanır; ardından a1 ile "Kaydedildi" adımına geçilir (300 ms). Geri al bildirimi, geçiş bittikten 0 ms sonra 250 ms içinde 8 px aşağıdan 0'dan 1'e solar.
- Bildirim sayfanın içindedir, ekranı kaplamaz ve kapatmaz.
- Süre: kapanış 200 ms, geçiş 300 ms, bildirim 250 ms. Easing: `ease-out`.
- Tetikleyici: kaydetme başarılı. Kaydetme hatasında bildirim açılmaz; yalnızca nötr metin ("Kaydedilemedi, tekrar dene") görünür, hareket yoktur.
- Erişilebilirlik: bildirim `aria-live="polite"` (web) ya da `AccessibilityInfo.announceForAccessibility` (RN) ile "Önceki programa bir kez dönebilirsin." diye duyurulur.
- Hareketi azalt: anlık.
- RN: `Animated` opaklık ve `transform`, native açık. Duyuru core API.

**d3. Geri al (tek kez)**
- Giriş: bildirim metni 200 ms'de çapraz geçişle "Önceki programa döndün." olur. "Geri al" düğmesi 200 ms'de solar ve kaldırılır. İkinci geri alma yoktur.
- Süre: 200 ms. Easing: `ease-out`.
- Tetikleyici: "Geri al" dokunuşu.
- Hareketi azalt: anlık.
- RN: iki metin katmanı opaklık ile; düğme `Animated` opaklık ve sonra gizleme. Metin ve opaklık yerine yükseklik animasyonu kullanılmaz (JS ve sıçrama riski).

**d4. Süre dolumu (24 saat, örnek)**
- Giriş: bildirim 200 ms'de solar ve kalkar. Kalan süre yalnızca dakika çözünürlüğünde metin olarak yazılır, sayaç animasyonu yoktur.
- Süre: 200 ms. Easing: `ease-out`.
- Tetikleyici: süre dolumu, ekran açıkken.
- Hareketi azalt: anlık.
- RN: süre kayıt tarihinden hesaplanır; zamanlayıcı yalnızca metni yeniler.

## Hareketi azalt (genel)

- Sistem ayarı açıksa a1–d4 anlık çalışır. Metin ve durum bilgisi hareketsiz okunur; nokta dolumu ve düğme metni son durumda kalır.
- Titreşim bu akışta yoktur; hareketi azaltma tercihi titreşimi değiştirmez (titreşim eklenmediği için sorun yok).
- RN: `AccessibilityInfo.isReduceMotionEnabled()` ve `reduceMotionChanged` olayı, çekirdek API. Kodda bu kontrol yok (`v2` raporu: arama sonucu 0). Küçük bir hook gerekir; yeni paket gerekmez.
- Web önizlemesinde `prefers-reduced-motion` ve sayfadaki "Hareketi azalt" anahtarı aynı şekilde çalışır.

## React Native uygulanabilirliği

| Hareket | Çekirdek API | Native sürücü | Not |
|---|---|---|---|
| a1, b2 yatay geçiş | `ScrollView` (`pagingEnabled`, `scrollTo`) | Kaydırma native | Süre OS'e ait; cihazda ölçülür |
| a2 nokta dolumu | `Animated` `scaleX` | Açık | Genişlik ve yükseklik kullanılmaz |
| a3 geri kayma | `Animated.timing` | Açık | Spring yok |
| a4 kenar bandı | `ScrollView` çevresi | Yok | Cihazda doğrulanmalı |
| b1, b3, b4 | `Pressable`, `Animated` | Açık | Stagger elle |
| c1–c3, d1 pencere | `Modal` (çekirdek) ya da `View` + `Animated` | Açık | Android geri tuşu, klavye sırası cihazda doğrulanmalı |
| d2, d3 bildirim | `Animated`, `AccessibilityInfo` | Açık | Duyuru çekirdek API |
| d4 süre dolumu | JS tarih hesabı | Yok | Animasyon yok |

- Yeni native paket gerekmez. `react-native-reanimated` `package.json` içinde yok ve eklenmez. Tüm hareketler `Animated` ve çekirdek API ile yapılır.
- Bu nedenle hareketler yalnızca `.ts` / `.tsx` değişikliğidir; OTA ile dağıtılabilir (`CLAUDE.md`, OTA kısıtı). Yine de dağıtımdan önce cihazda doğrulanmalıdır.
- **Cihazda doğrulanacak riskler:** (1) a4 kenar geri hareketi ile kaydırma çakışması, iOS ve Android ayrı; (2) a1 ve b2 sayfalama süresinin 250–350 ms'e oturması; (3) c1 pencere açılışında klavye kapanma sırası; (4) Android geri tuşunun açık pencere ve adım geçişiyle etkileşimi.

## Tasarımcıya ve insan kararına bırakılanlar

- c: "Geri dön" ve "Evet" düğmelerinin sırası ve görsel ağırlığı. `diyet-kurulum-v3.html` bugün "Önerilene dön" yazıyor; kullanıcı kararı "Geri dön" yönünde, metin güncellenmeli.
- d1: onay ekranı ayrı ekran mı, alt pencere mi. Önerilen: alt pencere.
- d3: geri alma süresi (24 saat örnek) ve kapsamı (program mı, menü mü, set kayıtları mı) karar bekliyor.
- Kalori eşiği 1000 kcal ve uyarı metni: diyetisyen teyidi bekliyor; `beslenme.md` §3 1200 yazıyor.
- "Önerilenle başla" özet ekranına götürüyor (tasarım ile uyumlu). Ürün, özetin atlanıp doğrudan kaydedilip kaydedilmeyeceğine karar verir.
- `ui.tsx` içindeki `useSmoothValue` süresi 420 ms ve 350 ms üst sınırını aşıyor. Bu akış 350 ms altında tutulur; genel tutarlılık kararı ayrı verilmeli.
- Dinlenme varsayılanı 60 sn spor alanı uzman onayı bekliyor; bu dosyada dinlenme animasyonu yok.

## Önizleme

`kurulum-hareket-v3.html`: 375 px tek ekran, dış bağımlılık yok. Dört adım (giriş, kalori, özet, kaydedildi), yatay sürükleme ve "Önceki adım" / "Sonraki adım" düğmeleri, "Tekrar oynat" (seçili adıma kadar hareketi baştan gösterir), "Hareketi azalt (önizleme)" ve "Açık tema" anahtarları. Kalori 900 kcal örnek değeriyle uyarı penceresini açar; "Mevcut program var" kapatılınca kaydet onayı atlanır.

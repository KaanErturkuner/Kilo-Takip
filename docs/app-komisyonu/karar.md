# App Komisyonu — Karar Taslağı (Kilo Takip, iOS)

Dört üye: pazarlama stratejisti, ASO uzmanı, yeni kullanıcı gözü, uyum ve risk denetçisi.
Bu belge yalnızca öneri içerir. App Store Connect'e onay verilmeden hiçbir metin girilmedi.

## 1. Önerilen metinler

| Alan | Öneri | Karakter | Not |
|---|---|---|---|
| Ad | Kilo Takip: Diyet & Antrenman | 29/30 | Kategori kelimeleri ad içinde; "kilo verdirir" çağrışımı yok |
| Alt başlık | Öğün, su, adım ve kalori | 24/30 | Adım verisi Apple Sağlık'tan okunur, koddan doğrulandı |
| Tanıtım metni | Öğünlerini, suyunu ve adımlarını tek yerden takip et. Yemek fotoğrafıyla besin tahmini, Mini asistan ve ana ekran widget'ı ile kaydını kolayca tut. Sakatlık filtresiyle antrenman seçimi. | ~165/170 | "Doğru", "garantili" yok |
| Anahtar kelime | beslenme,zayıflama,günlük,program,spor,egzersiz,yemek,hedef,widget,tartı,vücut,ölçü,sayaç,kas | 93/100 | Ad ve alt başlıktaki kelimeler çıkarıldı. "zayıflama" dikkat gerektirir (aşağıya bak) |
| Açıklamanın ilk 3 satırı | Kilo Takip; öğün, su ve adım kaydını tek ekranda tutar. Yemek fotoğrafından besin tahmini al, Apple Sağlık ile adımlarını bağla. Hedefini sen belirle, uygulama kaydı ve görünümü sunar. | — | "Hesap gerekir ve ücretsizdir" açıkça yazılmalı |

## 2. Ekran görüntüsü sırası (gerçek ekranlara dayanır)

1. Bugün — "Kalori, su ve antrenman halkaları tek bakışta."
2. Yemek fotoğrafı — "Yemeğinin fotoğrafını çek, öğünü kaydet."
3. Antrenman — "Bugünkü antrenmanı yapıldı olarak işaretle."
4. Kilo — "Kilo eğilimin hedefe ne kadar yakın, hemen gör."
5. Mini — "Mini günün özetini çıkarır, sorularını yanıtlar."

Not: 1 ve 3 dolu bir hesapla çekilmeli. Boş Bugün ekranı ilk izlenimi zayıflatır. Ekran görüntüleri kullanıcı tarafından çekilecek.

## 3. Kaçınılacaklar

- Sonuç vaadi: "kilo verdirir", "X kg'a kadar", "yağ yakar", "hızlı zayıfla" (1.4).
- Doğruluk ve onay iddiası: "doğru", "%99 doğru", "doktor onaylı" (1.4.1, 2.3).
- Yöntemi açıklanmamış sayı: "%30 daha hızlı" (1.4.1).
- Anahtar kelime dolgusu: detoks, kilo verme gibi terimleri tekrar tekrar kullanmak (2.3.7).
- Rakip ve Apple markaları: MyFitnessPal, Yazio, Noom, Apple Watch vb. (2.3.7).
- "En iyi", "#1", "ücretsiz" (özellik gerçekten ücretsizse açıkça yazılabilir).

## 4. Düzeltmeler (bu turda yapıldı)

- **Gizlilik politikası:** Laboratuvar dosyasının "buluta gönderilmez" olduğu doğru, ama analiz için Anthropic'e gittiği yazmıyordu. `src/miniAnalyze.ts` `analyzeLab` dosyayı base64 olarak edge fonksiyonuna gönderiyor. `site/gizlilik.html` buna göre düzeltildi.
- **Adım iddiası:** Yeni kullanıcı raporu "adım entegrasyonu yok" dedi. Kodda `src/health.ts` ve `StepsCard` var; "Apple Sağlık ile adımlarını bağla" ifadesi doğrudur.
- **Widget:** Yalnızca iOS. Mağaza metninde "iPhone ana ekran widget'ı" diye belirtilmeli, Android için yazılmamalı.
- **Diller:** Kodda TR, EN, DE, ES, AR, ZH metinleri var; mağazada hangi dillerin desteklendiği teyit edilmeli.

## 5. Açık kararlar (senin onayını bekliyor)

1. **Laboratuvar analizi için uygulama içi onay:** Analiz dosyayı Anthropic'e gönderiyor ve sağlık verisi içerir. Apple 5.1.2(i) gereği ilk kullanımdan önce açık izin istenmeli. Kodda bu akış doğrulanmadı. Onay ekranı eklensin mi?
2. **Mini'ye gönderilen kayıtlar:** `mini.ts` `context` alanında kayıt özeti gönderiyor olabilir. Hangi kayıtların gittiği teyit edilip gizlilik metni buna göre yazılmalı.
3. **Yemek fotoğrafı ve Mini için ücret:** Sunucu tabanlı; kullanım sınırı kodda görünmüyor. "Ücretsiz" yazmadan önce teyit gerekiyor.
4. **Giriş gerekli kutusu:** Uygulama hesap gerektirdiği için kutu işaretli kalmalı. İnceleyici için test hesabı bilgisi girilmeli.
5. **Fiyat:** Kodda abonelik veya satın alma yok. App Store Connect'te fiyat ayarını sen teyit etmelisin.

## 6. Uygulama adımları

1. Bu kararları onayla; onaylanan metinleri App Store Connect'te 1.0 sürümüne girerim (tanıtım, açıklama, anahtar kelime zaten dolu; ad ve alt başlık uygulama bilgisi sayfasında).
2. Site Vercel'e yayınlanır; destek ve gizlilik URL'leri girilir.
3. Ekran görüntüleri sen çekince yüklenir.

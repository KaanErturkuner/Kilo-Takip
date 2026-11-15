# Kilo Takip: Fiyatlandırma kurulumu (kesin karar)

Tarih: 2026-11-06. Girdi: `faz1/` (14 rapor) ve `faz2/` (4 temsilci oyu). Etiketler: **[K]** en az iki bağımsız kaynak, **[T]** tek kaynak ya da karar (tahmin). Kod, App Store Connect ve `knowledge/` değiştirilmedi. Tüm [T] rakamlar yayın öncesi App Store Connect ve TCMB kuruyla doğrulanmalı.

## 1. Özet karar

- **Model:** ücretsiz çekirdek + Plus + Pro abonelik, AI kotalı. Dört temsilci oyu bu modelde uzlaşıyor.
- **Token/coin: v1'de yok.** Tüketilebilir paket defter (ledger), makbuz doğrulama ve iade işi ekler. Hiçbir bölgede rakip görülmedi.
- **Reklam: v1'de yok.** Kilo ve sağlık ekranlarında Apple 5.1.3 ile çelişir; reklam geliri AI maliyetini karşılamaz.
- **Deneme: 14 gün**, Plus özellikleri, kotalı (foto 10, Mini 20, tahlil 1). 3-7 günlük iptal dalgasının dışında, AI uygulamalarında görülen 16. gün duvarının altında kalır. [T]
- **Yıllık plan varsayılan**, aylık plan aynı boyut ve görünürlükte.

**Çelişki kararları**

| # | Çelişki | Karar | Gerekçe |
|---|---|---|---|
| a | ABD/AB Plus $4,99 / €4,99 yerel rakiplerin altında | ABD Plus **$9,99**, AB **€9,99**; Pro **$14,99 / €14,99** | Diyet/kalori çıpaları: MFP $19,99, Noom ~$17, Lose It $9,99-19,99 (çelişkili) [K, us-rakip]; Lifesum €7,49, fatsecret €9,39-13,49, Gym Life ve CaloCare €9,99 [K, eu-rakip]. $4,99 hiçbir diyet çıpasında yok. Yıllık: ABD MFP $79,99, AB medyanı ~€50. |
| b | Kur: abonelik 45, maliyet 47,2 | **47,2 ₺/$** maliyet tabanı; fiyat formülü kullanılmaz | İkisi de tarihsiz. Maliyet dosyası kod okumasına dayanıyor. TCMB 6 Kasım değeri alınıp güncellenir. |
| c | Pro TR: formül ~₺295, kanıt en yüksek ₺174,99 | Pro **₺219,99/ay** [T] | Formülün 0,65 satın alma gücü çarpanı kaynaksız. Pro'ya kanıt yok; ₺219,99, formülden düşük ve bant üstünün %25 üzerinde, makul uzlaşma. 60 gün ölçülür. |
| d | Asya Plus çıpaları | Yerel çıpa, tek kaynaklı değerler [T] | JP ¥480: iki uygulama [K]. KR ₩13.900 (인아웃) tek sayfa, ₩22.000 ile çelişiyor [T]. SG: fatsecret ve MFP [K]. TW NT$349 tek kaynak [T]. Asya Pro = 2× Plus [T]. |
| e | `ANALYZE_MODEL` Sonnet mi; Mini canlı mı | Maliyet tabanı Sonnet (en kötü durum). Mini kotası yalnızca Mini canlıya alındığında satış metnine girer. | Sonnet fiyatı güvenli kılar. Haiku'ya çekmek analiz maliyetini ~%40 düşürür; kalite testi sahibine ait. Mini çağrısı ~$0,0006, fiyatı etkilemez. |

Bölge fiyatlarında kural: **yerel rakip bandının medyanı ya da alt-orta**; yıllık, yerel yıllık medyana göre; Apple basamağına yuvarlanır. USD formülü yalnızca kontrol içindir. Rakip verisi yalnızca faz1 raporlarından alındı; `docs/inovasyon/` kaynakları kullanılmadı.

## 2. Model ve katmanlar

| Özellik | Ücretsiz | Plus | Pro |
|---|---|---|---|
| Kilo, öğün, antrenman, su, adım, geçmiş, manuel kayıt | Sınırsız | Sınırsız | Sınırsız |
| Trend grafikleri, dışa aktarma (CSV/PDF) | Temel | Tam | Tam |
| Yemek fotoğrafı AI (ay) | 5 | 100 | 200 |
| Mini mesaj (ay)* | 10 | 100 | 200 |
| Tahlil analizi AI (ay) | Yok | 4 | 15 |
| Sakatlık filtresi | Var, AI çağrısı ayda 10 | Var | Var |
| Haftalık AI özeti | Yok | Yok | Var |

\* Mini canlı değilse Mini satırı paywall'da gösterilmez. Sakatlık filtresi ücretsiz ve kesilmez. AI çağrısı tavanı dolunca statik güvenlik metni gösterilir.

**Gerekçe**
- Çekirdek ücretsiz kalır: kilo, öğün, su ve antrenman kaydı ücretli yapılmaz. Ücretli katman yalnızca sunucu maliyeti olan AI özellikleridir.
- Birim maliyet (maliyet.md, [K] kod ve doğrulanmış model fiyatları): foto $0,00046-0,0011; Mini $0,00057-0,0012; tahlil $0,015-0,045.
- **Tepe kullanım (kota dolu):** Ücretsiz ~$0,06; Plus **$0,41**; Pro **$1,19** (tahlil 15 × $0,045 baskın; haftalık özet için $0,05 rezerv [T]). Tipik Plus ~$0,16.
- abonelik.md'deki $1,6 / $3,5 değerleri birim maliyeti yaklaşık 10 kat yüksek tutuyor. Kaynaksız olduğu için reddedildi.

## 3. Bölge fiyat tabloları

Fiyatlar KDV dahil gösterilir; ABD'de vergi hariç gösterilir, eyalet vergisi eklenir. Deneme her bölgede 14 gün, Plus özellikleri. Yıllık indirim = 12 × aylık'a göre.

**ABD (USD)**

| Plan | Aylık | Yıllık | Yıllık indirim | Etiket |
|---|---|---|---|---|
| Plus | $9,99 | $59,99 | %50 | [K] |
| Pro | $14,99 | $99,99 | %44 | [T] |

Rakip: MFP $19,99 / $79,99; Fitbod $12,99-15,99 / $79,99-95,99 [K]. Pro yıllık, en yüksek rakip yıllığının üstünde. Pro'da pazar kanıtı yok.

**AB (EUR)**

| Plan | Aylık | Yıllık | Yıllık indirim | Etiket |
|---|---|---|---|---|
| Plus | €9,99 | €49,99 | %58 | [K] |
| Pro | €14,99 | €79,99 | %56 | [T] |

Rakip: Lifesum €7,49 / €49,99; fatsecret €9,39-13,49 / €35-53,90; Gym Life ve CaloCare €9,99 [K]. MFP FR €9,99 veya €21,99 (çelişkili). Ülke bazlı fark 2018/302 hukuki kontrolüne bağlı; tek euro fiyatı kullanılır.

**Türkiye (TL)**

| Plan | Aylık | Yıllık | Yıllık indirim | Etiket |
|---|---|---|---|---|
| Plus | ₺149,99 | ₺999,99 | %44 | [K] |
| Pro | ₺219,99 | ₺1.699,99 | %36 | [T] |

Plus aylık: doğrulanmış 5 TR aylık değerin medyanı (₺69,99-174,99). Plus yıllık: 5 değerin medyanı (₺499,99-1.199,00) [K, tr-rakip sayfa değerleri]. %44 indirim TR'ye özgü: yüksek enflasyonda yıllık fiyat sabitliği değerlidir. Yıllık görünüm: "₺999,99 / yıl (aylık yaklaşık ₺83)".

**Japonya (JPY)**

| Plan | Aylık | Yıllık | Yıllık indirim | Etiket |
|---|---|---|---|---|
| Plus | ¥480 | ¥3.980 | %31 | [K] aylık, [T] yıllık |
| Pro | ¥960 | ¥7.960 | %31 | [T] |

Aylık: あすけん ve FiNC ¥480 [K]. Yıllık: あすけん ¥3.980 / ¥4.400 çelişkili; düşük değer alındı.

**Güney Kore (KRW)**

| Plan | Aylık | Yıllık | Yıllık indirim | Etiket |
|---|---|---|---|---|
| Plus | ₩13.900 | ₩67.900 | %59 | [T] |
| Pro | ₩27.800 | ₩135.800 | %59 | [T] |

Çıpa: 인아웃 ₩13.900-14.900 aylık, normal yıllık ₩67.900. Kalori Takip ₩22.000 ile çelişiyor, tek kaynak.

**Singapur (SGD)**

| Plan | Aylık | Yıllık | Yıllık indirim | Etiket |
|---|---|---|---|---|
| Plus | S$13,98 | S$68,98 | %59 | [K] aylık, [T] yıllık |
| Pro | S$27,96 | S$137,98 | %59 | [T] |

Çıpa: fatsecret S$13,48-19,48, MFP S$14,98-29,98 aylık [K].

**Tayvan (NTD)**

| Plan | Aylık | Yıllık | Yıllık indirim | Etiket |
|---|---|---|---|---|
| Plus | NT$349 | NT$1.990 | %52 | [T] |
| Pro | NT$698 | NT$3.980 | %52 | [T] |

Çıpa: 30天內減重 NT$340 aylık, NT$1.990 yıllık; tek kaynak, mağaza "$310" ile çelişiyor.

## 4. Kota ve AI maliyet güvencesi

1. **Kota sunucuda sayılır.** Kodda kota sayacı yok (maliyet.md §6). Plus satışından önce Supabase'de hak tablosu kurulur. İstemci kontrolü tek başına yeterli değil.
2. **Kota kamera açılmadan önce kontrol edilir** (akis.md Anı 3). Dolu kotada fotoğraf gönderilmez, rıza sorulmaz.
3. **Çevrimdışı tolerans:** son doğrulanmış hak kısa süre geçerli sayılır; kullanıcı çevrimdışı diye kilitlenmez.
4. **Küresel bütçe tavanı B** (USD/ay, sahibi belirler). Kapasite = B / kullanıcı başı maliyet. Örnek: B = $10 ile orta kullanıcı ($0,122) ~82 kişi. B'nin %80'ine ulaşınca ücretsiz AI kapanır, yalnızca Plus/Pro açık kalır.
5. **Kullanıcı başı tavan:** sakatlık AI ayda 10 çağrı (Sonnet ile ~$0,04); diğerleri katman kotası.
6. **Model:** `ANALYZE_MODEL` canlı değeri okunur. Sonnet'te kalınır ya da Haiku'ya çekilir (kalite testiyle). Sakatlık için Haiku testi yapılır; maliyet ~%95 düşer.
7. **Ölçüm:** ilk 30 gün gerçek token ölçülür. Ortalama sapma ±%25'i aşarsa kota yeniden hesaplanır.
8. **Marj:** Apple %15 ile net Plus ~%5 (tepe maliyet/net gelir), Pro ~%9. Apple %30 ile Plus ~%6, Pro ~%11. Fiyat pazara göre belirlenir; maliyet yalnızca kotayı sınırlar.

## 5. Ödeme anları ve kullanıcıya sorulma

**Ekran sırası** (akis.md ile aynı):
1. **Anı 1-2** (ilk açılış, ilk Mini): paywall yok.
2. **Anı 3, foto kotası bitti:** "Fotoğrafla ekle" dokunuşunda kota kontrolü yapılır. Dolu ise alt sayfa açılır.
3. **Anı 4, deneme bitti:** ilk açılışta bir kez kapatılabilir şerit. Kapatılırsa bir daha çıkmaz.
4. **Anı 5, Ayarlar:** "Abonelik: Ücretsiz" ya da "[Plan] · yenileme [tarih]".

Bir oturumda en fazla bir paywall. AI hiç kullanılmayan kullanıcıya satış gösterilmez.

**Paywall sırası:** durum başlığı → ücretsiz kalanlar → ücretli olanlar (ölçülebilir) → planlar (yıllık seçili, aylık aynı boyut) → "Planı başlat" → iki eşit ikincil seçenek → alt bağlantılar (Geri yükle, Kullanım koşulları, Gizlilik).

**Metinler**

| Yer | TR | EN |
|---|---|---|
| Anı 3 | Bu dönemki fotoğraf tahmin hakkın doldu. Yenilenme: [tarih]. Öğünlerini elle eklemeye devam edebilirsin. | You've used this period's photo estimates. They renew on [date]. You can keep adding meals by hand. |
| Anı 4 | Deneme süren bitti. Ücretli özellikler kapandı; kayıtların olduğu gibi duruyor. | Your trial has ended. Paid features are off, and your records are unchanged. |
| Deneme satırı | 14 gün ücretsiz, sonra ₺149,99/ay. | 14 days free, then $9.99/month. |
| Yenileme (3.1.2) | Dönem sonunda otomatik yenilenir. İstediğin zaman App Store'dan iptal edebilirsin. | Renews automatically each period. Cancel anytime in App Store settings. |
| İkincil (eşit) | Şimdi değil / Ücretsiz devam et | Not now / Continue free |

**Yasak ifadeler:** "son fırsat", "bugün", "kaçırıyorsun", "bırakma", sahte geri sayım, kanıtsız indirim, sonuç vaadi ("garantili", "kilo verdirir").

**Erişilebilirlik:** düğmeler en az 46 pt; plan kartı tek etiket ("Yıllık, [fiyat], seçili"); seçim yalnızca renkle değil; hareket azaltma açıksa animasyonsuz.

## 6. Kur ve güncelleme kuralı

- Taban kur 47,2 ₺/$ (TCMB 6 Kasım satış kuruyla doğrulanır). Kur fiyat formülünde kullanılmaz; maliyet ve net gelir raporunda kullanılır.
- **TR:** her 6 ayda gözden geçirme ya da TÜFE birikimi %15'i geçerse güncelleme (aylık %2,58 ile yaklaşık 6 ay). Yerel çıpa bandı değişirse fiyat yeniden kurulur.
- **ABD, AB, Asya:** 12 ay sabit. Kur %15'ten fazla oynarsa gözden geçirilir.
- Fiyat artışı yılda en fazla bir kez, en az 30 gün önce uygulama içi ve e-posta ile. Apple onay akışı App Store Connect'te doğrulanır (kaynaklar çelişkili).
- Mevcut aboneler dönem sonuna kadar eski fiyatta. Yeni fiyat yalnızca yeni kayıtlara uygulanır.
- Kota düşürme fiyat artışı sayılır: mevcut dönem bitene kadar eski kota, 30 gün önceden bildirim.

## 7. Apple ve Google uyumu

- **3.1.1:** v1'de yalnızca abonelik. Coin ve kredi yok; AI kotası abonelikle gelir.
- **3.1.2(a):** deneme 14 gün, 7 günün üstünde; uygun.
- **3.1.2(c):** paywall'da ne alındığı yazılır. Faturalanan tutar en belirgin fiyattır; aylık eşdeğer ikincil konumda.
- **Yanıltıcı fiyat:** ilgili kurallar 2.3.1(a) ve 3.1.2(c). Önceki raporda atfedilen 3.2.2 maddesi kurala karşılık gelmiyor; düzeltildi.
- **Geri yükleme** paywall ve Ayarlar'da zorunlu.
- **İptal metni:** "İptal: iPhone Ayarlar > [Apple Kimliğin] > Abonelikler > Kilo Takip. İptal dönem sonuna kadar kullanımı sürdürür. Verilerin silinmez; Ücretsiz katmanda kalırsın." Uygulama içinde "Aboneliği yönet" App Store'a yönlendirir.
- **İade metni:** abonelik.md §5'teki "kısmi iade yapılmaz" ifadesi AB'deki 14 gün cayma hakkı ile çelişebilir; avukat kontrolüne girer.
- **Komisyon:** Apple Küçük İşletme %15 (yıllık $1 milyon altı, uygunluk doğrulanacak). Standart %30 ilk yıl, sonra %15. Net hesaplar %15 ile yapılır, %30 stres testi yapılır.
- **Google Play:** abonelik %15 [K, uyum §4]. İkinci kaynağın farklı oran vermesi nedeniyle Play Console'dan doğrulanır.
- **Almanya:** çevrimiçi iptal düğmesi (BGB § 312k) uygulama içi iptal gerektirip gerektirmediği hukuk görüşüne bağlı. Almanya'dan trafik açılmadan önce karar verilir.
- **ATT:** izleme ve IDFA yok; ATT istenmez. Reklam yok.

## 8. Gizlilik, rıza ve paywall sırası

1. Kota kontrolü (sunucu). Kota doluysa yalnızca paywall; veri gönderilmez, rıza sorulmaz.
2. Kota varsa ve rıza yoksa native Alert ile rıza. Metin fotoğraf ve Mini verisinin Anthropic'e (ABD) gittiğini açıkça söyler.
3. Rıza reddedilirse paywall açılmaz; yalnızca "rıza verilmedi" mesajı.
4. Paywall, Alert kapandıktan sonra açılır; ikisi aynı anda açılmaz.
5. Tahlil analizi için ayrı, özellik bazlı rıza (sağlık verisi).
6. Rıza metni satış dili içermez; hiçbir fiyat ya da teklif geçmez.
7. Gizlilik metni: "Sağlık verilerin reklam için kullanılmaz" cümlesi reklam olmadığı için yazılabilir. AB için GDPR Art. 9 açık rıza ve aktarım mekanizması hukuk kontrolünden geçer. Asya'da sağlık verisi gizliliği fiyatlandırmanın parçasıdır.

## 9. Açık kararlar (sahibinin vermesi gerekenler)

1. App Store Connect: Küçük İşletme uygunluğu, tüm bölgelerdeki Apple basamakları, ABD ve AB fiyat onayı.
2. Deneme 14 gün mü (abonelik.md'deki 7 gün değişti); yıllık varsayılanı.
3. `ANALYZE_MODEL` canlı değeri; tahlil ve sakatlık için Sonnet ya da Haiku kararı.
4. Mini canlı mı; Mini kotası paywall'a girsin mi.
5. TR Pro ₺219,99 ve Asya fiyatları (tek kaynaklı ya da kanıtsız; test edilecek).
6. Kur: TCMB 6 Kasım değeri ve 47,2 onayı.
7. Küresel AI bütçe tavanı B ve kullanıcı başı tavanlar.
8. Ücretsiz kota (5 foto, 10 Mini ayda) onayı.
9. Hukuk: iade, iptal ve deneme metinleri; AB 14 gün cayma; Almanya iptal düğmesi; GDPR Art. 9; KVKK; tahlil rıza metni.
10. Coin ve token: v2 kararı ertelendi; token.md reddedildi.
11. Google Play komisyon tablosu.
12. Telemetri: 30 gün ölçüm sonrası kotaların yeniden hesaplanması.

## 10. Yayın öncesi doğrulama

- [ ] TCMB USD/TRY alındı; taban kur yazıldı.
- [ ] App Store Connect'te her bölgenin fiyat basamağı, aylık/yıllık ve deneme süresi bu dosyadaki tablolarla eşleşiyor.
- [ ] Apple Küçük İşletme uygunluğu ve net gelir hesabı yapıldı.
- [ ] Google Play komisyon tablosu ve abonelik fiyatları doğrulandı.
- [ ] Paywall: fiyat, süre, otomatik yenileme, iptal, deneme sonrası ücret, Kullanım Koşulları, Gizlilik, Geri yükle görünür (3.1.2).
- [ ] Yasak ifade taraması yapıldı (akis.md §5).
- [ ] Sunucu kota sayacı ve küresel bütçe tavanı çalışıyor; kota kamera açılmadan kontrol ediliyor.
- [ ] `ANALYZE_MODEL` değeri kayıt altında; maliyet tablosu buna göre güncellendi.
- [ ] Gizlilik metni: Anthropic aktarımı, rıza, reklam cümlesi.
- [ ] Hukuk onayı: abonelik ve iade metni, GDPR, KVKK, Almanya iptal düğmesi.
- [ ] IAP modülü native build ile çıkıyor (OTA ile gönderilmez); paywall bayrakla kapalı başlıyor.
- [ ] `npx tsc --noEmit` temiz; paywall gerçek cihazda (web'de klavye ve satın alma doğrulanamaz) test edildi.
- [ ] İlk 30 gün ölçüm takvimi tanımlandı.

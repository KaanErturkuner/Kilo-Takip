# Türkiye oyu: Kilo Takip fiyatlandırması (Faz 2)

Tarih: 2026-11-06. Etiketler: [faz1/dosya] = faz1 dosyasından alındı. [doğrulanmadı] = kaynağı açılmadı, tek kaynaklı ya da çelişkili. App Store Connect ve Apple belgeleri bu oturumda açılmadı.

## 1. Model: abonelik (Plus ve Pro)

- **Abonelik.** Doğrulanan 6 TR uygulamasının 5'i abonelik ya da abonelik + ömür boyu modeli kullanıyor [faz1/tr-rakip §1]. Kota tabanlı Plus/Pro, AI'nin değişken maliyetini fiyata bağlar [faz1/abonelik §1].
- **Token/coin: hayır.** Beş pazarın hiçbirinde doğrulanmış AI kredi paketi yok [tr-rakip §3, eu-rakip, us-rakip, asya-rakip]. US'te kredi/kota geçişleri tepki çekti [us-davranis §4]. TR'de "tuzak" algısı var [tr-davranis §4]. token.md'nin rakip verisi faz1 dışı kaynaktan [doğrulanmadı].
- **Reklam: Faz 2'de hayır.** Kilo, öğün, su ve adım ekranlarında reklam Apple 5.1.3 ile çelişir [reklam §0]. Reklamın MAU başına geliri $0,03-0,05 [reklam §4], yani AI maliyetini karşılamaz. TR eCPM değerleri tahmin [reklam §4].
- **Bileşim:** ücretsiz çekirdek, Plus, Pro. Reklam olmadığı için reklam kaldırma satın alımı gerekmez.

## 2. Fiyat önerisi (TL, KDV dahil, Apple basamağı doğrulanmadı)

| Katman | Aylık | Yıllık | Yıllık avantajı |
|---|---|---|---|
| Plus | ₺149,99 | ₺1.199,99 | 8 ay, %33 |
| Pro | ₺249,99 | ₺1.999,99 | 8 ay, %33 |

**Plus:** abonelik formülü (USD × kur × 0,65) 146-153 TL verir, kur 45 ya da 47,2 alınsa da [abonelik §2, maliyet §2]. ₺149,99 bu sonuçla tutarlı. Doğrulanan aylık TR bandı ₺69,99-174,99, yıllık bandı ₺499,99-1.199,00 [tr-rakip §1]. ₺149,99 bandın üst-orta kısmında, yıllık ₺1.199,99 bandın üst sınırında.

**Pro:** formül 292-299 TL verir, ama TR'de doğrulanan en yüksek aylık fiyat ₺174,99. Bu yüzden ₺249,99'a çekildi. Pro için TR'de rakip kanıtı yok. Yıllık ₺1.999,99 doğrulanmış bandın dışında; ilk 60 gün dönüşüm ve kota ölçülmeli.

**Maliyet kontrolü** [maliyet §4-5, Haiku/Sonnet fiyatı doğrulanmadı]: orta kullanıcının AI maliyeti ≈ $0,12 (₺5,8), yoğun ≈ $0,44 (₺21). Tepe kullanım (kota dolu): Plus ≈ $0,41, Pro ≈ $1,14. abonelik §1'deki $1,6 ve $3,5 rakamları bu çağrı başı değerlerden çıkmıyor; reddedildi. Fiyat AI maliyetine göre değil pazara göre belirlendi; AI için marj bol.

**Net gelir:** Plus aylık ₺149,99, KDV %18 varsayımıyla (doğrulanmadı) ≈ ₺127 net; Apple %15 (küçük işletme) ile ≈ ₺108, %30 ile ≈ ₺89. Küçük işletme uygunluğu App Store Connect'te doğrulanmalı [uyum §4].

**Deneme:** Plus 7 gün, kotalı [abonelik §3]. TR için veri yok [doğrulanmadı]; eu/us verisi 17 gün ve üzeri denemeyi öneriyor [us-davranis §7], test edilmeli.

**Yıllık gösterimi:** fiyat ana metin, aylık eşdeğer ikincil ve parantez içinde [akis §1, uyum §1].

## 3. TL kuru ve enflasyon: güncelleme kuralı

- Veri: Ekim 2026 aylık TÜFE %2,58, yıllık %29,77 [tr-davranis §1, haber aktarımı, TÜİK doğrulanmadı]. USD/TRY bu oturumda bulunamadı [doğrulanmadı]. abonelik 45, maliyet 47,2 kullanıyor; ikisi de tarihsiz.
- **Kural:**
  1. Her ay TCMB USD/TRY alınır. Formül sonucu ₺149,99'dan %15'ten fazla sapıyorsa yeni Apple basamağına geçilir.
  2. Her 6 ayda bir gözden geçirme. Son fiyat tarihinden beri TÜFE birikimi %15'i geçerse güncelleme yapılır (aylık %2,58 ile yaklaşık 6 ay).
  3. Fiyat artışı yılda en fazla bir kez, 30 gün önceden bildirimle [abonelik §4].
  4. Mevcut aboneler dönem sonuna kadar eski fiyatta. Apple'ın akışı doğrulanmalı; kaynaklar çelişkili [tr-davranis §2].
- **Reddedilen:** abonelik §4'teki "ilk 12 ay sabit" kuralı. Yıllık %29,77 enflasyonda 12 ay sabit fiyat reel değerin yaklaşık %23'ünü eritir.

## 4. Kaynak değerlendirmesi

**Kullanıldı:**
- tr-rakip §1 (sayfadan okunan 6 uygulama).
- tr-davranis §1 (TÜFE, haber kaynaklı, orta güven).
- abonelik §1-4 (katman, kota, deneme, 3.1.2 kontrol listesi). uyum ile tutarlı.
- maliyet §4 işlem maliyetleri (kod okumasına dayanıyor).
- uyum §1-2 (Apple 2.3.1(a), 3.1.1, 3.1.2).
- us-davranis §1 ve eu-davranis §6 (AI aboneliklerinde yıllık tutunma daha yüksek; yön olarak kullanıldı, tarihleri karışık).

**Reddedildi:**
- tr-rakip §2 arama özetleri (Rove ₺249,99, Fit Records ₺399,99, Suu ₺59,99).
- tr-rakip Yazio ₺959,99 yıllık: aynı sayfada ₺79,99 yıllık IAP ile çelişiyor.
- tr-davranis DHV %5 (tek kaynak, 2026 tarihi yok); KDV %20 (tarihsiz).
- tr-davranis §5 %76 aylık tercihi (küresel, tarihsiz) ve §4 Deloitte 2022.
- abonelik §6 "999 TL" AI fiyatı (blog, doğrulanmadı).
- token.md ve reklam.md rakip fiyatları (Kalori Takip ₺79,99, Diyet 7/24 ₺29,99 vb.): faz1 dışı kaynak.
- eu-davranis §2 DMA komisyon kademeleri (kaynaklar çelişkili).
- Abonelik kuru 45 ₺/$: doğrulanmadı.

## 5. Diğer bölgelere tek itiraz (ABD temsilcisi)

ABD Plus $4,99 ve Pro $9,99 [abonelik §2] en ucuz çapa olarak alınmamalı. us-rakip'te MyFitnessPal Premium $19,99/ay ve $79,99/yıl, Fitbod $12,99-15,99/ay, Noom yıllık $209. Kilo Takip AI içerdiği için ABD'de $6,99 test edilmeli. Bu, TR fiyatının formülle hesaplanmasını değiştirmez.

## 6. Açık noktalar

- USD/TRY ve TCMB kuru (bu oturumda alınamadı).
- Apple TR fiyat basamakları ve DHV/KDV oranı (resmi kaynak yok).
- Pro için TR pazar kanıtı yok.
- Sakatlık çağrısı ücretsiz kalacak; Sonnet ile çağrı başı $0,0042 [maliyet §4]. Ücretsiz kullanıcı için 20 çağrı/ay ≈ $0,08. Model kararı ürün ve kalite testi gerektirir.
- Haiku 5.5 birim fiyatı bu oturumda yeniden açılmadı [maliyet §2].

# ABD oyu: Kilo Takip fiyatlandırması (Faz 2)

Tarih: 2026-11-06. Temsilci: ABD. Kaynak: yalnızca `docs/ucret-kurulu/faz1/` dosyaları. Web'den yeniden çekim yapılmadı.
Etiketler: [D] faz1'de resmi kaynakla doğrulanmış, [K] kısmen doğrulanmış veya çelişkili, [T] tahmin.

## 1. Model: Ücretsiz çekirdek + abonelik (Plus/Pro) + aylık AI kotası

- **Abonelik:** AI maliyeti aylık ve tekrarlayan (maliyet.md §5: orta kullanıcı $0,122/ay, yoğun $0,443/ay). Tekrarlayan gelir bu maliyeti yapısal olarak karşılar. [T]
- **Coin/token: v1'de yok.** Tüketilebilir paket ledger, sunucu makbuz doğrulama ve iade işi getirir (token.md §3). us-rakip.md'de ABD'de coin modeli kullanan fitness uygulaması görülmedi.
- **Ömür boyu: yok.** Hevy ($74,99) ve Strong ($99,99) ömür boyu satıyor ([K], us-rakip.md), ama AI maliyeti taşımıyorlar. Model fiyatı Haiku ile Sonnet arasında ~20 kat değişiyor (maliyet.md §8); sınırsız AI'ya sabit fiyat riskli. [T]
- **Reklam: v1'de yok.** Kilo ve sağlık verisi gösteren ekranlarda reklam yasak (reklam.md §0, Apple 5.1.3).

## 2. Fiyat önerisi (USD)

| Katman | Aylık | Yıllık | Yıllık indirim | Kota (faz1 abonelik.md) |
|---|---|---|---|---|
| Ücretsiz | $0 | - | - | Foto 5/ay, Mini 10 mesaj/ay |
| Plus | $4,99 | $39,99 | %33 | Foto 100, Mini 100, tahlil 4 /ay |
| Pro | $9,99 | $79,99 | %33 | Foto 200, Mini 200, tahlil 15 /ay, haftalık AI özeti |

- **Deneme:** 7 gün, Plus özellikleri. Yıllık seçenek varsayılan olarak öne çıkar (akis.md §1, onay bekliyor).
- **Ömür boyu:** önerilmiyor (bkz. §1).
- **Gerekçe:** ABD fitness/kalori uygulamaları aylık $2,99–$19,99 bandında (us-rakip.md, çelişkili değerler). Plus alt uçta kalır. Net gelir (Apple %30 ilk yıl): Plus $3,49, Pro $6,99. Yoğun kullanıcı maliyeti Plus $0,44, Pro üst senaryoda $0,93 (maliyet.md §5 ve §4). Marj her iki katmanda açık.
- **Yıllık indirim:** %33, yani 8 aylık fiyat (abonelik.md §2). Yıllık fiyat aylık fiyatın 12 katının %33 altı; Apple'da ve paywall'da aylık eşdeğer ikincil konumda kalır (uyum.md §1).
- **Vergi:** ABD fiyatları genelde vergi hariç gösterilir [Düşük, us-davranis.md §5]. Paywall: "vergiler eyalete göre eklenebilir". abonelik.md'deki "KDV/vergi dahil" ABD için geçersiz.

## 3. Tutarlılık (EU, TR, Asya)

- **AB:** abonelik.md €4,99/€9,99 ile $ paritesini kullanıyor. eu-davranis.md fiyatların vergi dahil gösterildiğini belirtiyor. Aynı rakam AB'de daha düşük net gelir getirir. AB temsilcisiyle net-eşdeğer hesabı yapılmalı.
- **TR:** abonelik.md ₺149,99 değerini USD × 45 × 0,65 ile üretiyor. maliyet.md ise 47,2 kullanıyor; iki kur tutarsız ve tarihsiz. tr-davranis.md'ye göre Apple'ın $0,99 katmanı 16,99 TL [İ]; bu, formülden çok düşük.
- **Asya:** abonelik.md KR ₩5.900 (~$4,33) ve JP ¥600 (~$3,79) öneriyor. asya-rakip.md'de yerel KR rakipleri ₩13.900–22.000 (~$10–16) fiyatlıyor. KR fiyatı yerel bandın üçte biri.
- **Sonuç:** Fiyatlar USD paritesi, formül ve yerel bant arasında bağlanmamış. Bölge fiyatları aynı yöntemle yeniden kurulmalı.

## 4. Rakamların değerlendirmesi

**Kullanıldı:**
- Apple Küçük İşletme %15 (yıllık $1M altı); standart %30 ilk yıl, %15 sonrası: uyum.md §4 [D].
- IAP kredisi süresiz kalabilir: uyum.md §1 (3.1.1) [D]. Abonelik paywall kuralları: uyum.md §1 [D].
- Haiku 5.5 $0,10/$0,50, Sonnet 5.5 $2/$10: maliyet.md §2 (kaynak platform.claude.com; bu turda yeniden çekilmedi). Orta ve yoğun toplamlar yeniden hesaplandı, tutarlı.
- Forrester 2025: ABD yetişkinlerinin ~yarısı abonelik iptal etmiş [K] (us-davranis.md §2). RevenueCat 2026: yıllık iptal edenlerin %95'i geri dönmüyor [K] (us-davranis.md §6).

**Reddedildi veya kullanılmadı:**
- us-davranis.md §2: "%41 yorgunluk", CNET ve Reviews.org (URL yok) [Düşük]; Liftoff vendor verisi; Kanada tezi (CAD); 2014 Branchfire; "$29'dan $750'ye" (tek blog).
- Hevy aylık ($2,99 / $3,99) ve Strong değerleri: çelişkili, aralık olarak kullanıldı.
- Lose It! ömür boyu ($149–299), Cal AI ($29,99–49,99): doğrulanmadı.
- abonelik.md §5 "aylık eşdeğer göstermek yasaktır": uyum.md bunu yasak değil, ikincil konum olarak yazıyor.
- abonelik.md Plus tepe ~$1,6 ve foto $0,005: maliyet.md'den ~10 kat yüksek, kaynaksız. Yalnızca stres testi.
- reklam.md ABD eCPM: tahmin, ölçülmedi.

**Çelişkiler (karar öncesi kapatılmalı):**
- **Deneme:** us-davranis.md §7 "17 gün ve üzeri" öneriyor; aynı kaynağın başlığı "AI uygulamaları 16. günde duvara çarpıyor" diyor. 7 gün başlanır, 14 gün A/B ile test edilir. [T]
- **Ücretsiz kota:** abonelik.md foto 5/ay, token.md 3/gün, reklam.md 20/gün. Bu raporda abonelik.md (5/ay) alındı.
- **Mini:** akis.md "Mini'nin model bağlantısı kapalı" diyor; maliyet.md Mini'yi canlı varsayıyor.

## 5. Diğer temsilcilere tek itiraz

Üç bölge de yerel fiyatı USD paritesinden türetiyor (TR: ×45×0,65; AB: € = $; Asya: formülsüz) ve kendi rakip bandıyla karşılaştırmıyor. KR ₩5.900 yerel rakiplerin üçte birine denk; TR ₺149,99 Apple'ın kendi TL katmanlarıyla uyumsuz olabilir; AB €4,99 vergi dahil gösterildiğinde net gelir ABD'den düşüktür. Her bölge fiyatını yerel rakip bandı ve Apple fiyat tablosu ile doğrulasın, sonra ABD tabanına göre yeniden hesaplasın.

## 6. Açık kararlar

1. App Store Connect'te ABD katman fiyatlarının teyidi (bu rapor erişmedi).
2. Yıllık varsayılanı ve 7 gün deneme onayı.
3. `ANALYZE_MODEL` secret değeri: Sonnet mi Haiku mu (maliyet.md §9). Tahlil ve sakatlık maliyeti buna bağlı.
4. Mini canlı mı?
5. Hukuk: iade ve yenileme metni (uyum.md §5, abonelik.md §5), eyalet vergisi.

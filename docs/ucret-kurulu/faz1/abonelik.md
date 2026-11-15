# Kilo Takip: Abonelik Paketi (Faz 1)

Tarih: 2026-11-06. Etiketler: **[D]** resmi kaynakla doğrulanmış, **[K]** kısmen doğrulanmış (üçüncü taraf / çelişkili), **[T]** tahmin. Tüm [T] rakamlar yayın öncesi App Store Connect ve gerçek kullanım verisiyle kalibre edilmeli.

## 1. Katmanlar ve özellik dağılımı

Üç katman: **Ücretsiz / Plus / Pro**.

| Özellik | Ücretsiz | Plus | Pro |
|---|---|---|---|
| Kilo, öğün, antrenman, su, adım (manuel) | Sınırsız | Sınırsız | Sınırsız |
| Yemek fotoğrafı AI | 5/ay | 100/ay | 200/ay |
| Mini (AI asistan) | 10 mesaj/ay | 100 mesaj/ay | 200 mesaj/ay |
| Tahlil analizi (AI) | Yok | 4/ay | 15/ay |
| Trend grafikleri, dışa aktarma (CSV/PDF) | Temel | Tam | Tam |
| Haftalık AI özeti | Yok | Yok | Var |

**Neden bu dağılım**
- Çekirdek özellikler (manuel takip) ücretsiz kalır. Bunları kilitlemek hem Apple'da hem kullanıcı güveninde risk oluşturur. [T]
- Maliyet, AI özelliklerinden gelir. Tahlil en pahalı çağrıdır, bu yüzden Ücretsiz katmanda yok ve Plus'ta düşük tutuldu.
- **Birim maliyet [T]:** foto çağrısı ~$0.005, Mini mesajı ~$0.01, tahlil ~$0.03 (hafif model ve prompt caching varsayımıyla).
- **Tepe kullanım maliyeti [T]:** Plus ~$1.6/ay, Pro ~$3.5/ay. Ortalama kullanıcı kotanın %30-40'ını kullandığı varsayımıyla katman marjı pozitif kalır.
- Pro, yoğun AI kullanıcısını tutmak için vardır; kota dolunca Plus'a geçiş önerilir, sert kesinti yapılmaz.

## 2. Yerel fiyat önerisi

Apple fiyat basamaklarına yuvarlanır. Fiyatlar KDV/vergi dahil gösterilir.

| Bölge | Plus aylık | Plus yıllık | Pro aylık | Pro yıllık | Etiket |
|---|---|---|---|---|---|
| ABD | $4.99 | $39.99 | $9.99 | $79.99 | [T] baz fiyat |
| AB (Euro) | €4.99 | €39.99 | €9.99 | €79.99 | [T] ABD ile paralel |
| Türkiye | ₺149,99 | ₺1.199,99 | ₺299,99 | ₺2.399,99 | [T] kur 45 ₺/$ varsayımı, 3 ayda bir güncelle |
| Japonya | ¥600 | ¥4.800 | ¥1.200 | ¥9.600 | [T] |
| Güney Kore | ₩5.900 | ₩49.000 | ₩11.900 | ₩99.000 | [T] |
| Hindistan | ₹199 | ₹1.499 | ₹399 | ₹2.999 | [T] satın alma gücü indirimi |

**Türkiye kuralı [T]:** TL fiyatı = USD fiyatı × kur × 0,65 (satın alma gücü indirimi), sonra Apple basamağına yuvarla. Kur oynadığında fiyat %15'ten fazla sapınca güncelle; yeni fiyat yalnızca yeni kayıtlara uygulanır.

**Yıllık indirim:** %33 (yıllık = 8 ay aylık fiyat, yani 4 ay bedava). Tüm bölgelerde sabit. Rakip kıyası: Lose It! yıllık $39.99 [K] ve Cal AI yıllık $29.99-49.99 [K]. Plus yıllık bu bantta.

## 3. Deneme süresi

**Karar: 7 gün, Plus özellikleri, kısıtlı kotayla** (foto 10, Mini 20 mesaj, tahlil 1). [T]
- 3 gün çok kısa: kullanıcı bir hafta boyunca öğün kaydı yapmadan değeri görmez. Cal AI 3 gün deneme veriyor [K].
- 14 veya 30 gün: AI maliyeti ve deneme kötüye kullanımı artar.
- Apple kuralı [D, doğrula]: Bir Apple Kimliği bir abonelik grubunda bir kez deneme alır.

**Deneme sonrası:**
- Otomatik olarak Plus'a dönüşür ve ilk tahsilat yapılır. İptal edilmezse yenilenir.
- Bitişten 2 gün önce bildirim gönderilir. [T]
- İptal edilirse Ücretsiz katmana geçilir. Hiçbir veri silinmez. AI kotaları Ücretsiz düzeyine iner.

## 4. Fiyat artışı ve grandfathering

- **İlk 12 ay sabit:** Lansman sonrası ilk 12 ay fiyat artışı yok. [T]
- **Yıllık en fazla bir artış**, en az 30 gün önce uygulama içi ve e-posta bildirimiyle.
- **Apple onay akışı** [D, doğrula]: Fiyat artışlarında Apple kullanıcıdan onay ister. Onay vermeyen abonelik dönem sonunda sona erer. Bu durumda ücretsiz katmana geçiş yapılır, veriler kalır.
- **Mevcut aboneler:** Artış sonrası da eski fiyatta kalma seçeneği, bir dönem daha. [T]
- **Kota düşürme bir fiyat artışı gibi değerlendirilir:** Mevcut abonelerde kotayı, mevcut dönem bitene kadar eski seviyede tut ve 30 gün önce bildir.
- **Yeni kullanıcılara uygulanan fiyat**, kayıt anında gösterilen fiyattır. Kayıt sonrası değiştirilmez.
- Ücretsiz bir özelliği ücretli katmana taşımak yalnızca yeni özellikler için yapılır, mevcut çekirdek kullanıcıdan bir şey alınmaz. [T]

## 5. İptal ve iade metni

**Paywall'da gösterilecek metin (Türkçe):**

> Abonelik, seçtiğin dönem sonunda otomatik olarak yenilenir. Yenilemeden en az 24 saat önce iptal etmezsen ücret alınır. İptal etmek için: iPhone Ayarlar > [Apple Kimliğin] > Abonelikler > Kilo Takip. Ücret iadesi talepleri Apple tarafından değerlendirilir: reportaproblem.apple.com. Kilo Takip, kullanılmayan dönem için kısmi iade yapmaz. Aboneliğini iptal etsen de verilerin silinmez; Ücretsiz katmanda kullanmaya devam edebilirsin. Gizlilik Politikası ve Kullanım Koşulları

**Hukuki not [T]:** Türkiye'de Mesafeli Sözleşmeler Yönetmeliği ve AB'de 14 gün cayma hakkı (dijital içerikte hemen ifa onayı istisnası) geçerli olabilir. Metin yayın öncesi avukat kontrolünden geçmeli.

**Apple 3.1.2 kontrol listesi [D]:** Paywall'da fiyat, dönem, otomatik yenileme, Kullanım Koşulları ve Gizlilik linkleri, "Satın Alımları Geri Yükle" butonu ve deneme sonrası net ücret bulunmalı. Yalnızca aylık eşdeğer fiyatı göstermek yasaktır; faturalanan tutar da yazılmalı. Yazio'nun aylık eşdeğer fiyatı öne çıkarması bu açıdan kötü örnek [K].

## 6. Rakip karşılaştırması (ABD fiyatları, [K] etiketli)

Proje içinde `docs/ucret-kurulu/faz1/` klasörü ve `rakip-*` raporu yoktu. `docs/inovasyon/rakip-renkleri-2026-11-05.md` yalnızca renk konusunu içeriyor. Bu tablo web aramasıyla hazırlandı.

| Uygulama | Aylık | Yıllık | Deneme | Not |
|---|---|---|---|---|
| MyFitnessPal Premium | $19.99 | $79.99 | Belirsiz | Premium+ $24.99 / $99.99 [K] |
| Noom | ~$70 | $209 (~$17.4/ay) | Belirsiz | Yıllık Noom blogundan [K] |
| Lose It! Premium | $9.99-19.99 (çelişkili) | $39.99 | Belirsiz | Ömür boyu $149-299 [K] |
| Yazio Pro | €4.99-5.99 | €29.99 | ~1 ay, değişken | Bölgeye göre değişiyor [K] |
| Cal AI | Haftalık $3.99; aylık $8.99 | $29.99-49.99 | 3 gün | App Store'da klon uygulamalar karışmış olabilir [K] |

**Sonuç [T]:**
- Plus yıllık ($39.99) Lose It! ve Cal AI ile aynı bantta. Cal AI yalnızca foto odaklı; Plus ise foto, Mini ve tahlili birlikte sunuyor.
- Pro ($79.99/yıl) MyFitnessPal Premium ile aynı bantta. Rakiplerin AI kotalarıyla ilgili güvenilir veri bulunamadı; Pro'nun kota ve fiyatı ilk 60 gün gerçek kullanım verisiyle onaylanmalı.
- Cal AI'nin "Apple kaldırdı" iddiası tek kaynaklı, doğrulanmadı. Kullanılmamalı.

## 7. Açık riskler ve sonraki adımlar

1. **Apple komisyonu [T]:** Küçük işletme programında %15, standart programda %30. Abonelikte ayrıca ilk yıl %30, ikinci yıldan itibaren %15 kuralı olduğu bilinir. Net gelir hesabı bu kurallara göre App Store Connect'te doğrulanmalı (bu rapor App Store Connect'e erişmedi).
2. **Model fiyatları [T]:** Anthropic API birim maliyetleri `claude-api` referansıyla doğrulanmalı.
3. **Hukuk:** Abonelik ve iade metinleri avukat incelemesi gerektirir.
4. **Telemetri:** Foto, Mini ve tahlil başına gerçek token maliyeti 30 gün ölçülüp kotalar yeniden hesaplanmalı.

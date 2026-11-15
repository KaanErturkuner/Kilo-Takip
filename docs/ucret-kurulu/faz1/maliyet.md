# Kilo Takip: AI maliyet modeli (Faz 1)

Tarih: 2026-11-06. Para birimi USD; TL karşılığı 47,2 kurla verilmiştir. Etiketler: **doğrulanmış** (resmi kaynak ya da kod), **tahmin**, **kullanıcı varsayımı**.

## 1. Kod gerçeği

| Fonksiyon | Model (kod varsayılanı) | max_tokens | effort | Not |
|---|---|---|---|---|
| food-photo | claude-haiku-5-5 (`FOOD_MODEL`) | 1200 | low | Görsel girdi |
| mini | claude-haiku-5-5 (`MINI_MODEL`) | 2000 | low | Araç tanımları + sohbet bağlamı |
| mini-analyze, sakatlık | **claude-sonnet-5-5** (`ANALYZE_MODEL`) | 600 | yok | Zorunlu araç seçimi |
| mini-analyze, tahlil | **claude-sonnet-5-5** | 2500 | yok | PDF ya da görsel girdi |

**Dikkat:** mini-analyze kod varsayılanı Sonnet 5.5'tir, Haiku'nun yaklaşık 20 katı. Supabase'de `ANALYZE_MODEL` secret'ı kuruluysa o geçerlidir; canlı değer **doğrulanamadı**.

## 2. Fiyat ve kur

| Model | Girdi / MTok | Çıktı / MTok | Etiket |
|---|---|---|---|
| Haiku 5.5 (prompt 100k token altı) | $0,10 | $0,50 | doğrulanmış |
| Haiku 5.5 cache okuma | $0,01 | - | doğrulanmış |
| Haiku 4.5 | $1,00 | $5,00 | doğrulanmış |
| Sonnet 5.5 | $2,00 | $10,00 | doğrulanmış |

- Batch fiyatı (Haiku 5.5 $0,05/$0,25) gerçek zamanlı kullanımda geçerli değildir.
- Görsel token: `⌈genişlik/28⌉ × ⌈yükseklik/28⌉`. Haiku 5.5 yüksek çözünürlük kademesindedir: kenar 2576 px, en fazla 4784 token. **Doğrulanmış.**
- Kur: USD/TRY ≈ 47,2; EUR/TRY ≈ 54,0 (EUR/USD ≈ 1,14). **Tahmin:** kaynak tarihsiz, 6 Kasım 2026 kuru doğrulanamadı. TCMB'den güncellenmeli.
- Apple komisyonu %15/%30: **kullanıcı varsayımı**.

## 3. Varsayımlar

| Varsayım | Değer | Etiket |
|---|---|---|
| Foto görsel token | ~1.600 (istemci küçültürse) | tahmin |
| Foto girdi | ~2.600 (görsel + sistem + araç tanımı + 286 araç yükü) | tahmin |
| Foto çıktı | 400 (üst sınır 1.200) | tahmin |
| Mini girdi | ~4.200 (sistem 1.200, bağlam 600, araç 1.500, araç yükü 286, geçmiş 600) | tahmin |
| Mini çıktı | 300 (üst sınır 2.000; düşünme çıktısı dahil) | tahmin |
| Mini geniş bağlam (üst) | 10.000 girdi | tahmin |
| Tahlil girdi / çıktı | 4.000 / 700 (üst 10.000 / 2.500) | tahmin |
| Sakatlık girdi / çıktı | 1.100 / 200 | tahmin |
| Araç yükü (auto) | 286 token | doğrulanmış |

## 4. İşlem başına maliyet

| İşlem | Girdi / çıktı | USD | TL |
|---|---|---|---|
| Foto, tipik (Haiku 5.5) | 2.600 / 400 | 0,00046 | 0,02 |
| Foto, üst (Haiku 5.5) | 4.800 / 1.200 | 0,0011 | 0,05 |
| Mini, tipik (Haiku 5.5) | 4.200 / 300 | 0,00057 | 0,03 |
| Mini, geniş bağlam (Haiku 5.5) | 10.000 / 300 | 0,0012 | 0,06 |
| Sakatlık (Sonnet 5.5, varsayılan) | 1.100 / 200 | 0,0042 | 0,20 |
| Sakatlık (Haiku 5.5'e çekilirse) | 1.100 / 200 | 0,0002 | 0,01 |
| Tahlil, tipik (Sonnet 5.5) | 4.000 / 700 | 0,015 | 0,71 |
| Tahlil, üst (Sonnet 5.5) | 10.000 / 2.500 | 0,045 | 2,12 |

## 5. Aylık kullanıcı senaryoları

| Senaryo | Foto | Mini | Tahlil | Sakatlık | USD | TL |
|---|---|---|---|---|---|---|
| Hafif | 10 | 20 | 1 | 0 | 0,031 | 1,5 |
| Orta | 30 | 100 | 2 | 5 | 0,122 | 5,8 |
| Yoğun | 90 | 400 | 6 | 20 | 0,443 | 20,9 |
| Yoğun, üst | 90 | 400 (geniş bağlam) | 6 (üst) | 20 | 0,93 | 44 |

## 6. Ücretsiz kota

Kodda kota sayacı yok: edge fonksiyonlarında ve Supabase'de kota kaydı bulunmadı. Kota büyüklüğü tanımlı değil; bu bir ürün kararıdır. Kapasite formülü: aylık bütçe / kullanıcı başı maliyet. Örnek, 10 USD aylık bütçede: hafif ~320, orta ~82, yoğun ~23, yoğun üst ~11 kullanıcı.

## 7. Abonelik ve coin fiyatı (brüt, USD)

Kodda abonelik ya da coin fiyatı tanımlı değil. Formül: brüt = maliyet / (1 − marj) / (1 − komisyon). Yalnızca AI maliyeti dahildir; Supabase, Apple hesabı ve geliştirme dahil değildir.

| Senaryo | Maliyet | Başa baş (%15 / %30) | %50 marj | %70 marj |
|---|---|---|---|---|
| Hafif | 0,031 | 0,036 / 0,044 | 0,073 / 0,089 | 0,122 / 0,148 |
| Orta | 0,122 | 0,144 / 0,174 | 0,287 / 0,349 | 0,479 / 0,581 |
| Yoğun | 0,443 | 0,521 / 0,633 | 1,042 / 1,266 | 1,737 / 2,110 |

Yoğun senaryoda %70 marj ve %30 komisyonla brüt fiyat 2,11 USD, yani yaklaşık 100 TL'dir.

## 8. Model değişikliği (orta kullanıcı, aylık)

| Senaryo | USD | TL |
|---|---|---|
| Mevcut: foto ve mini Haiku 5.5, analiz Sonnet 5.5 | 0,122 | 5,8 |
| Yalnız analiz Haiku 5.5'e çekilirse | 0,073 | 3,4 |
| Her şey Haiku 4.5 (10 kat pahalı) | 0,73 | 34,6 |
| Her şey Sonnet 5.5 (20 kat pahalı) | 1,47 | 69,2 |

Haiku 5.5 listedeki en ucuz modeldir. Analiz modeli, orta kullanıcının AI maliyetinin yaklaşık %42'sini oluşturur. Mini sistem istemi ve araç tanımları (~1.900 token) önbelleğe alınırsa mesaj başına yaklaşık %30 tasarruf beklenir; **tahmin**, önbellek yazma maliyeti (1,25 kat) ve minimum boyut doğrulanmadı.

## 9. Açık noktalar

1. `ANALYZE_MODEL` secret'ının canlı değeri (Sonnet mi Haiku mu?).
2. Ücretsiz kota ve abonelik/coin fiyatı: ürün kararı bekleniyor.
3. Kur tarihsiz; komisyon kullanıcı varsayımı.
4. Düşünme (thinking) token oranı ve istemcinin fotoğrafı küçültüp küçültmediği doğrulanmadı.

Kaynaklar:
- https://platform.claude.com/docs/en/about-claude/pricing
- https://platform.claude.com/docs/en/build-with-claude/vision

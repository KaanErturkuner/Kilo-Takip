# AB Temsilcisi Oyu: Fiyatlandırma (Faz 2)

Tarih: 2026-11-06. Kaynak: `docs/ucret-kurulu/faz1/` (14 dosya). Parantezdeki ad, rakamın geldiği faz1 dosyasıdır. "Doğrulanmadı" = faz1'de doğrulanmamış ya da çelişkili. App Store Connect'e erişilmedi.

## 1. Model: abonelik ana gelir, AB'de reklam yok

**Öneri:** ücretsiz çekirdek + Plus/Pro abonelik (AI kotalı). Faz 2'de yalnızca kota aşımı için tüketilebilir paket değerlendirilir.

- **Abonelik:** AI maliyeti kullanıcı başına sürekli. Tepe maliyet Plus ~$1,6/ay, Pro ~$3,5/ay (abonelik.md). Plus'ın net geliri (€4,99, KDV ve %15 komisyon sonrası yaklaşık $4, tahmin) bu tepeyi karşılıyor. Kota maliyeti öngörülebilir kılar.
- **Token değil:** token.md formülü (maliyet × kur × 3) ile TR paket fiyatı arasında ~45 kat fark var. TR'de coin ₺1,5 (paket ₺89,99 / 60 coin), formülde ~₺0,03. Formül ya da paket yanlış; önce düzeltilmeli. Ledger ve makbuz doğrulama işi de ekleniyor. Rakiplerin hiçbirinde token görülmedi (eu-rakip, tr-rakip).
- **Reklam değil:** ATT izin oranı Fransa ~%51, Almanya %47 (eu-davranis; ATT, GDPR rızası değildir). eCPM ölçülmedi (reklam.md, tahmin). Sağlık ekranları reklamsız kalmalı (reklam.md).
- **Abonelik yükü:** Almanya'da çevrimiçi iptal düğmesi (BGB §312k, eu-davranis) ve beklenen Digital Fairness Act. iOS'ta iptal Apple ayarlarından yapılıyor; uygulama içi düğmenin gerekip gerekmediği doğrulanmadı.

## 2. Fiyat önerisi (EUR, KDV dahil)

| Katman | Aylık | Yıllık | Not |
|---|---|---|---|
| Ücretsiz | 0 | - | Çekirdek sınırsız; foto 5/ay, Mini 10/ay (abonelik.md) |
| Plus | €4,99 | €39,99 | 7 gün deneme, kotalı (abonelik.md) |
| Pro | €9,99 | €79,99 | Yıllık fiyat rakip bandının üst ucu |

- **Rakip kontrolü** (eu-rakip, 9-10 değer, hesap): aylık medyan ~€7,5; yıllık medyan ~€40. Plus yıllığı medyanda, aylığı medyanın altında.
- **Pro:** AB'de AI katmanı için rakip fiyatı doğrulanmadı. Yayından 60 gün sonra daha düşük yıllık fiyat test edilmeli.
- **Yıllık indirim** %33 (abonelik.md). Rakiplerde ~%38-58 (eu-rakip, hesap). Tutunma için daha derin indirim test edilebilir.
- **Tek fiyat mı, kademe mi:** Euro bölgesinde tek fiyat; euro dışı AB para birimlerinde Apple matrisi. AB ülke verisi çok küçük (DE 4, FR 3, ES 2, IT 1; eu-rakip). Ülke bazlı fark 2018/302 kapsam analizi gerektirir (eu-davranis, doğrulanmadı). Tek fiyat bu riski azaltır.
- **Net gelir:** "ABD ile paralel" fiyat KDV dahil, ABD fiyatı vergi hariç. KDV %19-22 ve EUR/USD 1,14 (tahmin) ile AB net geliri ABD'den ~%5 düşük. Kabul ediyorum.

## 3. TR, ABD, Asya ile tutarlılık

- **ABD:** Plus $4,99 / $39,99, AB ile birebir. ABD aylık bandı $2,99-19,99 (us-rakip). Uyumlu.
- **TR:** Plus ₺149,99, Pro ₺299,99 (kur 45 ₺/$, abonelik.md). maliyet.md 47,2 kullanıyor; TCMB kuru tarihsiz, doğrulanmadı. Pro, tr-rakip aylık bandının (₺89,99-174,99) üstünde.
- **Kur farkı:** AB €4,99 ≈ ₺269 (EUR/TRY 54, maliyet.md, tahmin). TR fiyatı bunun ~%56'sı; 0,65 satın alma gücü kuralı yalnızca TR'ye özel (abonelik.md).
- **Asya:** KR Plus ₩5.900 aylık; rakipler ₩13.900-22.000 (asya-rakip). Yarısı kadar. Asya temsilcisiyle uzlaşılmalı. JP ¥600 rakip bandı içinde.

## 4. Güvenilirlik

**Kullanılan:**
- eu-rakip: tek değerli satırlar (GymBook, FitCounter, Waterlytics) ve bant.
- maliyet.md §4-8: aritmetiği yeniden hesapladım (foto $0,00046; Mini $0,00057; tahlil $0,015; orta ay $0,122), tutuyor. Model fiyatları dosyada "doğrulanmış"; ben yeniden doğrulamadım.
- uyum.md §1: Apple 3.1.1 ve 3.1.2. abonelik.md §5: iptal ve iade metni.
- tr-davranis §1: TÜFE Ekim 2026 (TÜİK aktarımı). us-davranis §6: RevenueCat [Orta].

**Reddedilen:**
- abonelik.md birim maliyeti (foto $0,005; Mini $0,01): maliyet.md'den 10-17 kat yüksek, kaynaksız.
- token.md ücretsiz kota (günlük 3 foto, 5 Mini): abonelik.md (aylık 5 foto, 10 Mini) ile çelişiyor. AB için abonelik.md esas.
- eu-davranis: Bango (genel abonelik, uygulama değil), DMA komisyon oranları (çelişkili), "%90 tasarruf" (düşük güven).
- asya-davranis: oyun ve gacha verisi, Sensor Tower geliri. Aynı dosyadaki RevenueCat yorumu çelişiyor.
- us-davranis: Kanada tezi, 2014 Branchfire, YouGov/CNET (düşük, kaynaksız).
- eu-rakip: Strong, MFP, Lifesum çelişkili değerler; Yazio aylık yok. us-rakip ve asya-rakip su uygulamaları (arama özeti).

**Faz 1'de yok:** AI fotoğraf ve tahlil verisi Anthropic'e (ABD) gidiyor. Aktarım mekanizması ve sağlık verisi için GDPR Art. 9 rızası hukuki kontrol gerektirir.

## 5. Diğer temsilcilere tek itiraz

Ortak birim maliyet ve kur tabanı kabul edilmeden TR, ABD ve Asya fiyatı yayımlanmasın. abonelik.md 10-17 kat yüksek birim maliyet ve 45 ₺/$ kuru kullanıyor; maliyet.md 47,2 ve doğrulanmış model fiyatlarını kullanıyor. Taban maliyet.md olmalı; kur TCMB'den güncellenmeli.

**Açık noktalar:** `ANALYZE_MODEL` canlı değeri (Sonnet ise tahlil maliyetin ~%42'si); Pro fiyatı; kota sayıları (ürün kararı).

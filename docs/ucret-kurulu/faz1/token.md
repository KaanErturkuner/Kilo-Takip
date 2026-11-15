# Token / Coin Modeli: Faz 1

Tarih: 2026-11-06. Durum: öneri. Onay ürün sahibinde. Kod, App Store Connect ve diğer dosyalar değiştirilmedi.

Kaynak notu: `docs/ucret-kurulu/faz1/` klasörü ve rakip raporu bu depoda yoktu. Rakip verisi `docs/inovasyon/rakipler-2026-11-04.md` ve `konumlandirma-2026-11-04.md` dosyalarından alındı. `src/` içinde satın alma kodu yok. AI yolları: yemek fotoğrafı (`supabase/functions/food-photo`, claude-haiku-5-5), Mini (`EdgeProvider`, sunucu canlılığı doğrulanmadı), tahlil yorumu (`src/miniAnalyze.ts` `analyzeLab`).

## 1. Harcama tablosu

| İşlem | Coin | Ücretsiz günlük hak | Not |
|---|---|---|---|
| Yemek fotoğrafı analizi | 2 | 3 | En pahalı sık işlem (görsel girdi) |
| Besin tahmini (ad + miktar) | 0 | 20 | Kısa metin; kötüye kullanıma karşı yalnızca kota |
| Mini mesajı | 1 | 5 | Bağlam kırpılır, en fazla sabit token |
| Tahlil yorumu | 10 | Ayda 1 | Sağlık verisi; tek ücretsiz deneme değer gösterir |
| Manuel kayıt, menü, antrenman, kilo, rapor, widget | 0 | Sınırsız | Hiçbir zaman coin harcamaz |

Kural: çekirdek takip ücretsizdir ve AI olmadan tam çalışır. AI kapalıysa (sunucu hatası, bakiye yok) kayıt yapılabilir.

Coin bir ürün birimidir, maliyet birimi değildir. Fiyat formülü: coin fiyatı = (girdi token × girdi fiyatı + çıktı token × çıktı fiyatı) × kur × 3 (Apple komisyonu ve marj dahil). Haiku 5.5 birim fiyatı bu raporda teyit edilmedi; `claude-api` skill'i ile bakılmalı. Gerçek token sayıları yalnızca API yanıtından loglanarak kalibre edilebilir; ilk iki hafta ölçüm yapılmalı.

## 2. Paketler

Fiyatlar Apple fiyat basamağına yakın önerilerdir; App Store Connect'te teyit edilmeli. Asya değerleri tahmindir.

| Paket | Coin | ABD | AB | TR (hedef ₺) | Asya (JP ¥ / KR ₩ / IN ₹) |
|---|---|---|---|---|---|
| Küçük | 20 | $0.99 | 0,99 € | 29,99 | ¥120 / ₩1.200 / ₹79 |
| Orta | 60 | $2.99 | 2,99 € | 89,99 | ¥370 / ₩3.900 / ₹249 |
| Büyük | 150 | $5.99 | 5,99 € | 179,99 | ¥740 / ₩7.900 / ₹499 |
| Çok | 400 | $14.99 | 14,99 € | 449,99 | ¥1.850 / ₩19.000 / ₹1.299 |

Tüm paketler tüketilebilir (consumable) üründür. Faz 1'de abonelik yoktur. Orta paket 60 coin ile 30 fotoğraf analizi veya 60 Mini mesajı anlamına gelir. Her pakette coin başına fiyat gösterilir. Android (Google Play) için aynı model ayrıca kurulur.

## 3. Son kullanma ve Apple kuralları

- **Satın alınan coin: süresiz.** Son kullanma tarihi konmaz. Apple 3.1.1 ve tüketici hukuku açısından en düşük risk budur.
- **Promosyon coin (ör. ilk kurulum 5 coin): 60 gün.** Bitiş tarihi uygulamada gösterilir; bitişten 7 gün önce tek hatırlatma gider.
- **Geri yükleme yok.** Apple tüketilebilir ürünleri geri yüklemez. Bakiye, Supabase'de kullanıcı hesabına bağlı bir defter (ledger) tablosunda tutulur; cihaz değişince hesapla gelir. Satın alma hesap gerektirir.
- **Makbuz doğrulama sunucuda.** İşlem App Store Server API ile doğrulanır; her işlem kimliği yalnızca bir kez krediye çevrilir. App Store API anahtarı (.p8) yalnızca Supabase secret'ında tutulur, depoya girmez.
- **İade.** App Store Server Notifications'ta REFUND gelince ilgili coin düşülür. Bakiye eksiye düşerse AI kilitlenir; veri silinmez.
- **Yenileme yok.** Tek seferlik satın alma. "Satın almaları geri yükle" düğmesi gerekmez; yerine satın alma geçmişi listesi konur.
- **Aile paylaşımı** tüketilebilirlerde beklenmez; App Store Connect'te teyit edilmeli.
- **Native kısıt.** IAP için `expo-iap` veya `react-native-iap` gerekir; bu native modül `package.json` ve eklenti değişikliğidir. CLAUDE.md'ye göre bu OTA ile gönderilemez, yeni native build gerekir.

## 4. Günlük ücretsiz kota ve görünürlük

- Kota cihaz saatiyle gece yarısı sıfırlanır. Her AI türünün kendi sayacı vardır.
- AI düğmesinde durum yazılır: "Bugün 2/3 ücretsiz" veya "1 coin · bakiye 14".
- Ayarlar > Kullanım ekranında kalan ücretsiz hak, bakiye ve son 30 günün defteri (tarih, işlem, coin) görünür.
- Her AI işlemi öncesinde maliyet gösterilir. Her türde ilk kullanımda bir onay sorulur, sonra "bir daha sorma" seçeneği sunulur.
- Coin yalnızca başarılı yanıtta düşer. Sunucu hatası (503) veya boş sonuç coin harcatmaz.

## 5. Sorulma anları ve kota bitince

- Kota bittiğinde akış kesilmez. AI düğmesine basınca alt sayfa açılır: "Bugünkü 3 ücretsiz fotoğraf hakkın doldu. Yarın yenilenir. Coin ile devam edebilirsin (2 coin)." Seçenekler: "Coin ile devam", "Yarın", "Elle ekle". Vurgu "Elle ekle" ve "Yarın" üzerindedir.
- Coin satış sayfası yalnızca kullanıcı AI düğmesine bastığında ve kota bitmişse gösterilir. Açılışta, kayıt akışının ortasında veya bildirimle satış yapılmaz.
- Bir oturumda en fazla bir satış sayfası.
- Bakiye sıfırken Mini kapanmaz; "Bugünkü ücretsiz hakkın bitti" mesajı verilir. Yerel yedek (`OfflineProvider`) kullanılabilir.
- Bir ay boyunca hiç AI kullanmayan kullanıcıya satış sayfası gösterilmez.

## 6. Kullanıcı güveni

- **Şeffaflık.** Her harcama gösterilir, gizli maliyet yoktur. Fotoğrafın ve Mini'nin Anthropic'e gittiği gizlilik metninde açıkça yazılır (`docs/app-komisyonu/karar.md` açık kararlar 1-2).
- **"Kullanılmayan coin" tuzağı yasaktır:**
  - Satın alınan coin süresizdir.
  - Bakiye her zaman görünür.
  - "Son 48 saat", "bitiyor" sayaçları ve korkutucu dil kullanılmaz.
  - "En iyi değer" etiketi yalnızca coin başına fiyatla gösterilir.
  - Kullanılmamış coin hiçbir zaman silinmez.
- Kullanıcıya coin satın aldırmak için ücretsiz çekirdek özellik kısıtlanmaz.
- İzleme ölçütleri: iade oranı, hiç kullanılmamış bakiye yüzdesi, destek şikâyet sayısı. Bu üçü kötüleşirse paket fiyatı ve kota gözden geçirilir.

## 7. Rakipler (5 örnek)

Kaynak: `docs/inovasyon/rakipler-2026-11-04.md`. Fiyatlar 2026-11-04 store görünümüdür.

1. **Kalori Takip (TR).** Ücretsiz + Premium (₺79,99/ay, ₺599,99/yıl). Fotoğraf AI'si günde 20 ücretsiz; "Ekin" asistanı günde 10 soru. Günlük kota modeline en yakın örnek.
2. **Diyet 7/24 (TR).** Fotoğraf tanıma; Premium ₺29,99/ay veya ₺249,99/yıl, "sınırsız AI analizi" Premium'da. Abonelik modeli. Kalori doğruluğu şikâyeti var.
3. **Yazio (TR, global).** Pro paketleri ₺44,99–₺359,99. Ücretsiz sürüm reklamlı. Güncelleme sonrası reklam şikâyeti: güven riskinin örneği.
4. **MyFitnessPal (ABD).** Premium $9,99–$79,99; AI Coach ve fotoğrafla tarama Premium'da.
5. **Lifesum (GB).** Premium £7,49/ay, £49,99/yıl. Premium'a geçen özellikler için şikâyet var.

Sonuç: rakiplerin hiçbirinde coin modeli yoktur. AI'yi ya abonelikle ya da ücretsiz sınırla sunarlar. Coin modeli bir farklılaşma olabilir; ama Apple tarafında ledger, sunucu doğrulama ve iade işleri ek yük getirir. Abonelik Faz 2 için ayrıca değerlendirilmelidir.

## 8. İnsan kararı gereken konular

1. Coin fiyatları ve marj çarpanı (3).
2. Haiku 5.5 birim fiyatı ve gerçek token ölçümü.
3. Tahlil için ücretsiz 1/ay: sağlık verisi, Apple 5.1.2(i) onayı bağlı.
4. Hesap zorunluluğu: satın almada hesap şart mı.
5. Apple Small Business Program uygunluğu (%15 ya da %30 komisyon).
6. Android Google Play Billing kapsamı ve zamanı.

# Reklam modeli: değerlendirme

Tarih: 2026-11-06. Yazan: ücret kurulu, reklam uzmanı (ajan). Hukuki ve yayın tavsiyesi değildir.

**Kaynak notu:** `docs/ucret-kurulu/faz1/` klasörü depoda yoktu; bu rapor onun yerine `docs/inovasyon/rakipler-2026-11-04.md`, `docs/inovasyon/konumlandirma-2026-11-04.md`, `docs/inovasyon/gizlilik/` ve `supabase/functions/` kodunu kullandı. Fiyat ve eCPM değerleri tahmindir; ölçülmedi.

## 0. Özet kararlar

- Kilo, öğün, su ve adım gösteren hiçbir ekranda reklam yok. Apple 5.1.3 bu veriyi reklamda kullanmayı yasaklıyor.
- Reklam ve satın alma native paket ister (`CLAUDE.md` OTA kısıtı). Yeni build ve mağaza sürümü gerekir, OTA ile gitmez.
- Apple Ads uygulama içi gelir ağı değildir; yalnızca App Store arama reklamı, yani edinim kanalıdır.
- Tek seferlik kaldırma tek başına AI maliyetini karşılamaz (aşağıda §4).
- Gizlilik taslağındaki "veriler reklam amacıyla kullanılmaz" cümlesi reklam eklenirse değişmelidir.

## 1. Ağ seçimi

| Seçenek | Bu uygulamada | Gerekçe |
|---|---|---|
| AdMob (Google) | Koşullu | Native paket gerekir. Reklamsız (NPA) mod ATT gerektirmez. Kilo ve diyet ürünü reklam kategorilerini engellemek şart. |
| Apple Ads | Hayır (gelir için) | Uygulama içi reklam ağı değil. Edinim için kullanılabilir. |
| Bağlamsal reklam | Hayır | Ekran içeriğinden reklam seçmek (ör. kalori ekranında diyet ürünü) sağlık verisinden türetilmiş hedefleme sayılır. 5.1.3 ile çelişir. |
| Kendi çapraz tanıtım | Evet | En güvenli. Gelir düşüktür. Sağlık verisi göstermeyen ekranlarda kullanılabilir. |

**Öneri:** Faz 1'de yalnızca tek seferlik kaldırma ve çapraz tanıtım. AdMob, NPA ve sağlık dışı yüzeylerle Faz 2'de, uygulama içi ölçüm bittikten sonra eklenmeli.

## 2. Reklam yerleri ve sıklık

| Yer | Karar | Neden |
|---|---|---|
| Ana ekran (kalori, kilo, adım) | Yok | Sağlık verisi ekranı. |
| Öğün sonu, kayıt sonrası | Yok | Reklam kayda bağlanır, güveni zedeler. |
| Sayı klavyesi açıkken, veri girişi | Yok | Hata ve kötü deneyim riski. |
| Tarif ve besin kütüphanesi | Banner, sınırlı | Kullanıcının sağlık değerini göstermez. Yine de kategori filtresi gerekir. |
| Ayarlar, Hakkında | Yalnızca çapraz tanıtım | Düşük risk. |
| Açılış geçişi (interstitial) | Yok, ilk 7 gün | Yeni kullanıcı önce değeri görmeli. |

**Sıklık sınırı:** günde en fazla 3 tam ekran reklam; iki reklam arası en az 30 dakika; oturum başına en fazla 1 tam ekran. Reklam hiçbir zaman bir işlemin hemen ardına (kayıt, hedef değişikliği) gelmez.

## 3. Reklamsız kaldırma (tek seferlik)

- Tür: tüketilmeyen (non-consumable) uygulama içi satın alma. Apple, dijital özellik için IAP zorunlu kılar; dış ödeme yolu yok.
- Fiyat önerisi: ₺99,99 aralığı. Rakip Diyet 7/24 aynı tutarda reklam kaldırma satıyor (`rakipler-2026-11-04.md`). Son fiyat ürün kararıdır.
- Zorunlu: "Satın almayı geri yükle" düğmesi ve cihazlar arası geri yükleme.
- Kapsam: kaldırma yalnızca reklamı kaldırır. AI özelliklerinin kotası ayrı tutulmalı.
- Bileşim önerisi: Ücretsiz katman, temel takip ve günlük AI kotası (ör. yemek fotoğrafı 20/gün). Tek seferlik kaldırma. Premium aboneliği ürün kararı olarak ayrıca değerlendirilmeli.

## 4. Gelir ve AI maliyeti (tahmin, doğrulanmadı)

### eCPM (USD, tahmin)

| Format | Türkiye | Tier-1 (ABD, UK, KA, AU) |
|---|---|---|
| Banner | 0,3 - 1 | 1 - 3 |
| Tam ekran | 1 - 3 | 6 - 15 |
| Ödüllü video | 2 - 5 | 10 - 25 |

Bu değerler genel piyasa tahminidir. Gerçek değer için AdMob test birimleriyle en az 2 haftalık TR ölçümü gerekir.

### AI maliyeti (kod doğrulandı, Haiku 5.5 fiyatı $0,10 / $0,50 per MTok)

| Özellik | Model (kod) | Çağrı başına tahmini maliyet |
|---|---|---|
| Yemek fotoğrafı (`food-photo`) | claude-haiku-5-5 | ~$0,0004 (≈2.300 girdi, 300 çıktı; görsel token sayısı tahmin) |
| Mini sohbet (`mini`) | claude-haiku-5-5 | ~$0,0006 (≈3.000 girdi, 600 çıktı) |
| Mini analiz (`mini-analyze`) | claude-sonnet-5-5 ($2 / $10) | ~$0,023 (≈4.000 girdi, 1.500 çıktı) |

**Tipik aktif kullanıcı, aylık:** 90 fotoğraf + 300 Mini yanıtı + 2 analiz ≈ $0,27. **Yoğun kullanıcı** (günde 20 fotoğraf): ≈ $0,50.

**Reklam geliri (TR, ortalama):** günde 3 gösterim, karışık eCPM $1-2 → DAU başına ≈ $0,09-0,18 aylık. MAU başına (DAU/MAU ≈ 0,3 varsayımıyla) ≈ $0,03-0,05.

**Sonuç:**
- Reklam, DAU için tipik AI maliyetinin bir kısmını karşılar. MAU için karşılamaz. Yoğun kullanıcıda açık kalır.
- Tek seferlik kaldırma, tipik kullanıcıda yaklaşık 11 ayda başa baş noktasına ulaşır ($0,27/ay). Ömür boyu AI maliyeti tek ödemeyle kapanmaz.
- Bu yüzden AI kotası şart. Sürekli AI maliyeti için abonelik ya da kota dışı kullanım gerekir.

## 5. Güven etkisi

- Kilo takibi yeme bozukluğu riski taşıyan bir alandır (`psikoloji` raporları). Ekranda reklam, "kilo ver" dili ile birleştiğinde uygulama hedef yıkıcı algılanır.
- Diyet, kilo, GLP-1 ve takviye kategorileri reklam engel listesine alınmalı.
- Rakip şikâyetleri tekrar ediyor: Yazio ve Diyetkolik güncellemeden sonra çıkan reklamları eleştirdi. Reklam sonradan eklenirse tepki büyür; ilk sürümden itibaren açıkça anlatılmalı.
- Önerilen dil: "Reklamsız sürüm için tek seferlik ödeme. Sağlık verilerin reklam için kullanılmaz." Bu cümle yalnızca kodla uyumluysa yazılır.

## 6. ATT ve rıza akışı

1. **Varsayılan (reklam yok ya da yalnızca NPA):** ATT istenmez, çünkü IDFA ile izleme yoktur. Apple izleme beyanı ve gizlilik etiketi güncellenir.
2. **AdMob kullanılacaksa:** reklam ilk gösterilmeden önce Google UMP ile AB/EEA rıza ekranı açılır. Rıza sağlık rızasından ayrı tutulur (`riza-psikoloji.md` K1 ilkesi), tek ekranda birleştirilmez.
3. **Kişiselleştirilmiş reklam seçilirse:** ATT ekranından önce kısa açıklama gösterilir. Ret, NPA'ya düşer; uygulama aynen çalışır.
4. **Ayarlar:** "Reklam tercihleri" tek dokunuşla değiştirilebilir.
5. **Gizlilik metni:** `gizlilik/sozlesme-taslak.md` §4 "reklam amacıyla kullanılmaz" cümlesi, reklam ağı eklenirse "reklam ağı yalnızca cihaz reklam kimliği ile çalışır, sağlık verisi aktarılmaz" biçiminde değişmeli.
6. **Zorunlu teknik kural:** reklam SDK'sı sağlık verisi ekranlarında ve HealthKit/Health Connect verisine erişen modüllerde yüklenmez.

## 7. Rakip örnekleri

| Rakip | Model | Ders |
|---|---|---|
| Diyet 7/24 (AI kalori) | Ücretsiz; abonelik ₺29,99/ay; reklam kaldırma ₺99,99 | Tek seferlik kaldırma TR'de bilinen bir model. |
| Kalori Takip | Ücretsiz; Premium 1 ay ₺79,99; reklamsız Premium; AI foto günde 20 ücretsiz | AI kotası ve reklamsız paket birlikte. |
| Yazio | Güncellemeden sonra reklam; Pro reklamsız | Sonradan eklenen reklam şikâyet üretti. |
| Diyetkolik | Ücretsiz, reklamlı sürüm | Reklam yoğunluğu şikâyet konusu. |
| FitMi (Play) | Ücretsiz, reklamlı ve IAP | Play verisi üçüncü taraftan (appgoblin): IAP %38, reklam %62 (tahmin). iOS'ta doğrulanmadı. |

## 8. İnsan kararı gerekenler

1. Reklam ağı seçimi ve Faz 2 zamanlaması: ürün sahibi.
2. Kaldırma fiyatı ve AI kotası: ürün sahibi.
3. KVKK ve GDPR reklam rızası metni: hukuk görüşü gerekir. Sağlık verisi ile reklam verisinin ayrımı burada netleşmeli.
4. Apple 5.1.3 ve reklam kategorisi uygunluğu: App Review öncesi hukuk ve yayın kontrolü.
5. eCPM ölçümü: AdMob test birimleriyle TR'de 2 hafta.
6. Mini'nin Haiku'dan Sonnet'e geçişinin maliyeti: kod değişikliği yok, yalnızca `MINI_MODEL` gizli değişkeni.

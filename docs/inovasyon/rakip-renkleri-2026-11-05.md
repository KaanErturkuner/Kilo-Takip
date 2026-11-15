# Kilo Takip: Rakip Renk Paletleri ve Görsel Dil

Tarih: 2026-11-05. Erişim tarihi: 2026-11-05. Kaynak rapor: `docs/inovasyon/rakipler-2026-11-04.md`.

## 1. Kapsam ve yöntem

- **Kapsam:** Önceki taramadaki 14 uygulama (FitMi dahil).
- **Yöntem:** App Store sayfaları WebFetch ile okundu, ikon/ekran görüntüsü için renk bilgisi ve koyu tema metni arandı. Google Play sayfaları önceki turda okunamadığı için bu turda da okunmadı (FitMi için görsel analiz yok).
- **Sınır (kritik):** Bu ajanın araç kümesinde görüntü indirme, piksel okuma veya ekran görüntüsü analizi yok. WebFetch sayfa metnini döndürdü; App Store sayfalarında ikon ve ekran görüntüsü yerine 1x1 piksel yer tutucu GIF (`/assets/artwork/1x1.gif`) ve metinde hex kodu ya da renk betimi yer alıyordu. Bu nedenle **hiçbir rakip için hex kodu ve kontrast oranı doğrulanmadı.** Aşağıdaki görsel alanlar "doğrulanamadı" olarak işaretlendi.
- **Görsel dil sütunları** yalnızca store açıklaması metninden çıkarılan izlenimdir ve "metinden çıkarım" olarak etiketlidir.

## 2. Rakip tablosu

Kanıt düzeyi: **D** = doğrulanamadı (görsel erişim yok); **M** = store metninde yazılı; **Ç** = yalnızca metinden çıkarım.

| Uygulama | Ana renk | Vurgu rengi | Koyu/açık tema | Duygusal ton (metin çıkarımı) | Kanıt |
|---|---|---|---|---|---|
| Diyetkolik (TR) | doğrulanamadı | doğrulanamadı | doğrulanamadı | Sıcak, günlük kullanım ("cebinde dursun") | D / Ç |
| Diyet Listesi & Kilo Takibi (TR) | doğrulanamadı | doğrulanamadı | doğrulanamadı | Bilgilendirici, liste odaklı | D / Ç |
| Kalori Takip (TR) | doğrulanamadı | doğrulanamadı | doğrulanamadı | Sade, kontrollü ("kontrollü kilo verme") | D / Ç |
| Scale Up (TR) | doğrulanamadı | doğrulanamadı | Koyu tema var (önceki tarama özellik listesi, 2026-11-04) | Oyunsal, sevimli (maskot Filiz) | D / M (tema önceki taramadan) |
| Diyet 7/24 (TR) | doğrulanamadı | doğrulanamadı | doğrulanamadı | Teknoloji odaklı (AI, barkod) | D / Ç |
| FitMi (Play) | doğrulanamadı | doğrulanamadı | doğrulanamadı | Bulunamadı (sayfa okunamadı) | D |
| fatsecret (TR/Play) | doğrulanamadı | doğrulanamadı | doğrulanamadı | Sade, "en kolay" vaadi | D / Ç |
| Yazio (TR/Play) | doğrulanamadı | doğrulanamadı | doğrulanamadı | Performans, sonuç odaklı (kilo verme, oruç) | D / Ç |
| MyFitnessPal (US/Play) | doğrulanamadı | doğrulanamadı | doğrulanamadı | Teknoloji ve koçluk (AI Coach) | D / Ç |
| Lose It! (US/Play) | doğrulanamadı | doğrulanamadı | Sayfada koyu tema metni yok | Disiplinli, bütçe odaklı (kalori bütçesi) | D / Ç |
| Lifesum (GB/Play) | doğrulanamadı | doğrulanamadı | Sürüm notunda "dark mode" ile ilgili kontrast düzeltmesi geçiyor; hangi ekrana ait olduğu net değil | Yaşam tarzı ("Life Score") | D / M (kısmi) |
| MacroFactor (US) | doğrulanamadı | doğrulanamadı | doğrulanamadı | Analitik, bilimsel, premium | D / Ç |
| Cronometer (IL) | doğrulanamadı | doğrulanamadı | Erişilebilirlikte "Dark Interface" listeleniyor (sayfa eşleştirmesi net değil) | Klinik, veri odaklı ("doğruluk") | D / M (kısmi) |
| Noom (US) | doğrulanamadı | doğrulanamadı | doğrulanamadı | Sıcak, koçluk ve davranış odaklı | D / Ç |

Not: Koyu tema için iki App Store sayfası metin geçiriyor, ancak fetch çıktılarında hangi metnin hangi uygulamaya ait olduğu kesin eşleşmiyor. Bu yüzden yalnızca önceki tarama kaynaklı Scale Up satırı işaretlendi; diğerleri "doğrulanamadı" bırakıldı.

Hex kodu: Hiçbir rakip için yazılmadı (ikon ya da ekran görüntüsü okunamadı).

## 3. Sektör genel eğilimleri

| Eğilim | Kaynak | Kanıt düzeyi |
|---|---|---|
| Sağlık ve wellness'ta mavi ve yeşil/camgöbeği sakinlik ve güven için sık kullanılır | [UXmatters, 2024](https://www.uxmatters.com/mt/archives/2024/07/leveraging-the-psychology-of-color-in-ux-design-for-health-and-wellness-apps.php); [MockFlow](https://mockflow.com/blog/color-psychology-in-ui-design) | Düşük-orta: tasarım blogları, deneysel kanıt değil |
| Sağlık/fitness tasarım sistemlerinde mavi en sık ana marka rengi (71 sistemden 24'ü mavi) | [Lazyweb araştırması, Temmuz 2026](https://www.lazyweb.com/research/what-theme-do-health-fitness-apps-use) | Orta: tek bir örnekleme, ürün denetimi değil |
| Fitness/sağlık tasarım sistemlerinin yaklaşık %55'i koyu tema varsayılanı | Aynı Lazyweb araştırması | Orta: aynı örnek, bağımsız doğrulama yok |
| Antrenman uygulamaları koyu zemin + tek enerjik vurgu (lime, turuncu, elektrik mavisi) kullanır; yoga/meditasyon ise sage, toprak ve sıcak nötrler | [InspoAI, Fitness App Color Palette](https://www.inspoai.io/blogs/fitness-app-color-palette) | Düşük: tek blog |
| Mavi/yeşil tonlara yumuşak yeşil veya teal eklemek "klinik"ten "wellness"a kaydırır | [Color Archive, Healthcare palette](https://color-archive.vercel.app/guides/color-palette-for-healthcare) | Düşük: tedarikçi sitesi |
| Kırmızı ve turuncu: iştah ve dikkat uyandırır; kalori bütçesinde aşım uyarısı olarak kullanılır | [Adobe, Color meaning](https://www.adobe.com/sg/creativecloud/design/discover/color-meaning); [Fitbit topluluğu, kalori bütçesi renkleri](https://community.fitbit.com/t5/Android-App/Budget-colors-for-food-plan-cross-platform/td-p/1897290) | Düşük: genel kılavuz ve kullanıcı forumu |
| Turuncu makro kategorisi olarak kullanılabilir (MFP'de karbonhidrat turuncu, protein pembe, yağ mor iddiası) | Web araması özeti; birincil kaynak doğrulanamadı | Çok düşük: doğrulanamadı |
| Kırmızının iştah/kalp hızı üzerine etkisi (1942 çalışması) zayıf replike; kanıt olarak kullanılmadı | [UXmatters](https://www.uxmatters.com/mt/archives/2024/07/leveraging-the-psychology-of-color-in-ux-design-for-health-and-wellness-apps.php) | Kanıt olarak kullanılmadı |

Kırmızı ve turuncunun örüntüsü: uyarı/aşım durumu (aşım, hedefin üstü) için kullanılıyor; veri kategorisi olarak da (makro) turuncu görülüyor. Bu iki kullanım aynı renkte çakışabiliyor. Kaynaklar bunu rakip uygulamalarda görsel olarak doğrulamıyor.

## 4. Örüntü özeti

- Sektör sinyali mavi-yeşil-teal ailesine yakın; ancak bu bir ürün denetimi değil, tasarım yazılarından gelen bir eğilim.
- Koyu tema yaygın bir varsayılan olarak görülüyor (tek bir örneklemde %55), fakat rakiplerin hangisinin koyu varsayılanı kullandığı bu turda doğrulanamadı.
- Kırmızı/turuncu hem uyarı hem veri kategorisi olarak kullanılabiliyor; hangi rakipte hangi biçimde kullanıldığı bu turda kanıtlanamadı.
- Wellness-odaklı uygulamalar (yoga/meditasyon) sıcak nötr ve toprak tonlara yöneliyor, antrenman uygulamaları enerjik tek vurgu kullanıyor (blog kaynağı, düşük kanıt).

## 5. Kilo Takip paleti ile karşılaştırma (src/theme.ts)

Kilo Takip mevcut paleti (`src/theme.ts`, satır 74-107, 169-170):

| Belirteç | Gece (koyu) | Gündüz (açık) |
|---|---|---|
| Zemin | `#13122A` (çivit-mor) | `#F4F7FC` |
| Kart | `#1E1C3D` | `#FFFFFF` |
| Ana vurgu | `#5BC0BE` (deniz yeşili/teal) | `#0E7490` (koyu camgöbeği) |
| Gradyan | `#5BC0BE` → `#7C9CF5` (mavi) → `#E79BC3` (pembe) | `#0E7490` → `#4338CA` → `#BE185D` |
| Başarı / Kötü / Uyarı | `#5CCB91` / `#EF7D7D` / `#E8B65A` | `#0F7A52` / `#C2322F` / `#8A5A00` |

Karşılaştırma (yalnızca Kilo Takip paletinin sektör eğilimleriyle örtüştüğü ve ayrıştığı yerler; rakip hex değerleri olmadığı için uygulamaya özgü karşılaştırma yapılamadı):

- **Aynı yönde:**
  - Ana vurgu teal/deniz yeşili ailesinde; sektörün mavi-yeşil eğilimiyle uyumlu.
  - Koyu varsayılan (`DEFAULT_SCHEME: 'dark'`); sektörde koyu varsayılanın yaygın olduğu iddiasıyla uyumlu.
  - Kötü durum kırmızı (`#EF7D7D`) ve uyarı amber (`#E8B65A`) kullanıyor; "aşım = kırmızı/turuncu" eğilimiyle uyumlu.
- **Ayrışıyor:**
  - Koyu zemin mor-çivit tonunda (`#13122A`); sektörün nötr-lacivert/siyah koyu temalarından farklı bir ton. Bu, rakiplerde doğrulanamadığı için "ayrışma" değil, "sektörle karşılaştırılamadı" olarak kalıyor.
  - Gradyanda pembe (`#E79BC3`) ve mor-mavi (`#7C9CF5`) yer alıyor; sektör eğilimlerinde bu tonlar görülmedi, ama bu eksiklik kaynaklarda da doğrulanmadı.
- **Doğrulanamadı:** Rakiplerin gerçek ana renkleri, vurguları ve kontrast oranları. Kilo Takip'in gündüz temasında vurgu (`#0E7490`) beyaz kart üzerinde 5:1 üstünde kontrast hedefliyor (kod yorumu); bu değer uygulama tarafında hesaplandı, rakip karşılaştırması yapılmadı.

## 6. Bulunamayanlar ve sınırlar

- Store ikon ve ekran görüntüleri okunamadı; hex, kontrast ve görsel tema doğrulaması yapılamadı.
- Google Play sayfaları okunamadı (FitMi, diğer Play görünümleri).
- Sektör eğilimleri çoğunlukla tasarım blogu ve tedarikçi sitelerinden; kanıt düzeyi düşük-orta.
- Önceki taramanın puan ve fiyat verileri bu raporda yeniden kontrol edilmedi.
- Bu ajan renk önerisi yapmaz; sonuçların ne anlama geldiğine karar `inovasyon-konumlandirma` ve insan incelemesine aittir.

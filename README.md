# Kilo Takip

Kişisel kilo, diyet ve vücut analizi takip uygulaması. Expo (React Native) + TypeScript.
Tüm veriler yalnızca cihazda (AsyncStorage) saklanır, hiçbir sunucuya gitmez.

## Çalıştırma

```bash
cd kilo-takip
npx expo start
```

Telefonda **Expo Go** uygulamasını aç, terminaldeki QR kodu okut.

Tarayıcıda hızlı önizleme için: `npm run web`

## Ekranlar

| Sekme | Ne yapar |
|---|---|
| **Bugün** | Sabah tartısını sorar, kaydeder. Düne göre fark, haftalık değişim, toplam değişim, hedefe kalan, BMI. Son 30 gün mini grafiği, günün diyet programı ve son analiz özeti. |
| **Grafik** | 7 gün / 30 gün / 3 ay / 1 yıl / tümü aralıklarında kilo grafiği, hedef çizgisi. En düşük–en yüksek–ortalama, haftalık hız, hedefe tahmini süre. Kayıt listesi (silmek için uzun bas). |
| **Su** | Şişe göstergesi günlük hedefe göre dolar (animasyonlu). Hazır miktar seç (200/300/500 ml, 1 L) → "Su İç". Hedef hazır seçeneklerden ya da elle ml girilerek belirlenir. Takip bölümü "Detaylı" ile aylık takvime geçer (ay ay gezilir, kareler doluluğa göre renklenir), "Sade" ile hafta görünümüne döner. |
| **Spor** | Düzenlenebilir haftalık hedef (ilerleme çubuğu ile) ve aylık takvim. Güne dokun → o güne antrenman planı kur (tür, süre, not). İstersen 4/8 hafta boyunca aynı güne otomatik tekrarlar. Sağ üstte **Salon modu**: tür seçince o günün programı (plan.ts'deki Push/Pull/Leg/Push+Pull) hareket listesi olarak gelir. Bir harekete dokununca set girişi **hemen o satırın altında** açılır, tekrar dokununca küçülür; programdaki set sayısı kadar satır hazır gelir. Set set kg/tekrar/zorlanma gir; girdiler anında kaydedilir, uygulama kapansa bile seans kaldığı yerden devam eder. "Salondan çık" seansı data bölümüne yazar. |
| **Menü → Antrenman datası** | Seanslar `25/10/2026 - Pazar - Push - 16:00/17:15` başlığıyla listelenir. **Rapor oluştur** ile veri olan günler arasından aralık seçip Excel çıkarırsın: her antrenman türü ayrı sayfa, hareketler hafta hafta kıyaslamalı (en ağır kg, ortalama kg, toplam tekrar, set, hacim, ortalama zorlanma) + özet ve ham veri sayfaları. |
| **Menü → Bildirimler** | Sabah tartısı, su hatırlatıcısı (saat aralığı + kaç saatte bir), haftalık mezura rutini (gün/saat) ve yemek saatleri (öğünden X dk önce haber verir). |
| **Diyet** | Aktif programı öğün öğün gösterir (alternatif menüler "veya" ile). Yeni hafta programı ekleme, düzenleme, **yeni haftaya kopyalama**, geçmiş programlar arasında gezinme. |
| **Analiz** | Vücut analizi ölçümlerini saklar ve **önceki ölçümle / ilk ölçümle otomatik kıyaslar**: her metriğin farkı, iyi mi kötü mü olduğu, referans aralığının içinde mi olduğu, segmental (kol/gövde/bacak) değişimler. |
| **Ayarlar** | Boy, hedef kilo, sabah hatırlatma saati, veri sayıları, sıfırlama. |

## Diyet programını hızlı ekleme

Diyet → **+ Yeni haftanın programını ekle** → **📋 Metinden yapıştır**.
Diyetisyenden gelen programı olduğu gibi yapıştırabilirsin:

```
SABAH KAHVALTISI ( 10.00-10.30 )
MENÜ-1
• AÇIK ŞEKERSİZ ÇAY
• 1 HAŞLANMIŞ YUMURTA
MENÜ-2
• OMLET / MENEMEN
ÖĞLE YEMEĞİ ( 13.00-13.30 )
• YULAF BOWL
```

- Başında işaret olmayan satır → yeni öğün (parantez içindeki saat otomatik alınır)
- `•` `-` `*` ile başlayan satır → o menünün maddesi
- `MENÜ-1`, `MENÜ 2` ya da `# Başlık` → alternatif menü

Bir önceki haftanın programı aynıysa **"Yeni haftaya kopyala"** yeterli.

## Vücut analizi ekleme

Analiz → **+ Yeni analiz ekle**. TANITA raporundaki değerleri gir; boş bıraktıklarını
uygulama mümkünse kendi hesaplar (BMI, yağ oranı, yağsız kütle, kas oranı, sıvı oranı).
"Tüm alanları göster" ile metabolizma, bel ölçüleri ve segmental tabloya ulaşırsın.

Kaydettiğin anda bir önceki ölçümle kıyaslama otomatik çıkar.

## Başlangıç verisi

İlk açılışta `src/seed.ts` içindeki veriler yüklenir:
- 15.10.2026 tarihli beslenme programı
- 29.08.2026 – 15.10.2026 arası 6 vücut analizi ölçümü (15.10 tamamı, öncekiler ağırlık/sıvı/yağ/yağsız)
- Bu ölçümlerin ağırlıkları kilo grafiğine de işlenir

Ayarlar → "Her şeyi sıfırla" bu başlangıç durumuna döner.

## TestFlight'a çıkarma

EAS proje kimliği `app.json` içinde hazır (`fd1170a2-3539-486d-b9e0-7ecdd9db6747`).

```bash
npm install -g eas-cli
eas login
eas build --platform ios --profile production
eas submit --platform ios
```

Gerekenler: Apple Developer hesabı ($99/yıl) ve `app.json` içindeki
`ios.bundleIdentifier` (`com.kaanerturkuner.kilotakip`) ile eşleşen bir App Store Connect kaydı.

Not: bildirimler Expo Go'da (özellikle Android'de) kısıtlıdır; TestFlight/gerçek derlemede
sorunsuz çalışır. Expo Go'da bildirim gelmezse uygulama yine de "bugünün kilosu" kartıyla hatırlatır.

## Dosya düzeni

```
App.tsx                      sekme çubuğu + sağlayıcılar
src/
  types.ts                   veri modelleri
  seed.ts                    ilk açılış verileri (PDF'lerden)
  store.tsx                  tüm veri + kalıcılık (context)
  storage.ts                 AsyncStorage sarmalayıcı
  analysis.ts                metrik tanımları ve kıyaslama mantığı
  workouts.ts                antrenman türleri
  dietText.ts                düz metin ⇄ öğün dönüşümü
  utils.ts                   tarih/sayı yardımcıları
  notifications.ts           günlük hatırlatma
  components/                Screen, WeightChart (SVG), Calendar, Icons, ui
  screens/                   Home, Chart, Sport, Diet(+Editor), Body(+Editor), Settings
```

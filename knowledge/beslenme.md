# Beslenme Kuralları

Uygulamanın beslenmeyle ilgili **tek doğru kaynağı**. `dietGen.ts`, `portion.ts`,
`onboarding.ts` ve `foods.ts` buradaki sayıları uygular; `nutrition-check` kodu buna
karşı denetler.

> **Ajanlar bu dosyayı değiştirmez.** Buradaki her değer bir beslenme kararıdır,
> mühendislik kararı değil. Değişmesi gerektiğini düşünen ajan raporuna yazar.

## Onay durumu

| Bölüm | Durum |
|---|---|
| BMR, TDEE, kalori tabanı | Standart literatür — **diyetisyen teyidi bekliyor** |
| Protein / yağ / karbonhidrat hedefleri | Standart aralıklar — **diyetisyen teyidi bekliyor** |
| Öğün makro dağılımı | **Onay bekliyor** — kaynağı yok, uygulama içinde belirlenmiş |
| Diyet tarzı kaydırmaları | **Onay bekliyor** — çarpanlar keyfi |
| Besin veritabanı değerleri | **Denetlenmedi** — `foods.ts` içindeki 418 satır tek tek doğrulanmadı |

İmzalayan: _(boş — diyetisyen onayı alınmadı)_
Tarih: _(boş)_

---

## 1. Bazal metabolizma (BMR)

**Mifflin-St Jeor** denklemi kullanılır:

```
temel = 10 × kilo(kg) + 6.25 × boy(cm) − 5 × yaş
erkek: temel + 5
kadın: temel − 161
```

Uygulama yeri: `onboarding.ts → bmr()`

## 2. Günlük toplam harcama (TDEE)

`TDEE = BMR × aktivite katsayısı`

| Aktivite | Katsayı | Karşılığı |
|---|---|---|
| Hareketsiz | 1.2 | Masa başı, spor yok |
| Az hareketli | 1.375 | Haftada 1–2 gün hafif aktivite |
| Orta | 1.55 | Haftada 3–4 gün antrenman |
| Aktif | 1.725 | Haftada 5–6 gün antrenman |
| Çok aktif | 1.9 | Her gün ağır antrenman veya fiziksel iş |

Varsayılan (seçim yapılmadıysa): **1.375**

## 3. Hedef kalori

`1 kg vücut ağırlığı ≈ 7700 kcal` kabulüyle:

```
kalori = TDEE + (haftalık kg değişimi × 7700) / 7
```

### Haftalık değişim hızları

| Hedef | Yavaş/Temiz | Dengeli (varsayılan) | Hızlı |
|---|---|---|---|
| Kilo vermek | −0.25 kg | **−0.5 kg** | −0.75 kg |
| Kiloyu korumak | — | **0 kg** | — |
| Kas kazanmak | +0.125 kg | **+0.25 kg** | +0.5 kg |
| Kilo almak | +0.25 kg | **+0.5 kg** | +0.75 kg |

### Güvenlik tabanı

Kilo verme ve koruma hedeflerinde kalori şu değerin altına **inemez**:

```
taban = max(BMR, 1200 kcal, TDEE × 0.75)
```

Yani açık hiçbir koşulda günlük harcamanın %25'ini geçmez ve 1200 kcal'in altına
inilmez. Sonuç 10'a yuvarlanır.

> **Bu tabanın gerekçesi korunmalı.** Metabolik uyumu ve kas kaybını sınırlamak için
> var; "daha hızlı sonuç" isteğiyle gevşetilmesi bir diyetisyen kararıdır.

Uygulama yeri: `onboarding.ts → goalKcal()`

## 4. Makro hedefleri

### Protein (vücut ağırlığına göre)

| Hedef | g / kg |
|---|---|
| Kilo vermek | 2.0 |
| Kiloyu korumak | 1.6 |
| Kas kazanmak | 2.0 |
| Kilo almak | 1.8 |

### Yağ

```
yağ(g) = max(kalori × 0.25 / 9, kilo × 0.8)
```

Yani kalorinin en az %25'i yağdan gelir, ama hormonal taban için kilo başına 0.8 g'ın
altına da inilmez — hangisi büyükse o alınır.

### Karbonhidrat

Kalan kalori: `(kalori − protein×4 − yağ×9) / 4`, negatife düşerse 0.

Uygulama yeri: `onboarding.ts → macrosFor()`

## 5. Diyet tarzı kaydırmaları

Kalori **sabit kalır**, yalnızca dağılım değişir. `dietGen.ts → applyStyle()`

| Tarz | Değişiklik |
|---|---|
| Dengeli | Değişiklik yok |
| Yüksek protein | Protein ×1.2, yağ ×0.95, karbonhidrat kalan |
| Düşük karbonhidrat | Protein ×1.1, karbonhidrat ×0.55, yağ kalan |
| Akdeniz | Yağ ×1.15, protein sabit, karbonhidrat kalan |

> **Onay bekliyor.** Bu çarpanlar uygulama içinde belirlendi, bir kaynağa dayanmıyor.
> Özellikle düşük karbonhidratta ×0.55 ve Akdeniz'de ×1.15 gözden geçirilmeli.

## 6. Öğün başına makro dağılımı

Her sütun 1.00'e toplanmak **zorundadır** — `nutrition-check` bunu her seferinde
doğrular. Uygulama yeri: `dietGen.ts → LAYOUTS`

### 3 öğün

| Öğün | Protein | Karb. | Yağ |
|---|---|---|---|
| Kahvaltı | 0.25 | 0.25 | 0.30 |
| Öğle | 0.35 | 0.40 | 0.35 |
| Akşam | 0.40 | 0.35 | 0.35 |

### 4 öğün

| Öğün | Protein | Karb. | Yağ |
|---|---|---|---|
| Kahvaltı | 0.25 | 0.25 | 0.30 |
| Öğle | 0.30 | 0.30 | 0.30 |
| Ara öğün | 0.10 | 0.15 | 0.15 |
| Akşam | 0.35 | 0.30 | 0.25 |

### 5 öğün

| Öğün | Protein | Karb. | Yağ |
|---|---|---|---|
| Kahvaltı | 0.22 | 0.22 | 0.25 |
| Kuşluk | 0.08 | 0.12 | 0.12 |
| Öğle | 0.28 | 0.28 | 0.25 |
| İkindi | 0.10 | 0.13 | 0.13 |
| Akşam | 0.32 | 0.25 | 0.25 |

### 6 öğün

| Öğün | Protein | Karb. | Yağ |
|---|---|---|---|
| Kahvaltı | 0.20 | 0.20 | 0.22 |
| Kuşluk | 0.08 | 0.10 | 0.10 |
| Öğle | 0.25 | 0.25 | 0.23 |
| İkindi | 0.09 | 0.12 | 0.12 |
| Akşam | 0.28 | 0.23 | 0.23 |
| Gece | 0.10 | 0.10 | 0.10 |

> **Onay bekliyor.** Dağılımlar matematiksel olarak tutarlı (hepsi 1.00) ama öğün
> zamanlaması açısından bir diyetisyen tarafından değerlendirilmedi.

## 7. Kısıtlar

Kısıt seçildiğinde o gruptan **hiçbir** besin menüye girmemeli — sızıntı kabul
edilemez bir hatadır. `foods.ts → allowed()`

Kısıtlar `foods.ts` içindeki `Restriction` tipinde tanımlı. Yeni besin eklenirken
besinin hangi kısıtlara takıldığı **mutlaka** işaretlenmeli; eksik işaretleme
sessizce yanlış menü üretir.

## 8. Besin verisi makul aralıkları

`nutrition-check` yeni veya değişmiş besinleri bu sınırlara karşı denetler:

| Kontrol | Sınır |
|---|---|
| 100 g'da enerji | 0–900 kcal (yağ bile 900'ü geçmez) |
| Makro toplamı | 100 g'da protein + karb. + yağ ≤ 100 g |
| Enerji tutarlılığı | `protein×4 + karb.×4 + yağ×9` beyan edilen kalorinin ±%15'i içinde |
| Negatif değer | Hiçbir alan negatif olamaz |
| Porsiyon | Adet/kaşık → gram dönüşümü 0 olamaz |

## 9. Sınır — bu dosyanın söylemediği şey

Bu dosya **ne üretileceğini** tanımlar, **kimin için güvenli olduğunu** tanımlamaz.
Uygulama tıbbi tavsiye vermez. Gebelik, emzirme, diyabet, böbrek hastalığı, yeme
bozukluğu gibi durumlarda buradaki formüller geçerli değildir ve uygulama bu durumları
sormuyor. Bu, bilinçli olarak kabul edilmiş bir kapsam sınırıdır — kullanıcı
uygulamayı kendi sorumluluğunda kullanır.

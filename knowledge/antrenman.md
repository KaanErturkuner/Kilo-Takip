# Antrenman Kuralları

Uygulamanın antrenmanla ilgili **tek doğru kaynağı**. `programGen.ts`, `exercises.ts`
ve `workouts.ts` buradaki kuralları uygular; `training-check` kodu buna karşı denetler.

> **Ajanlar bu dosyayı değiştirmez.** Buradaki her değer bir antrenman kararıdır.
> Değişmesi gerektiğini düşünen ajan raporuna yazar.

## Onay durumu

| Bölüm | Durum |
|---|---|
| Seviye tanımları | **Onay bekliyor** |
| Split–gün eşleşmeleri | **Onay bekliyor** |
| Set / tekrar / RPE şeması | Standart aralıklar — **antrenör teyidi bekliyor** |
| Seans süresi → hareket sayısı | **Onay bekliyor** |
| Sakatlık kısıtları | **Onay bekliyor — en kritik bölüm** |
| Haftalık kas grubu hacim sınırı | **TANIMLI DEĞİL** — aşağıdaki 6. bölüme bak |

İmzalayan: _(boş — antrenör onayı alınmadı)_
Tarih: _(boş)_

---

## 1. Seviyeler

| Seviye | Tanım |
|---|---|
| Yeni başlıyorum | 1 yıldan az düzenli antrenman |
| Orta seviye | 1–3 yıl düzenli antrenman |
| İleri seviye | 3 yıldan fazla, teknik oturmuş |

Seviye, hangi hareketlerin verilebileceğini belirler (`exercises.ts → levelAllowed`).
Yeni başlayana ileri seviye hareket **verilmez** — bu kuralın sızması yaralanma
riskidir.

## 2. Antrenman yeri ve ekipman

| Yer | Erişilebilen ekipman |
|---|---|
| Spor salonu | Halter, dambıl, makine, kablo, kettlebell, bant |
| Evde ağırlıkla | Dambıl, kettlebell, direnç bandı |
| Sadece vücut ağırlığı | Hiçbiri |

Kullanıcının erişimi olmayan ekipmanı gerektiren hareket programa **girmez**
(`exercises.ts → equipmentAllowed`).

## 3. Split'ler ve uygun gün sayıları

| Split | Uygun haftalık gün |
|---|---|
| Tüm vücut | 2, 3, 4 |
| Üst / Alt | 2, 4, 6 |
| Push / Pull / Leg | 3, 6 |
| PPL + Üst/Alt | 5 |
| Göğüs-Sırt / Omuz-Kol / Bacak (Arnold) | 3, 6 |
| Kas grubu bölünmesi (bro) | 5, 6 |

Listede olmayan bir gün sayısıyla split eşleştirilmez.

## 4. Set / tekrar / RPE şeması

### Set sayısı (seviye × hareket tipi)

| Seviye | Bileşik hareket | İzole hareket |
|---|---|---|
| Yeni başlayan | 3 | 2 |
| Orta | 4 | 3 |
| İleri | 5 | 4 |

### Tekrar ve RPE (hedefe göre)

| Hedef | Bileşik | İzole | RPE |
|---|---|---|---|
| Kas kazanmak / kilo almak | 6–10 | 10–15 | 7–8 |
| Kilo vermek | 8–12 | 12–15 | 7–8 |
| Kiloyu korumak | 8–12 | 10–15 | 7 |

Uygulama yeri: `programGen.ts → scheme()`

## 5. Seans süresi → hareket sayısı

| Süre | Hareket sayısı |
|---|---|
| 30 dk | 4 |
| 45 dk | 5 |
| 60 dk | 6 |
| 75 dk | 7 |
| 90 dk | 8 |

Uygulama yeri: `programGen.ts → EXERCISE_COUNT`

## 6. Haftalık kas grubu hacmi — TANIMLI DEĞİL

**Bu, kadronun bulduğu en önemli boşluk.**

Kodda hareket başına set sayısı var (bölüm 4), ama **kas grubu başına haftalık toplam
set sınırı hiçbir yerde yok.** Haftalık hacim, split × gün sayısı × hareket sayısı ×
set sayısının kendiliğinden ortaya çıkan sonucu. Yani:

- Alt sınır yok: "tüm vücut, 2 gün, 30 dk, yeni başlayan" kombinasyonunda bir kas
  grubu haftada 2–3 sete düşebilir — gelişim için yetersiz olabilir.
- Üst sınır yok: "bro split, 6 gün, 90 dk, ileri" kombinasyonunda bir kas grubu
  haftada 30+ set alabilir — toparlanma kapasitesini aşabilir.

`training-check` bu sınırlar tanımlanana kadar hacmi **denetleyemez**; yalnızca
hesaplayıp raporlar.

**Antrenör kararı gerekiyor:** her kas grubu için haftalık minimum ve maksimum set
sayısı, ve bu sınırların seviyeye göre değişip değişmediği. Karar verildiğinde buraya
tablo olarak yazılacak ve `programGen.ts` içinde zorlanacak.

```
| Kas grubu | Haftalık min set | Haftalık maks set |
|---|---|---|
| ... | ... | ... |
```

## 7. Sakatlık kısıtları — en kritik bölüm

Kullanıcı bir bölgeyi işaretlediğinde o bölgeyi zorlayan hareketler sınırlanır
(`exercises.ts → cautionAllowed`).

| İşaretlenen | Sınırlanan hareketler |
|---|---|
| Diz | Squat, lunge, leg extension |
| Bel | Deadlift, barbell row, RDL |
| Omuz | Bench press, dips, upright row |
| Dirsek | Skull crusher, overhead extension |
| El bileği | _(`exercises.ts` içinde tanımlı)_ |

**Bu filtrenin sızması kabul edilemez.** Diğer tüm kurallar yanlış program üretir;
bu kural yanlış çalışırsa gerçek bir yaralanmaya yol açar. `training-check` her
denetimde bunu ayrıca ve açıkça kontrol eder.

Uygulama ayrıca ağrıyı teşhis etmez ve tedavi önermez. İşaretlenen bölge yalnızca
hareket seçimini daraltır; "şu ağrı şu demektir" türünde hiçbir çıkarım yapılmaz.

## 8. Kardiyo

| Tercih | Karşılığı |
|---|---|
| İstemiyorum | Sadece ağırlık |
| Hafif | Isınma ve toparlanma amaçlı 15–20 dk |
| Orta | Yağ yakımı için 25–35 dk tempolu |
| HIIT | Kısa ve yüksek şiddetli aralıklar |

HIIT'in yeni başlayanlara ve sakatlık işaretlemesi olanlara verilip verilmeyeceği
**tanımlı değil — antrenör kararı gerekiyor.**

## 9. Kas grubu dengesi

Program üretirken kontrol edilmesi gereken dengeler:

- **İtme / çekme:** haftalık itme ve çekme set sayısı birbirine yakın olmalı; çekme
  lehine olması kabul edilebilir, itme lehine ağır sapma omuz sorunu riskidir.
- **Ön / arka bacak:** ön bacak (quad) ağırlıklı program arka bacak (ham) ve kalçayı
  ihmal etmemeli.
- **İhmal edilen grup:** hiçbir kas grubu haftada 0 set almamalı (kardiyo hariç).
- **Ardışık gün:** aynı kas grubu yeterli dinlenme olmadan üst üste gelmemeli.
  "Yeterli"nin kaç gün olduğu **tanımlı değil — antrenör kararı gerekiyor.**

Öne çıkarılmak istenen kas grupları (`emphasis`) sıralamada öne alınır, ama bu
dengeleri bozmamalı.

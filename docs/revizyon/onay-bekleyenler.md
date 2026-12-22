# Revizyon: onay bekleyen maddeler

Bu maddelerde sayı ya da karar gerekiyor. CLAUDE.md gereği bu sayılar
`knowledge/` dosyalarında onaylı değilse uydurulmadı; önerilen yöntem aşağıda.

## 4. Porsiyon kısayolları (kase, dilim, yemek kaşığı, avuç)

Gram karşılıkları besine göre değişiyor ve `knowledge/beslenme.md` içinde yok.
Uygulama bu birimleri, besin başına gram tablosu gelene kadar göstermiyor.

Önerilen veri biçimi: `FoodDef`'e opsiyonel `household?: Record<string, number>`
(birim adı → gram). Örnek: `{ 'yemek kaşığı': 15, 'kase': 150 }`.
**Onay gerekli:** birim listesi ve her besin için gram değerleri.

## 8. Uyarlanabilir kalori önerisi

Önerilen formül (uygulanmadı):

- Harcama tahmini (kcal/gün) = ortalama alınan kalori − (haftalık trend değişimi kg × kcal/kg) ÷ 7
- Veri: en az 14 günlük kayıt; trend `src/trend.ts` (EWMA) üzerinden.
- Öneri, kullanıcı onayı olmadan hedefi değiştirmez.

**Onay gerekli:** `kcal/kg` değeri (yaygın olarak kullanılan yaklaşık değer
7700 kcal/kg, ancak bu, bu projede onaylı bir sayı değil) ve öneriyi
açma/kapama kararı.

## 10. FDC verisi (kısmen tamamlandı)

- Yapılan: Foundation + SR Legacy toplu CSV'den 69 pool satırı için lif, şeker,
  sodyum eklendi (`src/fdcNutrients.ts`, `scripts/fdc-yerel.mjs`).
- Eşleşmeyen 3 satır: `kiyma`, `sut`, `suttam` (sorgu terimleri eşleşmedi).
- Kalori/makro farkları `docs/revizyon/fdc-karsilastirma.md` içinde; değişiklik
  için knowledge/beslenme.md onayı gerekir.
- Yapılmadı: "birkaç bin malzeme" ve Türkçe adlar. Türkçe ad çevirisi elle
  onaylanmalı; bu sayıda çeviri için onay gerekiyor.

## 11. Open Food Facts kendi besin formu

Atıf eklendi (Ayarlar). Kullanıcı tarafından eklenen besinler için Supabase
tablosu ve şema değişikliği gerekiyor; veri katmanı işi olduğu için yapılmadı.

## 13. Türk yemekleri (TürKomp)

TürKomp'tan toplu kopyalama yapılmadı: sitede yeniden kullanım izni yazmıyor.
Ev yemekleri tarif olarak malzemelerden hesaplanacak; tarif kaydetme
özelliği ve malzeme gramajları onay bekliyor.

## 14. Egzersiz MET değerleri

Yapılmadı. 2024 Adult Compendium kodlarıyla eşleşme yapılmadı; MET sayıları
`knowledge/antrenman.md`'ye insan onayıyla girer. Öneri tablosu bir sonraki
adımda hazırlanabilir.

## 15. Ek besin alanları

`FoodDef` / `Food` tiplerinde lif, şeker, sodyum zaten var; değerler
`src/fdcNutrients.ts` üzerinden okunup öğün satırındaki ayrıntı penceresinde
gösteriliyor (`PortionSheet`).

## Kaan'ın kararları

- 20 Aralık dalı main'e alınsın mı? (Bu dal henüz main'e alınmadı.)
- Uyarlanabilir kalori önerisi eklensin mi?
- Gizlenecek özellikler var mı (tahliller, başarımlar, pilates)?

Barkod kamerası: kapsam dışı bırakıldı.

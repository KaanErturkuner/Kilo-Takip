# Revizyon: karar ve durum notu

Kullanıcı onayıyla, cevap verilemeyen sorularda en makul varsayılan seçildi.
Her madde için durum ve varsayılan belirtilmiştir.

## Kararlar (varsayılan uygulandı)

| Konu | Varsayılan | Durum |
|---|---|---|
| 20 Aralık dalı main'e alınsın mı? | Hayır, main'e dokunulmadı | Kullanıcı kararı bekleniyor |
| Barkod kamerası | Kapsam dışı (kullanıcı kararı) | Yapılmadı |
| Uyarlanabilir kalori önerisi | Eklendi, **otomatik değiştirmez** | Kullanıcı "uygula" dedikten sonra hedef değişir |
| Gizlenecek özellikler | Yok; değişiklik yapılmadı | — |

## Porsiyon ölçüleri (madde 4) — yapıldı

- Kaynak: USDA FoodData Central `food_portion` tablosu (kamu malı), 44 besin.
- Birimler: yemek kaşığı, çay kaşığı, bardak (USDA cup ≈ 240 ml), dilim.
- Gösterim: `PortionSheet` içinde "1 dilim ≈ 17 g" gibi seçenekler.
- Eksik: kase, avuç gibi Türk ölçüleri yalnızca USDA'da olmadığı için eklenmedi.

## Uyarlanabilir kalori (madde 8) — yapıldı, onay bekliyor

- Formül: `docs/revizyon/onay-bekleyenler.md` (aşağıda) ve `src/calorieSuggest.ts`.
- `kcal/kg = 7700` varsayılanı: yaygın kullanılan yaklaşık değer, **onaylı değil**.
- Hedef yönü: hedefin 1 kg üstünde haftada −0,5 kg, altında +0,25 kg; alt sınır 1200 kcal.
- Veri şartı: son 14 günde en az 10 gün besin kaydı ve yeterli tartı.

Formül:
- harcama = ortalama alım − (haftalık trend değişimi × 7700 ÷ 7)
- önerilen hedef = harcama + (hedef yönü × 7700 ÷ 7)

## FDC verisi (madde 10) — kısmen

- Yapıldı: 66/69 besin için lif, şeker, sodyum (100 g başına) ve ev ölçüleri.
- Eşleşmeyen: `kiyma`, `sut`, `suttam` (sorgu terimleri).
- Kalori/makro farkları: `docs/revizyon/fdc-karsilastirma.md`; `foods.ts` değiştirilmedi.
- Yapılmadı: "birkaç bin malzeme" ve Türkçe ad çevirileri. Çeviri için insan onayı gerekir.

## Açık Food Facts kendi besin formu (madde 11) — yapılmadı

Atıf eklendi. Kullanıcı tarafından eklenen besinler için Supabase tablosu ve
şema değişikliği gerektiriyor; veri katmanı işi olduğu için yapılmadı.

## TürKomp (madde 13) — yapılmadı

Varsayılan: toplu kopyalama yapılmadı (yeniden kullanım izni yok). Ev yemekleri
tarifleri için tarif kaydetme özelliği ayrıca gerekir.

## Egzersiz MET (madde 14) — öneri tablosu hazır, uygulanmadı

- `docs/revizyon/met-oneri.md`: 200 hareket, 186'sı Compendium 2024 koduna
  bağlandı; 14 kardiyo hareketi için kod doğrulanamadı ("eşleşme yok").
- Yapıldı: çalışma ağırlıklarında ekipman ve bileşik/izole kuralı.
- Uygulanmadı: `exercises.ts` ve `knowledge/antrenman.md` değiştirilmedi
  (knowledge dosyası insan imzası ister).

### Kilo kontrolü (madde 14, ikinci kısım) — düzeltildi

Kalori tahmini çağrılarının çoğu kullanıcının kilosunu geçirmiyordu (70 kg
varsayılanı kullanılıyordu). Artık son tartı kilosu geçiriliyor:
`GymModeScreen`, `ProgramEditorScreen`, `gym.ts` (`lastWeightKg` ile).

## Veri kaybı (madde 9) — kısmen

- Yapıldı: günlük CSV dışa aktarma (Ayarlar).
- Yapılmadı: cihaz değişiminde geri yükleme testi (cihaz ve Supabase gerektirir).

## Spor ve Diyet raporu

Kullanıcı sonraya bıraktı; bu belgede ele alınmadı.

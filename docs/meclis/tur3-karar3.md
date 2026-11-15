# Tur 3 — Karar verici 3: Erişilebilirlik ve kullanıcı dostu tasarım

Tarih: 2026-11-05. Kapsam: yalnızca okuma ve ölçüm. Uygulama kodu, `knowledge/` ve diğer belgeler değiştirilmedi. Yalnızca bu dosya yazıldı.

## Kanıt sınırı

- Cihaz, emülatör, TalkBack/VoiceOver ve klavye testi yapılmadı. `CLAUDE.md` gereği klavye davranışı web önizlemesinde doğrulanamaz.
- Kontrast oranları WCAG 2.x formülüyle `src/theme.ts` renk değerlerinden hesaplandı. Metnin boyutu ve ağırlığı her kullanım yerinde ayrıca sınıflandırılmadı.
- Dokunma alanı boyutları ikon ölçüleri okunmadan değerlendirildi; yalnızca `hitSlop` ve `minHeight` değerleri tarandı.
- Kullanıcı verisi yok. Hiçbir oy kullanıcı davranışı ölçümüne dayanmıyor.

## Yapılan ölçümler

| Konu | Bulgu | Kaynak |
|---|---|---|
| Ekran okuyucu etiketleri | `accessibilityLabel` / `accessibilityRole` / `accessibilityState` / `accessibilityLiveRegion`: 306 eşleşme, 40 dosya | `src/` taraması |
| Hareket azaltma | `isReduceMotionEnabled` ve `reduceMotion` yok; `AccessibilityInfo` yok | `src/` taraması |
| Geri tuşu | `BackHandler` yok | `src/` taraması |
| RTL / dil | `I18nManager.forceRTL` ile yön zorlaması var | `src/i18n/index.ts` 155–157 |
| Sonsuz animasyon | `Mini.tsx` içinde 38 animasyon/döngü eşleşmesi; `StreakFlame.tsx` 43, 60 | Tur 1–2 kanıtlarıyla uyumlu |
| Dokunma alanı | Buton `minHeight: 46` (`ui.tsx` 346). Küçük ikon düğmelerinde `hitSlop` 6–8 (`ui.tsx` 688, `DietScreen.tsx` 607, `GymModeScreen.tsx` 796) | `src/components/ui.tsx`, ekranlar |

**Kontrast (WCAG oranı, hesaplandı):**

| Çift | Oran | Eşik | Durum |
|---|---|---|---|
| Gece `textFaint` #7A76A0 / kart #1E1C3D | 3,82:1 | 4,5:1 | Başarısız |
| Gece `textFaint` / zemin #13122A | 4,29:1 | 4,5:1 | Başarısız |
| Gündüz `textFaint` #8192A8 / kart #FFFFFF | 3,18:1 | 4,5:1 | Başarısız |
| Gündüz `textFaint` / zemin #F4F7FC | 2,96:1 | 3:1 (büyük metin) | Başarısız |
| Gece `text`, `textDim`, `accent`, `warn`, `good`, `bad` (kart üstü) | 5,5:1 ile 13,8:1 arası | 4,5:1 | Geçiyor |
| Gündüz `text`, `textDim`, `accent`, `good`, `bad`, `warn`, `violet` (beyaz üstü) | 5,4:1 ile 18,0:1 arası | 4,5:1 | Geçiyor |

`textFaint` 131 kullanımla 43 dosyada geçiyor. Küçük metin olarak kullanılan yerler sınıflandırılmadı; yine de iki temada da AA eşiğinin altında kalması bir kusur. Üç tarafın hiçbiri bu konuya değinmiyor.

## Erişilebilirlik ölçütleri (özet)

| Ölçüt | P1 | P2 | P3 | Not |
|---|---|---|---|---|
| Kontrast | Ele alınmamış | Ele alınmamış | Ele alınmamış | `textFaint` başarısız; ortak eksik |
| Hareket azaltma | Ele alınmamış | Ele alınmamış | Ele alınmış (öneri ve kanıt) | Kod kanıtı tam; yalnızca P3 öneriyor |
| Dokunma alanı | Ele alınmamış | Ele alınmamış | Ele alınmamış | Küçük `hitSlop` riski; ölçülmedi |
| Ekran okuyucu | Etiket kapsamını doğru tespit etmiş | Ele alınmamış | Ele alınmamış | 306 etiket var; tam kapsam ölçülmedi |
| Klavye ve geri tuşu | "Bitti" çubuğunu doğru tespit etmiş | Ele alınmamış | `BackHandler` eksikliğini ele almış | Klavye kuralı CLAUDE.md'de |
| Dil ve RTL | Ele alınmamış | Ele alınmamış | Ele alınmamış | RTL altyapısı var, test edilmedi |
| Bilişsel yük | Güçlü (tek karar, açık varsayılan, jargon) | Yoğun ekranlar, azaltma önerisi yok | Bildirim yükü ele alınmış | Bilişsel erişilebilirlik en çok P1'de |
| Hata önleme ve geri alma | Üzerine yazmada onay | Geri alma ve doğrulama | Sahte "hepsi yapıldı" kaldırılıyor | P1 ve P3 dolaylı olarak değiniyor |

## Puanlar (1–5, 5 en iyi)

Puanlar, önerilen yön uygulandığında beklenen durum ile bugünkü kod kanıtı birlikte tartılarak verildi.

| Başlık | P1 | P2 | P3 | Gerekçe |
|---|---|---|---|---|
| 1. Ne kadar kullanışlı? | 4 | 3 | 3 | P1: günlük iş (öğün, su, kilo) kısa akışla hızlanıyor. P2: derinlik değerli, ama Tur 1–2'de kanıtlanan kalori, sakatlık ve kas hacmi sapmaları çıktıyı güvenilmez kılıyor. P3: halka, hafta şeridi ve Mini komutları iş görüyor; widget yok ve bildirim yükü var. |
| 2. Ne kadar kullanıcı dostu? | 4 | 2 | 3 | P1: tek giriş, tek karar, adım göstergesi ve jargon açıklaması bilişsel yükü düşürür. Ekran okuyucu ve kontrast için somut öneri yok. P2: yoğun ekranlar ve 306 kayıtlık veri; erişilebilirlik konusunda öneri yok. P3: geri tuşu ve hareket azaltma eksikliğini kod kanıtıyla doğru tespit ediyor; ancak önerilerin yalnızca bir kısmı kullanıcı dostluğunu kapsıyor. |
| 3. Kullanıcıyı kendine bağlama (sağlıklı mı?) | 3 | 3 | 3 | P1: güven ve az hatadan gelen bağlılık, kasıtlı olarak nötr. P2: değer kaynağı (rapor, menü) var, ama yanlış sayı bağlılığı bitirir. Yeme bozukluğu riski işaretli: kalori alt sınırı (1200 taban) ve "aştın" dili. P3: seri, toplu işaret ve kırmızı dil riskli; öneriler bunları kaldırıyor, rozet birikimi sağlıklı kalıyor. Üç taraf eşit; bu başlık oyu belirlemiyor. |
| 4. Yapması gereken iş ve doğruluk | 3 | 4 | 2 | Puanlar yön üzerinden. P1: kayıt sadeleşiyor, ama üzerine yazma onayı ve diğer onaysız akışlar kapanmazsa güven zedelenir (Diyet persist, `DietSetupScreen.tsx` 416, 920). P2: kalori, sakatlık, kas hacmi ve besin verisi için en somut doğruluk önerileri. Bugünkü kod kanıtı P2 alanında düşük (2). P3: yalnızca toplu "hepsini yapıldı" kaydını ele alıyor. |
| 5. Mini: kullanım ve verim | 3 | 2 | 3 | P1: tur ve seçenek düğmeleri var; örnek cümle ve açık sınır eksik. P2: besin değerleri onaysız yazılıyor, kota yok, kullanım ölçülmüyor. P3: komut kanalı verimli; sallama ve döngü animasyonu başlık 7'de sayılıyor, burada yalnızca komut verimi değerlendi. |
| 6. Geçiş ve merak | 2 | 2 | 3 | P1: merakın azalmasını bilinçli bedel olarak kabul ediyor. P2: bu alan için öneri yok, yorum sınırlı. P3: sonraki hedef, tanıtım turu ve veriye bağlı kutlama iyi; merak hareket azaltma ile çakışmadan kurulabilir. |
| 7. Diğer (güven, performans, erişilebilirlik, bakım) | 3 | 2 | 4 | P1: ekran okuyucu etiketleri ve "bitti" çubuğu iyi, ama kontrast ve hareket ele alınmıyor. P2: erişilebilirlik önerisi yok; bakımda knowledge belgesi sürüklenmesi, ölü kod (`generateProgram`) ve onaysız tablo var. P3: hareket azaltma, sonsuz döngüler, geri tuşu ve kırmızının kaldırılması en somut erişilebilirlik önerileri; kontrast ve ekran okuyucu ele alınmamış, widget native bakım yükü getiriyor. |

**Toplam:** P1 **22/35**, P2 **18/35**, P3 **21/35**.

## Ortak eksik (hiçbir tarafta yok)

1. `textFaint` kontrastı: iki temada da AA altında. Düzeltme `src/theme.ts` içinde, yani `.ts` değişikliği; OTA ile gider. Hedef: metin için en az 4,5:1.
2. Ekran okuyucu ve dokunma alanı denetimi: cihazda test edilmeden kapsam tespit edilemiyor.

## Oyum: Parti 1 — gerekçe

Parti 1 yönü toplamda öne geçiyor (22/35 ve 21/35) ve erişilebilirlik ölçütlerinin en geniş kısmını kapsıyor: tek karar ve açık varsayılan bilişsel yükü düşürür, üzerine yazma onayı ve geri alma hata önlemeyi güçlendirir, etiket kapsamı zaten geniş (306 eşleşme). Parti 3 yalnızca başlık 7'de (4/5 ve 3/5) önde, çünkü hareket azaltma ve sonsuz döngü konusunda somut öneri veriyor ve bu Parti 1'in hiç ele almadığı bir boşluk. Fark tek puan olduğu için oy kararsız sayılmalı. Parti 1'i seçmemin nedeni, ele aldığı bilişsel ve hata önleme ölçütlerinin daha geniş kullanıcı kitlesini etkilemesi (yeni başlayanlar, okuma ve dikkat güçlüğü yaşayanlar).

Koşul: Kazanan yönle birlikte şu iki madde eklenmeli, çünkü hiçbir tarafın metninde yok: (a) Parti 3'ün hareket azaltma maddesi (`AccessibilityInfo.isReduceMotionEnabled` kontrolü, `StreakFlame.tsx` 43/60 ve `Mini.tsx` döngülerinin bu kontrole bağlanması; `.ts`/`.tsx` olduğu için OTA ile gider) ve (b) `textFaint` kontrast düzeltmesi (`src/theme.ts`, iki tema için en az 4,5:1; OTA ile gider).

**Oyum: Parti 1 — gerekçe yukarıda.**

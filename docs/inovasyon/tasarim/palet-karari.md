# Palet kararı: üç yönün karşılaştırması

Tarih: 2026-11-05. Girdi: `docs/inovasyon/tasarim/palet-secenekleri.json` (üç taslak palet), `docs/inovasyon/psikoloji-2026-11-05.md` (psikolog raporu), `docs/inovasyon/rakip-renkleri-2026-11-05.md` (rakip raporu).

Bu rapor bir karar vermez; seçimi kolaylaştırır. Paletler taslaktır ve JSON'un kendi notuna göre kontrast denetiminden geçmeden uygulamaya alınmaz.

**Kapsam notu:** `src/` bu raporda yeniden okunmadı; renk değerleri JSON'dan alındı. JSON'da iddia ya da kullanım alanı alanı yoktur. Aşağıdaki "iddia" satırı paletin adından çıkarılmış bir yorumdur ve öyle etiketlidir.

## 1. Üç yön

| Palet | Tema | Ad (JSON) | Ad çağrışımı (iddia, paletin adından) |
|---|---|---|---|
| A | Koyu | Sakin Teal | Sakinlik, sakin ve az uyaran bir arayüz |
| B | Koyu | Enerji Mercan | Enerji, canlılık, daha yoğun vurgu |
| C | Açık | Açık Güven | Güven, netlik, açık zemin |

Rakip raporu: rakip hex değerleri ve kontrast oranları doğrulanamadı. Sektör eğilimi (düşük-orta kanıt) mavi-teal ailesine ve koyu varsayılana yakın; "aşım = kırmızı/turuncu" eğilimi de var. Bu, rakiplerle doğrudan karşılaştırma yapılamadığı anlamına gelir.

## 2. WCAG 2.x kontrast oranları

Hesap: göreli parlaklık (sRGB doğrusallaştırma, L = 0,2126R + 0,7152G + 0,0722B) ve (L1 + 0,05) / (L2 + 0,05). Değerler Node ile hesaplandı, elle tahmin edilmedi. Ondalık ayracı Türkçe biçimde yazıldı. Metin için eşik 4,5:1, UI sınırı için 3:1 (WCAG 1.4.3, 1.4.11).

| Çift | Eşik | A Sakin Teal | B Enerji Mercan | C Açık Güven |
|---|---|---|---|---|
| text / bg | 4,5 | 17,09 GEÇER | 17,23 GEÇER | 17,03 GEÇER |
| text / card | 4,5 | 15,42 GEÇER | 15,66 GEÇER | 17,85 GEÇER |
| textDim / bg | 4,5 | 9,00 GEÇER | 9,46 GEÇER | 7,23 GEÇER |
| textDim / card | 4,5 | 8,13 GEÇER | 8,60 GEÇER | 7,58 GEÇER |
| accent / bg | 4,5 | 8,67 GEÇER | 7,02 GEÇER | 5,11 GEÇER |
| accent / card | 4,5 | 7,83 GEÇER | 6,38 GEÇER | 5,36 GEÇER |
| good / bg | 4,5 | 9,74 GEÇER | 10,85 GEÇER | 4,79 GEÇER (ince marj) |
| good / card | 4,5 | 8,79 GEÇER | 9,86 GEÇER | 5,02 GEÇER |
| warn / bg | 4,5 | 8,72 GEÇER | 11,32 GEÇER | 4,79 GEÇER (ince marj) |
| warn / card | 4,5 | 7,87 GEÇER | 10,29 GEÇER | 5,02 GEÇER |
| bad / bg | 4,5 | 6,77 GEÇER | 5,02 GEÇER | 6,17 GEÇER |
| bad / card | 4,5 | 6,11 GEÇER | 4,56 GEÇER (ince marj) | 6,47 GEÇER |
| border / card (UI sınırı) | 3,0 | **1,38 BAŞARISIZ** | **1,25 BAŞARISIZ** | **1,48 BAŞARISIZ** |
| border / bg (UI sınırı) | 3,0 | **1,53 BAŞARISIZ** | **1,37 BAŞARISIZ** | **1,42 BAŞARISIZ** |

Özet:
- Üç palette de tüm metin çiftleri eşiği geçiyor. Hiçbiri metin kontrastı açısından başarısız değil.
- Üç palette de form alanı sınırı (`border`) 3:1 eşiğinin çok altında. Bu, psikolog raporunun mevcut tema için bulduğu sorunun aynısı. Hiçbir palet bu sorunu çözmüyor; her birinde ayrıca düzeltilmesi gerekiyor.
- Uyarı renkleri en az marjlı olanlar: B'de `bad/card` 4,56; C'de `good` ve `warn` 4,79–5,02.

**Psikolog raporuyla uyumsuzluk:** Psikolog raporu açık temada `accent` (#0E7490) / kart (#FFFFFF) çiftini 4,48:1 olarak veriyor. Aynı renkler bu hesapta 5,36:1 çıkıyor. Bu iki değerin birinde hata var. Psikolog raporundaki sayının yeniden doğrulanması öneriliyor; kararın bağlı olduğu bir değer olmadığı için bu raporda yeni değer kullanıldı.

**Hesaplanmayanlar (üç palet için de):** Birincil düğme (`accent` zemin + `onAccent` yazı) ve `accentSoft` zemini JSON'da yok. Psikolog raporundaki `textFaint` ve `violet` rolleri de üç palette tanımlı değil. Bu roller uygulamada hâlâ var; palet seçilse bile düzeltilmeleri ayrıca gerekir.

## 3. Kanıt düzeyi (psikolog raporundaki sınıflamaya göre)

| Palet | Kontrast iddiası | Renk-duygu iddiası | Dayanak |
|---|---|---|---|
| A Sakin Teal | Doğrulanabilir (hesaplandı) | "Sakinlik" zayıf kanıt (E7) | Teal ailesi sektör eğilimiyle uyumlu, düşük-orta kanıt |
| B Enerji Mercan | Doğrulanabilir (hesaplandı) | "Enerji" zayıf kanıt (E7); kırmızı-etki bulgusu tekrarlanamadı (E8) | Mercan/kırmızı ailesi sektörde tipik değil; kanıt yok |
| C Açık Güven | Doğrulanabilir (hesaplandı) | "Güven" zayıf kanıt (E7) | Açık tema tercihi için kanıt zayıf (E5, E6) |

Hiçbir palet için "renk X ruh hali Y yapar" türünden bir iddia kanıtla desteklenmiyor (psikolog raporu, reddedilenler bölümü). Palet seçimi bu yüzden kontrast, tutarlılık ve uyarı dili üzerinden gerekçelendirilmeli.

Tutma üzerine etki: Hiçbir palet için tutma etkisi ölçülmedi. Psikolog raporuna göre tutma üzerindeki en somut etkiler kontrast, tutarlılık ve geri bildirim dili. Palet seçimi tek başına tutmayı değiştirecek bir kanıt yok; A/B testi gerekir (psikolog raporu 6.2, D30 metrik, kolu başına yaklaşık 1.370 ile 8.400 kullanıcı).

## 4. Riskler

### A Sakin Teal

- **Form alanı sınırı (1,38 / 1,53):** Alan sınırı görme azlığı olan kullanıcılarda belirsiz kalır. Palet kabul edilmeden önce `border` 3:1'e çekilmeli.
- **Accent ve good yakın (ikisi de yeşil-teal ailesi, `#5BC0BE` ve `#34D399`):** Birincil vurgu ile "iyi" durumu renkle ayırt etmek zor. Ayrımın metin ya da simgeyle sağlanması gerekir (E2).
- **Kırmızı-yeşil (E4):** `good` yeşil ile `bad` kırmızımsı (`#F87171`) renk körlüğünde birbirine yaklaşır. Durum metinle ayrılmalı; mevcut `Badge` ve `fieldError` bunu yapıyor.
- **Tutma baskısı:** Palet kendi başına baskı yaratmaz. Baskı riski, kırmızı ve seri (streak) dili kullanımından gelir (psikolog raporu, bölüm 4).

### B Enerji Mercan

- **Vurgu ve tehlike rengi çakışıyor:** Vurgu `#FB7185` (mercan-pembe-kırmızı), `bad` `#EF4444` (kırmızı). Birincil eylem ile hata aynı kırmızı ailesinde. Bu, "kırmızı = ceza/hata" okumasını birincil eylemlere de taşıyabilir.
- **Kalori aşımı ve ceza hissi (E14):** Kırmızı-ailesi vurgu, kalori takip uygulamasında yargılayıcı okunabilir. Psikolog raporu kırmızının kalori aşımında kullanılmasını yüksek riskli buluyor. Bu palet bu riski artırır.
- **`bad` / kart kontrastı 4,56:** Geçiyor ama marj çok ince.
- **Kırmızı-yeşil (E4):** `good` `#4ADE80` ile `bad` `#EF4444` renk körlüğünde ayrılmaz; metinle ayrılmalı.
- **Ad iddiası:** "Enerji" çağrışımı için kanıt yok (E7). Yoğun vurgu, koyu zeminde göz yorabilir; bu bir kullanılabilirlik iddiası, ölçülmedi.

### C Açık Güven

- **Açık tema varsayılan olarak DEFAULT_SCHEME=dark ile çelişiyor:** Varsayılanı değiştirmek ürün kararıdır ve test olmadan önerilmez (psikolog raporu, 6.3).
- **Form alanı sınırı (1,48 / 1,42):** A ile aynı sorun.
- **Uyarı renkleri zemine yakın:** `good` 4,79 ve `warn` 4,79 (bg üzerinde). Geçiyor, ama marj ince.
- **Sıcak tonlar:** `warn` (`#B45309`, kahverengi-turuncu) ve `bad` (`#B91C1C`, koyu kırmızı) birbirine yakın. Renk körlüğünde `good` (`#15803D`, yeşil) ile `bad` da ayrılmaz; metinle ayrılmalı.
- **Tutma baskısı:** A ile aynı; baskı riski kırmızı ve seri dilinden gelir, palette özgü değil.

## 5. Önerilen varsayılan tema

**Öneri: koyu tema, Palet A (Sakin Teal) ile.**

Gerekçeler:
1. Mevcut `DEFAULT_SCHEME = 'dark'` değişmeden kalır. Psikolog raporu varsayılanı test olmadan değiştirmemeyi öneriyor; bu öneri bu seçimle çakışmaz.
2. Üç koyu-palet adayı arasında A, en yüksek marjı veriyor: `bad` 6,11 (kart) ve `warn` 7,87; metin çiftleri 8,13 ile 15,42 arasında.
3. Kırmızı-ailesi vurgu kullanmıyor; kırmızı yalnızca hata için kalıyor (B'deki çakışma olmuyor).

Koşullar (A kabul edilmeden önce):
- `border` değeri kart ve zemin üzerinde en az 3:1'e çekilmeli ve yeniden ölçülmeli.
- Birincil düğmenin (`accent` zemin + `onAccent` yazı) kontrastı ölçülmeli; `accentSoft` ve `textFaint` tanımlanıp ölçülmeli.
- `good` ile `accent` ayrımı metin ya da simgeyle yapılmalı.

**Açık tema:** Açık tema için C (Açık Güven) uygun bir eş. Varsayılan yapılmamalı; kullanıcı açık temayı seçebilsin diye ayrı bir seçenek olarak sunulmalı.

**Palet A'yı varsayılan tema yapmak** bir "varsayılan değişikliği" değil, mevcut koyu varsayılanın paleti. Varsayılanın koyu kalmasına karar verilirse, A'nın bu koşullarla kullanılması uygun.

## 6. İnsan kararı gerekenler

1. Hangi palet (A, B ya da C) uygulamaya alınacak.
2. Koyu varsayılan korunacak mı; açık tema yalnızca seçenek olarak mı kalacak (psikolog raporu, bölüm 9, madde 1).
3. Alan sınırı (`border`) için hangi değer kabul edilecek; bu bir tasarımcı kararı.
4. Psikolog raporundaki `accent` / kart değeri (4,48) ile bu raporun değeri (5,36) arasında hangisinin doğru olduğu.

## 7. Sonuç

| Palet | Metin kontrastı | Form sınırı | Kırmızı çakışma | Tutma/ceza riski | Öneri |
|---|---|---|---|---|---|
| A Sakin Teal | Tümü geçer, en yüksek marj | Başarısız | Yok | Düşük (palet kaynaklı) | Koyu varsayılan için önerilen |
| B Enerji Mercan | Tümü geçer; `bad`/kart ince | Başarısız | Var (vurgu ve hata) | Yüksek (kırmızı vurgu) | Önerilmez |
| C Açık Güven | Tümü geçer; uyarılar ince | Başarısız | Kısmi (sıcak tonlar) | Düşük (palet kaynaklı) | Açık tema seçeneği olarak |

Seçmeniz gereken palet hangisi?

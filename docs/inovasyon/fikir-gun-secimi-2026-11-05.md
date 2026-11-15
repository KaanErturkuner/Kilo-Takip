# Spor kurulumu: gün seçimi ve program türü (2026-11-05)

Kaynak: `docs/inovasyon/tasarim/spor-kurulum-v5.html`, `docs/inovasyon/tasarim/README.md` ("Kurulum v5"), `src/screens/SportSetupScreen.tsx`, `src/programGen.ts`, `knowledge/antrenman.md`.

Bu rapor yalnızca yazılmıştır. Uygulama kodu ve `knowledge/` dosyaları değiştirilmedi.

## Kanıt sınırı

- Kod yalnızca okundu. Çalıştırılmadı, test edilmedi, cihazda ya da tarayıcıda doğrulanmadı. `stylesFor`, `buildProgramFromOptions` gibi fonksiyonların çıktıları kod okunarak çıkarıldı.
- `antrenman.md` onay tablosunda bölünme, düzey ve seans bölümleri "Onay bekliyor" durumunda. Buradaki eşlemeler kesin karar değildir.
- İsteğe bir düzeltme: istekte "§2 (süre)" yazıyordu. `antrenman.md` §2 ekipmanı anlatır; seans süresi §5'te, aktivite/kardiyo §8'de. Rapor doğru bölümlere göre yazıldı. Serbest spor aktivite listesi (yüzme, tenis vb.) bilgi dosyasında tanımlı değildir; §8 yalnızca kardiyo tercihini tanımlar.
- Prototip (`spor-kurulum-v5.html`) örnek veridir. Üretilen kod değildir.
- Hacim ve set sınırı (`antrenman.md` §6) bu raporun kapsamında değildir; kullanıcı kararı olarak bırakıldı, önerilmedi.

## 1. Kullanıcıya gösterilecek seçenek tablosu

| Gün | Bilgi dosyasındaki karşılığı (§3) | Bugünkü kodun önerdiği tür | Durum |
|---|---|---|---|
| 1 | Bilgi dosyasında tanımlı değil | Yok (seçilemiyor) | Antrenör kararı |
| 2 | Tüm vücut, Üst/Alt | Tüm vücut (varsayılan), Üst/Alt | Uyumlu |
| 3 | Tüm vücut, Push/Pull/Leg, Arnold | Tüm vücut | Kısmi: PPL ve Arnold kodda yok |
| 4 | Tüm vücut, Üst/Alt | Tüm vücut (varsayılan), Üst/Alt, Bölge bölge | Çelişki: Bölge bölge 4 günde kodda, §3'te yalnız 5–6 gün |
| 5 | Push/Pull/Leg + Üst/Alt, bro | Uygun tür yok; üç stil de gösterilir | Çelişki: §3 türleri kodda yok |
| 6 | Üst/Alt, PPL, Arnold, bro | Üst/Alt | Kısmi: PPL, Arnold, bro kodda yok |
| 7 | Bilgi dosyasında tanımlı değil | Yok (seçilemiyor) | Antrenör kararı; dinlenme kuralı da tanımsız |

Varsayılan gün bugün 4'tür. Kod 4 gün için "Tüm vücut" seçer; prototip "Üst ve alt vücut" yazar.

## 2. Kullanıcıya sunulacak üç alternatif

Üçü de yalnızca `.ts`/`.tsx` değiştirir. Yeni native paket gerekmez, bu yüzden üçü de OTA ile gider. CLAUDE.md'deki OTA kısıtı ihlal edilmez.

**(a) Yalnızca gün seçimi (1–7); program türü otomatik**
- Artı: en az soru, en kısa kurulum.
- Eksi: 1 ve 7 gün için tür hiç belirlenemez. 5–6 gün eşlemesi antrenör onayı olmadan yazılamaz. Kullanıcı tür tercihini kaybeder.
- Maliyet: küçük-orta, OTA. `DAY_OPTIONS` 1–7 olur, gün→tür tablosu tek yerde tutulur.
- Ölçüt: kurulum tamamlama oranı; bırakma noktası.
- Ön koşul: `antrenman.md` §3'e gün→tür satırları eklenmeli.

**(b) Gün seçilir, tür önerilen listeden seçilir (bugünkü modelin düzeltilmiş hali)**
- Artı: kullanıcı karar verir. Mevcut ekranla en yakın yol. Prototip v5 ile uyumlu.
- Eksi: liste §3'e göre süzülmeden 5, 6 ve 7 günde ya boş ya uygunsuz seçenek gösterir. Mevcut `stylesFor` fallback'i bunu yapıyor. Kullanıcı bilgisiz seçim yapabilir.
- Maliyet: küçük, OTA. Fallback kaldırılır, `bodyPart` gün listesi §3 ile hizalanır, 1 ve 7 için "tanımlı değil" durumu gösterilir.
- Ölçüt: kaydedilen programın gün ve tür dağılımı; tür değiştirme oranı.

**(c) Gün ve tür ayrı, gün aralığına göre öneri**
- Örnek kurgu: 1–2 gün tam vücut; 3–4 gün tam vücut ya da üst/alt; 5–6 gün bölge ya da PPL; 7 gün dinlenme planı. Her aralıkta önerilen tür ilk seçenektir, kullanıcı değiştirebilir.
- Artı: gün ve tür ayrı sorulur, gerekçesi açıktır. Kullanıcı öneriyi görür.
- Eksi: aralık sınırları §3'te yoktur, antrenör onayı gerekir. 7 gün için dinlenme kavramı §9'da bile tanımsızdır.
- Maliyet: orta, OTA. Ayrı aralık tablosu ve UI değişikliği.
- Ölçüt: aralık önerisinin kabul oranı; kullanıcı geri dönüp değiştiriyor mu.

## 3. Kodun bugün ne yaptığı

- `SportSetupScreen.tsx:59`: gün çipleri `[2, 3, 4, 5, 6]`. Varsayılan 4. 1 ve 7 seçilemez.
- `SportSetupScreen.tsx:62`: varsayılan stil `defaultStyle(4)`, yani "Tüm vücut".
- `programGen.ts:300–311`: `PROGRAM_STYLES` gün listeleri: Tüm vücut `[2,3,4]`, Üst/Alt `[2,4,6]`, Bölge bölge `[4]`. Yorum "§3'e uygun" diyor; Bölge bölge için doğru değil.
- `programGen.ts:475–478`: `stylesFor` uygun stil yoksa üç stilin hepsini döndürür. 5 gün ve 1/7 için uygunsuz stiller gösterilir.
- `programGen.ts:381–463`: `STYLE_PLANS` hareket sayısını sabitler: Tüm vücut 9 hareket, Üst 10, Alt 4, Göğüs 6, Sırt 4, Omuz 6, Bacak 4. Seans süresi kurulumdan çıkmıştır.
- `SportSetupScreen.tsx:132`: `bodyPart` → `bro` eşlemesi yapılır. `bro` gün listesi `[5,6]`'dır. Yani kodda iki farklı gün kuralı vardır.
- `programGen.ts:33–46` `SPLITS` tablosu §3 ile birebir uyumludur. Ancak `generateProgram`, `splitsFor`, `defaultSplit` ekrandan çağrılmaz. Ölü tablodur. Ekranın kullandığı tablo (`PROGRAM_STYLES`) farklıdır.
- `buildProgramFromOptions` gün döngüsü: 5 gün Bölge bölge seçilirse Göğüs iki kez gelir (gün 5 = Göğüs, sürüm 2). Üst/Alt 5 gün: Üst, Alt, Üst, Alt, Üst.
- Set ve tekrar şeması (`scheme()`, `programGen.ts:178–187`) `antrenman.md` §4 ile uyumludur.

## 4. Bilgi dosyasıyla çelişkiler

- **C1 Bölge bölge gün sayısı:** kod 4 gün (`PROGRAM_STYLES`, `STYLE_PLANS`); §3 bro için 5–6 gün. Kodun yorumu §3'e uyduğunu söylüyor, uymuyor.
- **C2 5 gün:** §3'te PPL+Üst/Alt ve bro. Kodda bu türler yok; `stylesFor` fallback ile uygunsuz üç stil gösterir.
- **C3 6 gün:** §3'te dört tür. Kodda yalnız Üst/Alt.
- **C4 Varsayılan 4 gün:** kod Tüm vücut; prototip Üst/Alt.
- **C5 Hareket sayısı:** §5'e göre 60 dk = 6 hareket. Kod sabit 9 (Tüm vücut), 10 (Üst), 4 (Alt). Süre kurulumdan kalktığı için §5 hiç uygulanmıyor, ama §5 hâlâ onay bekliyor.
- **C6 Düzey:** §1 düzeyi antrenman yılıyla tanımlar. Kod "Zorluk" (Kolay/Orta/Zor) sorar ve doğrudan `Level`'a yazar. Yeni başlayana ileri hareket verilmemesi kuralı (§1) böylece kullanıcının seçimine bağlanmış olur. Güvenlik açısından ayrıca işaretlenmeli.
- **C7 Prototip düzey:** "Düzensiz / Birkaç aydır / Uzun süredir / Bilmiyorum" soruları yıl eşlemesi taşımaz. README da "düzey eşlemesi antrenör onayı bekliyor" diyor.
- **C8 Prototip hedef:** "Kas ve güç, Kilo verme, Dayanıklılık, Genel sağlık, Sadece hareket". Kodda hedef sorulmaz; `settings.goal` (muscle/gain/lose/maintain) kullanılır. "Dayanıklılık", "Genel sağlık", "Sadece hareket" §4'te tanımlı değil.
- **C9 Kas grubu kapsamı:** hiçbir stilde gövde (core) yoktur; Tüm vücut ve Üst/Alt'ta baldır da yoktur. §9 "ihmal edilen grup" der ama hangi grupların zorunlu olduğunu listelemez. Antrenör teyidi gerekir.

## 5. Antrenör onayı gerekenler

1. Gün → program türü eşlemesi, 1 ve 7 gün dahil.
2. Bölge bölge (bodyPart) gün sayısı: 4 mü, 5–6 mı (C1).
3. 5 gün için hangi tür (Push/Pull/Leg + Üst/Alt mı, bro mu) ve fallback'in kapatılması (C2).
4. 6 gün için PPL, Arnold, bro seçeneklerinin açılıp açılmayacağı (C3).
5. Varsayılan gün (4) ve varsayılan tür (C4).
6. Seans süresi ile hareket sayısı: §5 uygulanacak mı; süre kurulumdan kalkacak mı (C5).
7. Düzey sorusunun yıl tabanlı mı davranış tabanlı mı olacağı; "Zor" = ileri eşlemesi; yeni başlayana ileri hareket kuralı (C6, C7).
8. 7 gün için dinlenme planı ve §9 "yeterli dinlenme" tanımı (ardışık gün).
9. Hedef seçenekleri: "Dayanıklılık", "Genel sağlık", "Sadece hareket" için tanım (C8).
10. Gövde ve baldır kapsamı (C9).

Diyetisyen ya da sağlık alanı onayı bu rapor kapsamında gerekmez. Sağlık ve kalori konuları ayrı raporlarda.

## 6. İnsan kararı gerektirenler

Bu rapordaki üç alternatiften birini seçmek ürün kararıdır. Gün→tür eşlemesi ve 1/7 gün kararları antrenör kararıdır, ajan önermez. Hacim sınırı kullanıcı kararıdır, bu raporda önerilmedi.

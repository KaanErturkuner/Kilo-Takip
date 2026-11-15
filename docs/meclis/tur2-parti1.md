# Tur 2 — Parti 1: Sadelik ve güven (karşı savunma)

Tarih: 2026-11-05. Kapsam: yalnızca kod okuma ve satır doğrulama. Uygulama koduna, `knowledge/` dosyalarına ve diğer belgelere dokunulmadı.

## Kanıt sınırı

- Kendi kontrol ettiklerimiz: `src/onboarding.ts` (64–70, 145, 220–233), `knowledge/beslenme.md` (27, 41–49), `src/exercises.ts` (130–135, 198–200, 213–218, 307, 323, 532–535), `knowledge/antrenman.md` (§7 tablosu), `src/components/Mini.tsx` (246–260, 1158–1170, 1239–1260, `undo`/`geri al` taraması), `supabase/functions/mini/index.ts` (eylem şeması), `src/screens/DietSetupScreen.tsx` (58, 300–318, 405–416, 920), `src/screens/SportSetupScreen.tsx` (316–328), `src/screens/SportScreen.tsx` (211–213, 395–416).
- Yeniden çalıştırmadığımız ölçümler: Parti 2'nin menü ortalaması (§2.3), besin veri tabanı taraması (§2.4), kas hacmi (§2.6) ve kalori gösterimi (§2.7). Bunların metodolojisini okudum, sayılarını doğrulamadım.
- Cihaz, emülatör ve kullanıcı testi yok. Kullanım verisi yok.

---

## 1. Parti 2 iddialarının doğrulanması

| No | İddia | Karar | Kanıt ve not |
|---|---|---|---|
| 2.1 | Kalori hedefi onaylı tabloyla uyuşmuyor | **Doğru, kabul ediyorum** | Kod: `onboarding.ts:64–70` (az hareketli 1.30, orta 1.40, aktif 1.55, çok aktif 1.75), varsayılan `:145` (1.30). Knowledge: `beslenme.md:41–49` (1.375, 1.55, 1.725, 1.9; varsayılan 1.375). Aritmetiği yeniden yaptım: E1 (erkek 80 kg, 180 cm, 30 y) için Mifflin = 1 780; ×1.40 = 2 492 (kod), ×1.55 = 2 759 (knowledge). Bu yüzden Parti 2'nin "−12%" farkı doğru. "Dengeli" hız için 819 kcal/gün × 7 / 7 700 ≈ 0,74 kg/hafta, yani Parti 2'nin tespiti tutarlı. |
| 2.2 | Katch-McArdle kodda var, belgede yok | **Doğru, kabul ediyorum** | `onboarding.ts:220–233`: `Math.min(mifflin, bmrFromBodyFat(...))`. `beslenme.md` içinde "katch" geçmiyor; §1 yalnızca Mifflin'i tanımlıyor (satır 27). Kod yorumu bunu tasarım kararı diye işaretliyor, ama belgeye yazılmamış. |
| 2.3 | Menü ortalaması hedeften sapıyor, yağ aşılıyor | **Metodoloji kabul, sayılar doğrulanmadı** | Yeniden çalıştırmadım. Tutarlılık açısından bu bulgu, §2.1 ile birlikte "hedef ekranı ile menü uyuşmuyor" tespitini destekliyor. |
| 2.4 | Besin veri tabanı §8 kurallarını ihlal ediyor (306 kayıt, 20 başarısız) | **Doğrulanmadı** | Taramayı tekrar etmedim. Alkol ve lif istisnası sorusu insan kararı; bu kısmı olduğu gibi kabul ediyorum. |
| 2.5 | Sakatlık filtresi sızıyor | **Doğru, kabul ediyorum (en önemli bulgu)** | `cautionAllowed` (`exercises.ts:532–535`) `stress` alanı yoksa hareketi her zaman geçirir. Bu alanı olmayan hareketler: Goblet Squat (`:213`), Kettlebell Goblet Squat (`:214`), Step Up (`:216`), Vücut Ağırlığı Squat (`:218`) — diz. Tek Bacak RDL (`:323`) — bel. Dar Tutuş Bench Press (`:198`), Alt Eğimli Bench Press (`:132`), Dumbbell Göğüs Press (`:133`), Eğimli Dumbbell Press (`:134`), Machine Chest Press (`:135`), Sehpada Dips (`:200`) — omuz. Tepeden Cable Triceps (`:307`) — dirsek. Ana kayıtlar (`benchpress` `:130`, `dips` `:199`, `dbrdl` `:223`, `overheadext` `:196`) etiketli; varyantlar etiketsiz. `knowledge/antrenman.md` §7 satır 132 bunu "kabul edilemez" diye yazıyor. |
| 2.6 | Kas hacminde sıfır set ve bölünme eksikliği | **Kısmen kabul; doğrulanmadı** | Bu tur `STYLE_PLANS` ve `generateOptions` okunmadı. Bulgu, §2.5 ile aynı tür bir kod kusuru olduğu için ciddiye alınmalı; sayıları teyit etmeden kabul etmiyorum. |
| 2.7 | Antrenman kalorisi (192 kcal) kodun kendi yorumuyla çelişiyor | **Kısmen kabul** | Yorum ve formül kapsamını okudum; sayıyı yeniden hesaplamadım. Gösterim yanıltıcı olabilir: "yakılan kalori" diye okunabilecek bir rakam, oturum süresini yansıtmıyor. |
| 2.8 | Knowledge belgeleri güncel değil | **Kabul** | Satır sayısı ve kod-belge sapması ilkesel olarak doğru; belge ile kod arasında eşitleme yok. |
| 3.3 | Mini besin değerlerini onaysız yazıyor | **Doğru, kabul ediyorum** | `Mini.tsx:1239–1247` (`food.add`) ve `:1250–1260` (`meal.set`) doğrudan `store.setMealItems` çağırıyor. Değerleri doğrulayan `toFood` (`:1158–1170`) yalnızca ad, sayısallık, negatif değil ve 3000 üst sınırı kontrol ediyor; veri tabanına bakmıyor. Mini sunucu şeması (`supabase/functions/mini/index.ts` `food_add`/`food_remove`, satır 133–253) veri tabanı çağrısı içermiyor. Onay adımı yok. Mini yazımları için geri alma yolu bulunmadı (`undo`/`geri al` taraması boş). `intentAllows` (`:246–260`) yalnızca eylemin kullanıcı mesajıyla kelime uyumunu denetliyor; besin değerinin doğruluğunu denetlemiyor. |

**Parti 2'ye yönelik itirazım:** §2.4 ve §2.6'nın sayıları doğrulanmadan R1–R4 önceliklerinde ağırlık taşıyor. Önceliklendirmeye katılıyorum ama bu sayıların yeniden çalıştırılması gerekir.

---

## 2. Parti 3 önerilerinin sadelik açısından değerlendirmesi

| Öneri | Karar | Gerekçe |
|---|---|---|
| Spor SERİ kutucuğunu birikime çevir (bu ay N antrenman, bu hafta X/Y) | **Kabul** | Yeni başlayan için tek sayı ve anlaşılır dil. "Seri" kavramı kırıldığında kafa karıştırır. Birikim metni daha az karar yükü getirir. |
| Seri kutucuğundaki "Yaptım" (toplu işaret) kaldırılsın | **Kabul, öncelikli** | `SportScreen.tsx:211–213` `markTodayDone` bugünün bütün açık planlarını onaysız işaretliyor; düğme `:411–415` seri kutucuğunda. Kayıt doğruluğunu bozuyor. Yeni başlayan bunu "hepsi bitti" sanabilir. |
| Toplu giriş ekranı (tasarım belgesi `spor-C-v2.html`) | **Yorar, değiştirilmiş hâliyle kabul** | Yeni ekran ve yeni karar noktası eklenir. Sadelik için: toplu işaret yerine, bugün listesindeki her satırda zaten var olan tek tek "Yaptım" kullanılsın. Ayrı bir toplu ekran ihtiyacı yok. |
| Öğün takip bildirimini yalnızca öğün işaretsizse gönder | **Kabul** | Az bildirim, az karar. Kullanıcı işaretlediyse bildirimin gelmesi zaten yanıtlanmış soruyu yeniden sorar. |
| "{h} saattir su girmedin" yerine davet dili | **Kabul** | Suçlayıcı dil yeni başlayanı uygulamadan uzaklaştırır. Düşük maliyetli. |
| Kalori aşımında kırmızı ve "aştın" dilini kaldır (widget dahil) | **Kabul** | Ceza hissi sadeliğe aykırı, yeme bozukluğu riski açısından da işaretli. Widget'taki değişiklik native build gerektirdiği için sonraki sürüme bırakılır (`CLAUDE.md` OTA kısıtı). |
| Hareketi azalt desteği ve sonsuz döngülerin durdurulması | **Kabul** | Sadelik ile çakışmaz; dikkat dağıtan hareketi azaltır. `AccessibilityInfo.isReduceMotionEnabled` kontrolü eklenecek. |
| Rozet sayısı (55) ve yük hissi | **Kısmen kabul** | Parti 3 kendisi "yük" dedi. Yeni başlayan için rozetleri ana akıştan çıkarmak ve tek satır "sonraki hedef" göstermek yeterli. 55 rozetin hepsini öne çıkarmaya gerek yok. |
| Mini sallama jesti (baş dönmesi, pizza dilimleri) | **Reddedildi / kapatma ile kabul** | Yanlışlıkla tetiklenir ve kapatma yolu yok (Tur 1'de de yazdım). Yeni başlayan için dikkat dağıtıcı. Kaldırmayı ya da ayarlarda kapatılabilir yapmayı öneriyorum. |
| Sert ekran geçişleri yerine animasyon eklemek | **Reddedildi** | Parti 3'ün "en kötü" dediği şey, sadelik açısından kazanç. Animasyon eklemek yerine geçişleri sessiz ve tutarlı tutmak daha iyi. |
| Widget (dokunma, kırmızı kalori) | **Ertelendi** | Yalnızca iOS, native build gerekiyor, dokunma yok. Yeni başlayan için değeri düşük. |
| Geri tuşu (`BackHandler`) davranışı | **Kabul** | Güven için önemli: yanlış çıkış ya da yanlış ekrana dönüş kaydı kaybettirmiş gibi hissettirir. Cihazda test edilmeli. |
| Kilo grafiği çerçevesi, Diyet "aştın" metni | **Kabul** | Bu kısım Tur 1'de de "kalan kalori merkezde" olarak işaretli; aynı öneriye katılıyorum. |

---

## 3. Tur 1 zayıf yanlarımın düzeltilmesi

1. **"Rakamı ilk ekrandan kaldır" önerisi zayıftı.** Parti 2 haklı: gizlemek yerine açıklamak gerekir. Düzeltme: hedef sayısı görünür kalsın; yanında tek satır "bu sayı nasıl hesaplandı" bağlantısı olsun. Rakamı saklamak, kullanıcıyı bilgisiz bırakıp güveni zedeler.
2. **Mini'nin "eylem güvenliği iyi" dediğim yer fazla iddialıydı.** `Mini.tsx:1124–1138` doğrulama yalnızca biçim ve sınır kontrolü yapar. Besin değerinin doğruluğunu denetlemez (bkz. 3.3). "Güvenin teknik temeli" demek yanlıştı; düzeltiyorum.
3. **Sakatlık kartını "Ayrıntılar" içinde kapalı tutma bilgisini eleştirmeden geçirdim.** Sakatlık bilgisi güvenlik verisidir. Kart kapalıysa kullanıcı uyarıyı görmez. Sadelik gerekçesiyle bu bilgiyi saklamak yanlış çerçeve. Düzeltme: sakatlık alanı kurulumda açık görünsün, tek alan, tek cümle.
4. **"Yaptım ✓" toplu işareti Tur 1'de öncelik listesine girmedi.** Yalnızca "geri alma akışını okumadım" diye not düşmüştüm. Bu turda `SportScreen.tsx:211–213` ve `:411–415` ile doğruladım: onay yok, seri kutucuğundan tek dokunuş. Öncelik listesine eklenmesi gerekir.
5. **Diyet üzerine yazma onayı için Tur 1 doğruydu.** `DietSetupScreen.tsx:920` (`persist(preview)`) ve `:416` (`persist(menu)`) onay olmadan `weekMenu` üzerine yazıyor. Spor tarafında onay var (`SportSetupScreen.tsx:318–323` `pending`). Tur 1'in ayrımı doğru; bunu netleştiriyorum.
6. **"Ana ekranda Atladım yok" iddiası tam okunmamış ekrana dayanıyordu.** `HomeScreen.tsx` tamamı bu turda okunmadı. İddia, Tur 1 kanıtıyla kalır ama doğrulanmamış sayılmalı.
7. **Kalori alt sınırında "1000 engel yok, iyi koruma" yazmıştım.** Kod doğru: `DietSetupScreen.tsx:58` (`KCAL_WARN_BELOW = 1000`) yalnızca uyarı. Knowledge `beslenme.md` §3 taban 1200 diyor. Ben "eşik diyetisyen kararı" demiştim; buna ek olarak, uyarının yalnızca 1000'de başlaması yeni başlayan için yanıltıcı bir güven veriyor. Bu bir insan uzman kararı olarak kalmalı.
8. **Puanlarda "Görev tamamlama ve doğruluk 4" fazla yüksekti.** Yukarıdaki kanıtlar (Mini yazımı, toplu işaret, sakatlık sızıntısı, kalori sapması) bu puanı 2'ye çeker. Aşağıda düzeltilmiş puan var.

---

## 4. Ortak öneri listesi (üç taraf için en fazla 5 madde)

1. **Sakatlık filtresini tamamla ve test yaz.** `exercises.ts` içindeki eksik `stress` etiketleri (diz, bel, omuz, dirsek varyantları) eklensin; sakatlık bilgisi kurulumda kapalı kartta gizlenmesin. (Güvenlik öncelikli; sadelik ve doğruluk ile çakışmaz.)
2. **Mini'nin besin yazımı onaylansın ve geri alınabilsin.** `food.add` ve `meal.set` yazmadan önce kısa önizleme; yazıldıktan sonra "geri al". Besin değerinin kaynağı (veri tabanı mı, tahmin mi) gösterilsin.
3. **Toplu "Yaptım" kaldırılsın.** Her antrenman satırı tek tek işaretlensin; seri ya da birikim sayısı yalnızca gerçek işaretlerden hesaplansın.
4. **Aktivite katsayıları ve kalori alt sınırı insan uzman kararına bağlansın.** Kod ile `knowledge/beslenme.md` arasındaki fark (1.30/1.40/1.55 ve 1000/1200) diyetisyen tarafından ya tabloya işlenip imzalanır ya da koddan geri alınır. Karar verilene kadar kod kendi kararını gösterir; ekranda "bu sayı nasıl hesaplandı" açıklaması bulunur.
5. **Bildirim ve ceza dili nötrleşsin.** Öğün bildirimi yalnızca öğün işaretsizse gitsin; "saattir girmedin" gibi suçlayıcı ifadeler davete çevrilsin; kalori aşımı kırmızı ve "aştın" dili kaldırılsın. Widget'ın kırmızısı sonraki native sürümde.

---

## 5. Puanlar (7 başlık, 1–5, kendi tarafım)

Tur 1 toplamı 24/35. Tur 2 toplamı 18/35.

| # | Başlık | Tur 1 | Tur 2 | Gerekçe |
|---|---|---|---|---|
| 1 | Ne kadar kullanışlı? | 4 | 3 | Hedef sayısının doğruluğu doğrulanmadı (2.1); Diyet için hedef yanlış çıkarsa kullanışlılık düşer. Günlük kayıt akışı hâlâ değerli. |
| 2 | Ne kadar kullanıcı dostu? | 4 | 3 | Sakatlık alanının kapalı kart içinde olması (Tur 1 hatası) ve Mini'nin onaysız yazımı kullanıcıyı yanlış sonuca götürüyor. |
| 3 | Sağlıklı bağlılık | 3 | 3 | Değişmedi. Birikim dili ve toplu işaretin kaldırılması güveni artırır; ama bağlılığı derinleştirmez. |
| 4 | Görev tamamlama ve doğruluk | 4 | 2 | Üzerine yazma (Diyet), Mini yazımı, toplu işaret ve sakatlık sızıntısı kanıtlandı. Tur 1'deki "onay korunursa 4" koşulu sağlanmıyor. |
| 5 | Mini: kullanım ve verim | 3 | 2 | Mini besin değerlerini doğrulamadan yazıyor; kota yok; kullanım ölçülemiyor. Komut kanalının işlevi değişmedi ama güvenilirlik düştü. |
| 6 | Geçiş ve merak | 2 | 2 | Değişmedi. Bilinçli bir bedel; merak sadelikle çatışır. |
| 7 | Diğer (güven, erişilebilirlik, bakım) | 4 | 3 | Hareket azaltma ve geri tuşu eksik (Parti 3 kanıtı, doğrulandı); Tur 1 bunları yeterince sayılmamıştı. |

---

## Sonuç

Sadelik kararının savunulabilir kısmı: tek giriş noktası, tek karar, açık varsayılan, bildirimin azaltılması, toplu işaretin kaldırılması. Ancak Parti 2'nin kanıtlı bulguları (sakatlık sızıntısı, aktivite katsayısı sapması, Mini'nin onaysız yazımı) bu sadeliğin güvenli olması için önce kapatılmalı. Sadelik bu hatalardan önce gelmez; hatalar kapandıktan sonra sadelik anlamlı olur.

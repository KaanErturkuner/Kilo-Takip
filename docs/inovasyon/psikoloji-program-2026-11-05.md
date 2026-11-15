# Psikoloji raporu: spor ve diyet programı kurulumu

Tarih: 2026-11-05
Kapsam: spor programı kurulumu (`src/screens/SportSetupScreen.tsx`), diyet programı kurulumu (`src/screens/DietSetupScreen.tsx`), onboarding akışı (`src/screens/OnboardingScreen.tsx`), tasarım dosyaları `docs/inovasyon/tasarim/spor-C-v2.html` ve `diyet-yeni-C-v2.html`, hareket spesifikasyonları `animasyon/spor-hareket-v2.md` ve `diyet-hareket-v2.md`.
Yazılan tek dosya: bu rapor. Kod, `knowledge/`, `package.json`, `app.json` ve `.claude/` değiştirilmedi.

**Kanıt sınırı (her raporda olduğu gibi):** Bu bir uzman görüşü, kod ve tasarım okumasıdır; Kilo Takip'in kendi kullanım verisi yoktur. Literatür atıfları genel bilgiye dayanır ve bu oturumda kaynak doğrulaması yapılmadı. Kesin etki için A/B testi gerekir. Sağlık ve yeme bozukluğu konusunda bu rapor tıbbi değerlendirme değildir.

## 1. Özet

Kurulum, yeni kullanıcıya en az üç sayı ve birkaç dokunuşla başlayabilecek kadar kısa olabilir; ama bugün onboarding yedi ekran, spor ve diyet kurulumu da her biri birden fazla soruyu aynı ekranda gösteriyor. En büyük psikolojik riskler: (1) kaydetme işlemi mevcut programı ya da haftalık menüyü onay olmadan üzerine yazıyor, (2) diyet ekranının ilk görünümünde kalori ve makro rakamları baskın, (3) 1 öğünlük (OMAD) ve aralıklı beslenme ipuçları kurulumda açık. Öncelik: kurulumu "hızlı başla" yoluyla kısaltmak, üzerine yazmaya onay eklemek ve diyet ekranında kalori ve makro rakamlarını varsayılanda gizlemek.

## 2. Mevcut akış (koddan)

### 2.1 Onboarding: 7 adım

| Adım | Görünen karar | Varsayılan | Not |
|---|---|---|---|
| locale | ülke ve dil (2) | cihaz ülkesi | ilk adım, geri yok |
| profile | ad, cinsiyet (2), yaş, boy, kilo, sakatlık kartı | cinsiyet: erkek | zorunlu girdi: yaş, boy, kilo. Sakatlık metni varsa Devam bir kez "incelemeye" gider, adım ilerlemez |
| activity | 5 seçenek | orta (1,4) | |
| goal | 4 seçenek | **kilo ver** | varsayılan hedef, yeni kullanıcıyı zayıflama çerçevesine koyar |
| goalDetail | hedef kilo, vücut yağı (şimdiki ve hedef, yalnız kas/kilo ver/kilo al), hız (3), spor günü (6 çip) | hedef kilo %12 düşük otomatik; hız orta; spor günü 3 | **en yoğun ekran**: yaklaşık 12 etkileşimli öğe |
| result | kalori (önerili, düzenlenebilir), 3 makro alanı | önerili değerler | 1000–6000 dışı hata; 1200 altı uyarı yok |
| theme | gece ya da gündüz (2) | gece | |

Toplam: 7 ekran. Zorunlu girdi 3 sayı; zorunlu seçim yok, çünkü her seçimin varsayılanı var. Atlama yolu yok. Geri düğmesi var ve girilen değerler korunuyor.

### 2.2 Spor kurulumu

Üç sekme: "Öner", "Kendim kur", "Yapıştır".

- **Öner:** gün (2–6, 5 çip, varsayılan 4), zorluk (3, varsayılan başlangıç), yer (3 ikon, yalnız görsel, varsayılan salon), stil (gün sayısına göre 1–3 seçenek), sakatlık kartı, "Oluştur". Sonuç bir ızgara: sütunlar bağımsız gün seçimleri, satırlar sürümler. Kullanıcı her sütunda ayrı seçim yapıyor, sonra "Seçilenleri kaydet (N)".
- **Kendim kur:** tek düğme, boş düzenleyici.
- **Yapıştır:** örnek metin, `|` ayraçlı biçim. Yeni başlayan için anlaşılmaz.

Kod gözlemi: gün sayısı `useState(4)` ile sabit (satır 59). Onboarding'de kullanıcının verdiği `weeklySportGoal` (0–6) okunmuyor. Aynı soru iki kez sorulmuş oluyor ve onboarding'deki "0 gün" seçeneği burada yok.

### 2.3 Diyet kurulumu

İlk ekranda, mod sekmelerinden önce, şunlar görünüyor:
- hedef kartı: büyük kalori rakamı, "Düzenle" bağlantısı, 3 makro gram alanı, makro kalori toplamı, tutarsızlık uyarısı (varsa);
- su kartı: hazır seçenekler ve "özel";
- mod sekmeleri: "Öner", "Kendim kur", "Yapıştır".

"Öner" modunda: öğün (3–6, varsayılan 4), beslenme tarzı (4), kısıtlar (7 çip, çoklu), sevmediğin besinler (modal, arama), iki anahtar ("hızlı", "tatlı atıştırmalık"), "Oluştur".

"Kendim kur" modunda öğün 1–6 olabilir. 1–2 öğün seçildiğinde ekranda "OMAD: günün tamamı tek öğünde ... porsiyonlar büyük olur" ve "16:8 gibi aralıklı beslenme" ipuçları çıkıyor.

Kod gözlemi: öğün sayısı da `useState(4)` ile sabit (satır 160). Onboarding bunu sormuyor.

Kod gözlemi (geri alma): herhangi bir seçenek değiştirilince `resetPreview()` çalışıyor. Önizleme ve slot seçimleri sessizce siliniyor, uyarı yok.

### 2.4 Tasarım dosyaları

- `spor-C-v2.html` **kurulum ekranı değil.** Antrenman sırasında odak kartı, dinlenme sayacı ve antrenman sonrası toplu giriş ekranı. Kullanıcının "çok karışık" yorumu muhtemelen bu ekranlara ait; yorumun hangi ekrana ait olduğu doğrulanmalı.
- `diyet-yeni-C-v2.html` **kurulum ekranı değil.** Günlük menü ekranı: haftanın günleri, kalan kalori, hedef bandı, tabak, öğün durumu, fotoğrafla ekleme.
- **Kurulum akışının tasarımı yok.** Yani "beğenilen" diyet tasarımı ile kurulum arasında bağlantı kurulmamış.

### 2.5 Kaydırma ve animasyon

- Kurulum ekranlarında kaydırma ile adım geçişi yok. İleri ve geri düğmeleri kullanılıyor.
- Onboarding'de yalnız üstteki ilerleme çubuğu (1/7) var. Adım geçiş animasyonu yok.
- `spor-hareket-v2.md` ve `diyet-hareket-v2.md` yalnızca günlük ekranları kapsıyor. Kurulum için hareket tanımı yok.
- Dinlenme sayacı spesifikasyonu "geç kaldın", kırmızı ve sayaç baskısı olmadığını söylüyor. Bu doğru yön.
- Hareketi azalt desteği kodda yok (spec de belirtiyor).

## 3. Bilgi yükü

Tanım: ekranda aynı anda dokunulabilir ve karar gerektiren öğe sayısı.

| Ekran | Tahmini öğe | Öneri |
|---|---|---|
| Onboarding goalDetail | ~12 | İki bölüm: önce hedef ve hız (3 öğe). Vücut yağı ve spor günü "Ayrıntılar" altında, varsayılan kapalı |
| Onboarding profile | 6–7 | "Sakatlığım yok" tek dokunuş görünür olsun; metin alanı isteğe bağlı açılsın |
| Diyet ilk görünüm | ~25–30 | Görünür kalsın: hedef kalori, "Menü oluştur". Makro, su, kısıt, sevmediğin besin, ek tercihler "Ayarlar" altında |
| Spor "Öner" | 4 soru + kart + 3 sekme | Tek düğme "Hızlı öner" (profilden varsayılan), ardından "Ayarla" |

Pratik üst sınır: ilk görünümde 4–5 karar. Kanıt düzeyi: zayıf-orta. "7±2" kuralı genelde anılır ama bu bağlamda doğrulanmadı; seçenek bunaltması etkisi üzerine meta-analizler etkiyi küçük ya da sıfıra yakın buluyor. Bu nedenle sınır bir hedef değil, bir test eşiği olarak yazılmalı.

"Bilmiyorum / önerilen" yolu: kurulumda bugün yalnız onboarding'de varsayılanlar var, spor ve diyette yok. Önerilen: her kurulum ekranında birincil düğme "Önerilenle devam et", ikincil "Ayarla". Önerilen değerler profilden gelsin (spor günü ← `weeklySportGoal`, öğün ← varsayılan).

## 4. Yeni başlayan için güven ("yanlış seçersem ne olur")

1. **Üzerine yazma (en yüksek risk).** `persist()` haftalık menüyü ya da programı doğrudan değiştiriyor. Uyarı yalnızca "kaydedildi" diyor. Önerilen: mevcut veri varsa onay ve önceki sürümü bir kez geri alma. Kanıt düzeyi: güçlü-orta (kullanıcı kontrolü ve geri alma; HCI'da yaygın kabul gören ilke).
2. **Sakatlık düğmesi.** Devam'a ilk basış hiçbir şey göstermiyor gibi, yalnızca arka planda inceleme çalışıyor. Önerilen: "İnceleniyor" durumu görünsün, sonuç kısa bir cümleyle yazsın, ardından kullanıcı ilerlesin. Kanıt düzeyi: güçlü-orta (sistem durumu görünürlüğü).
3. **Geri alınabilirlik metni.** Adımlarda "Bunları sonra Ayarlardan değiştirebilirsin" cümlesi yok. Ayarlar ekranında bu alanların düzenlenebildiği doğrulanmalı; sonra metin eklensin.
4. **Varsayılan hedef "kilo ver".** Yeni kullanıcıyı zayıflama çerçevesine koyuyor. Varsayılan etkisi (Johnson ve Goldstein 2003 gibi çalışmalar) literatürde var, ama tekrarlanabilirliği tartışmalı. Kanıt düzeyi: orta-zayıf. Karar insanındır: boş ya da "Şimdilik kararsızım" seçeneği eklenebilir.
5. **Kaybolan seçimler.** Bir ayar değişince önizleme ve seçimler silinir. Önerilen: değişiklik öncesi "Önizlemen sıfırlanacak" uyarısı ya da önizlemenin korunması.

## 5. Uzman kullanıcı

- Onboarding'de atlama yok. Önerilen: profil (yaş, boy, kilo, cinsiyet) sonrası "Hızlı başla: varsayılanlarla kur, sonra düzenle" ve sonuç ekranında "Ayrıntılı ayar" bağlantısı. Kanıt düzeyi: orta (progressive disclosure, kullanılabilirlik kılavuzları; deneysel kanıt sınırlı).
- Spor: "Kendim kur" ve "Yapıştır" sekmeleri aynı görsel ağırlıkta. Önerilen: "Yapıştır" "Uzman" altına taşınsın; sekme sayısı 2.
- Gün ve öğün sayısı onboarding ya da profilden okunsun; uzman kullanıcı bunu tekrar sormak zorunda kalmasın.
- Uzman, ayrıntıya girdiğinde "ne yaptığını bil" hissi: sayıların ne anlama geldiğini kısa metinle göster (ör. "kas için hız: haftada 0,25 kg").

## 6. Kaydırma (swipe) ve animasyonun etkisi

- **Swipe ile adım geçişi önerilmiyor.** Android geri hareketiyle çakışır, keşfedilemez, dikey kaydırma ile karışır ve ekran okuyucuda sorun çıkarır. Kanıt düzeyi: orta (uzman görüşü, platform kuralları).
- **Adım geçişi:** önerilen 200–250 ms opaklık geçişi. Hareketi azalt açıkken anlık. Dikkat ve keyif üzerine etkisi için kanıt zayıf; etki A/B ile ölçülmeli.
- **Kırmızı, sallanma, konfeti, ödül animasyonu:** reddedildi (bkz. §10).
- Hareket yalnızca anlamı taşımalı; bilginin tek kaynağı olmamalı.

## 7. Karanlık örüntü kontrolü

| Öğe | Durum | Karar |
|---|---|---|
| Sahte aciliyet ("bugün kaydet") | Bulunmadı | Yasak, korunmalı |
| Suçluluk dili ("atladım") | "Atladım" öğün durumu etiketi | Metin testi önerilir; "yemedim" ya da "yapmadım" gibi nötr alternatifler denenebilir |
| Kalan kalori geri sayımı (`diyet-yeni-C-v2`) | büyük sayı "kcal kaldı" | Çerçeve etkisi (kalan vs alınan) nedeniyle işaretlendi. Varsayılan "alınan + hedef bandı", "kalan" isteğe bağlı olsun. Kanıt: zayıf, hipotez |
| Streak ve rozet baskısı | Kurulumda yok | Eklenmemeli |
| Kırmızı aşım | spec'te yok | Kalsın: aşım nötr metinle |
| Varsayılan "kilo ver" ve %12 hedef | yönlendirici | İnsan kararı, §4 |

## 8. Sağlık ve yeme bozukluğu sınırı

Bu bölüm bir işaretlemedir; tıbbi değerlendirme değildir. Bu konuda klinik danışman görüşü şarttır.

1. **OMAD ve 16:8 ipuçları (yüksek risk).** Kurulumda 1–2 öğün seçeneği açık. "Porsiyonlar büyük olur" ibaresi ve "tıbbi tavsiye değil" dipnotu, seçim anında çıkıyor. Yeme bozukluğu riski taşıyan kullanıcı için bu yol ilk tercih olmamalı. Öneri: varsayılan akıştan kaldır; uzman kullanıcı "gelişmiş" altında açsın; ipucu yerine bağlam metni. Kanıt: tek öğünlük yeme ile yeme bozukluğu arasında gözlemsel ilişki bildirilmiş, nedensellik kanıtlanmamış. Kanıt düzeyi: zayıf-orta.
2. **Kalori alt sınırı çelişkisi.** Onboarding ve diyet kodu 1000–6000 kabul ediyor (`app.onb.errKcal`, `finish()`). `knowledge/beslenme.md` satır 73: taban = max(BMR, 1200 kcal, TDEE × 0,75). Kod ile alan bilgisi arasında fark var. Karar diyetisyenindir; bu rapor sayı önermiyor. Öneri: alan bilgisi onaylanana kadar 1200 altı değerde metin uyarısı (engel değil) hazırlansın; engel mi uyarı mı, insan karar verir.
3. **Kalori ve makro rakamları ilk ekranda.** Diyet kurulumunun üstünde büyük kalori ve üç gram alanı var. Öneri: makro alanları varsayılan kapalı, "Düzenle" arkasında.
4. **"Hızlı" hız seçeneği.** Onboarding'de en hızlı kilo kaybı seçeneği haftada -0,75 kg. Bu rapor hız değerinin güvenliğini doğrulamaz; diyetisyen onayı gerekir. Seçenekler için sağlık iddiası yazılmamalı.
5. **Yeme bozukluğu öyküsü sorusu yok.** Kurulumda "Bu ekranlar sana iyi gelmiyor mu?" gibi bir çıkış yolu yok. Eklenirse "kalori gizle" anahtarı en düşük riskli seçenek. Karar insanındır; kanıt zayıf.
6. Dil: "ceza", "kötü gün", "hedefi kaçırdın" yok. Korunmalı.
7. Kalori takibinin yeme bozukluğu ile ilişkisi literatürde bildirilmiş, ama bu rapor kaynak doğrulamadı. Yayın öncesi doğrulanmalı.

## 9. Öneriler

Her öneri için kanıt düzeyi, risk ve ölçüm yöntemi.

**Tutmayı artıran (test edilmeli)**

| Öneri | Kanıt | Risk | Ölçüm |
|---|---|---|---|
| "Önerilenle devam et" ve profilden varsayılan (spor günü, öğün) | orta (varsayılan etkisi, kademeli açıklama) | düşük; varsayılanın yanlış olması | kurulum tamamlama oranı, varsayılanı değiştirme oranı (tanı; "yüksek = iyi" değil) |
| Üzerine yazmada onay ve geri alma | güçlü-orta (kullanıcı kontrolü) | düşük | onay sonrası iptal oranı; 24 saat içinde geri alma sayısı |
| Sakatlık "Yok" tek dokunuş, "İnceleniyor" durumu | güçlü-orta (sistem durumu) | düşük | Devam'a çift basma oranı |
| Tekrar sorulan gün ve öğün sayısının onboarding'den okunması | orta (tekrar sorunun yorgunluğu, uzman kuralı) | düşük | spor ve diyet kurulum süresi |

**Nötr**

- Mod sekmesi sayısını 2'ye indirmek ("Yapıştır" uzman altına).
- Adım geçişinde 200–250 ms opaklık; hareketi azalt desteği.
- Metin: "Bunları sonra Ayarlardan değiştirebilirsin" (Ayarlar'da doğrulandıktan sonra).

**Riskli (uygulamadan önce insan kararı)**

- Kalan kalori geri sayımı varsayılanı. Alınan ve hedef bandı varsayılan olmalı.
- "Atladım" etiketi. Metin testi.
- Varsayılan "kilo ver". Karar insanındır.
- 1–2 öğünlük yolun akışta açık kalması. Önerilen: kaldır ya da uzman altına taşı.

## 10. Reddedilenler ve nedenleri

- **Swipe ile adım geçişi:** geri hareketi çakışması, keşfedilemezlik, erişilebilirlik.
- **Kırmızı aşım ya da uyarı rengi:** ceza hissi; renk anlamı üzerine kanıt karışık. Metinle nötr anlatım.
- **Streak rozeti ve kayıp korkusu:** tutma etkisi çoğunlukla şirket içi veri; bağımlılık ve baskı riski.
- **Konfeti ve ödül animasyonu:** keyif etkisi için kanıt yok.
- **OMAD ya da aralıklı beslenmeyi varsayılan yapmak:** yeme bozukluğu riski, diyetisyen onayı yok.
- **Sahte aciliyet:** karanlık örüntü.
- **Kalori alt sınırını 1000'de bırakmak ya da düşürmek:** alan bilgisi 1200 diyor; karar uzmanda.
- **Yeni native paket (haptic, reanimated, Live Activity):** OTA kısıtı; sonraki sürüm.

## 11. Ölçüm planı

| Metrik | Yöntem | Süre | Not |
|---|---|---|---|
| Adım tamamlama oranı (7 onboarding adımı, spor ve diyet kurulumu) | her adımda giriş ve çıkış olayı | 2–4 hafta | en yüksek bilgi değeri |
| Adım başına geri dönüş sayısı | geri düğmesi olayı | 2–4 hafta | yüksekse karışıklık |
| Sakatlık Devam'a çift basma | aynı ekranda iki Devam olayı | 2 hafta | sistem durumu sorununun vekili |
| Üzerine yazma onayı sonrası iptal ve geri alma | onay olayları | 4 hafta | §4 önerisinin ölçümü |
| İlk kayıt süresi (ilk öğün ya da antrenman) | kurulumdan ilk kayda kadar | 7 ve 30 gün | tutma göstergesi |
| 7 ve 30 gün tutma | kohort | 30 gün | ana tutma metriği |
| Kalori gizleme anahtarı açma oranı | anahtar olayı | 4 hafta | ED güvenlik göstergesi, tanı değil |
| 1200 kcal altı kalori girişi | kayıt değeri | sürekli | guardrail, yalnız anonim toplu |
| OMAD (1 öğün) seçimi | seçim olayı | sürekli | guardrail |
| Diyet ekranını kısa sürede açıp kapatma | oturum süresi | 4 hafta | yalnız anonim, dikkatli yorum |

**A/B testleri:** (a) kalori ve makro varsayılan görünürlüğü, (b) "Önerilenle devam et" ve tam kurulum. Güç analizi ile örneklem hesaplanmalı; bu raporda n değeri verilmedi. Süre: 2–4 hafta.

**Kullanılabilirlik testi:** 6–8 kişi, üç seviye (yeni, orta, uzman), sesli düşünme yöntemi. Görev: spor programı oluştur, diyet menüsü oluştur, bir ayarı değiştir. Ölçüm: tamamlama, süre, takılma noktası, "yanlış seçersem ne olur" sorusuna verilen cevap.

**Görüşme soruları (örnek):**
1. Bu adımda ne yapacağını bildin mi?
2. Yanlış bir seçim yapsaydın, geri dönebileceğini düşünür müydün?
3. Bu ekranda sana göre en önemli şey neydi?

**Güvenlik izleme:** Yeme bozukluğu göstergeleri dolaylı ve davranışsaldır. Tanı koymaz. Hangi göstergelerin kullanılacağı klinik danışman ve etik onayla belirlenmeli. Veri anonim ve izinli toplanmalı.

## 12. Erişilebilirlik kontrolü

Kontrast oranları kod renkleri (`src/theme.ts`) üzerinden hesaplandı. Metin için WCAG 2.1 AA eşiği 4,5:1.

| Renk çifti | Oran | Sonuç |
|---|---|---|
| Gece: `textFaint` (#7A76A0) / kart (#1E1C3D) | 3,82:1 | **başarısız** |
| Gece: `textFaint` / zemin (#13122A) | 4,29:1 | **başarısız** |
| Gece: `textDim` (#AFAACF) / kart | 7,35:1 | geçer |
| Gece: vurgu (#5BC0BE) / kart | 7,55:1 | geçer |
| Gündüz: `textFaint` (#8192A8) / beyaz | 3,18:1 | **başarısız** |
| Gündüz: `textDim` (#4E5F7A) / beyaz | 6,48:1 | geçer |
| Gündüz: vurgu (#0E7490) / beyaz | 5,36:1 | geçer |
| Gündüz: iyi, uyarı, kötü (koyulaştırılmış) / beyaz | 5,35 / 5,93 / 5,54:1 | geçer |

Sonuç: kurulum ekranlarındaki açıklama metinleri (`optionHint` diyet, `styleHint` spor, `gridCellMeta` spor, `optionHint` onboarding) `textFaint` kullanıyor ve 11,5–12 px boyutunda. Bu metinler "bilmiyorum" yolunun asıl açıklamasını taşıdığı için öncelikli düzeltme. Öneri: `textDim` kullanılsın ya da boyut ve kontrast birlikte artırılsın. Renk değeri değişikliği `theme.ts` kapsamında, insan kararı gerektirir.

Diğer kontroller:
- Yer seçimi (spor) yalnız ikon. Ekran okuyucu etiketi var, görsel etiket yok. Yeni başlayan için anlamı belirsiz. Öneri: ikonun altına kısa yazı.
- Seçim çipi ve seçenek dikey dolgusu 8 px (`pick`); dokunma alanı 44 pt'nin altında kalabilir. Cihazda ölçülmeli.
- Hareketi azalt desteği yok (kod).
- Renk tek başına anlam taşımıyor: diyet "hedef farkı" hem renk hem metinle. Doğru.
- Seçili durum yalnız dolgu rengiyle: renk körlüğünde ayırt edilebilirlik ölçülmeli. Metin ağırlığı da değişiyor, bu yardımcı.

## 13. Reddedilenler özet

Bölüm 10'da. Ek olarak: sakatlık kararını kullanıcıdan saklamak, varsayılanda kalori rakamlarını büyük göstermek, uyarıyı yalnız renkle vermek: reddedildi.

## 14. İnsan kararı gerekenler

1. Kalori alt sınırı: kod 1000, `knowledge/beslenme.md` 1200 taban. Diyetisyen.
2. Varsayılan hedef "kilo ver" ve %12 otomatik hedef kilo.
3. OMAD ve 16:8 ipuçlarının yeri: kaldır, uzman altına al ya da olduğu gibi bırak.
4. "Hızlı" hız seçeneğinin (-0,75 kg/hafta) varlığı ve etiketi. Sağlık ve diyetisyen.
5. Kalori gizleme anahtarının varsayılanı ve konumu. Klinik danışman.
6. Onboarding'de atlama yolu olup olmayacağı (ürün kararı).
7. Üzerine yazmada onay kapsamı ve geri alma süresi.
8. Dinlenme süresi varsayılanı (90 sn): spor alanı uzmanı, `knowledge/antrenman.md` bu değeri içermiyor.
9. Titreşim varsayılanı (psikoloji karar dosyasındaki 6.2 ile aynı açık nokta).
10. Renk değerlerinin kontrast düzeltmesi (`textFaint`).
11. "Yanlış seçersen ne olur" metninin son hali ve dili.

## 15. Notlar

- `docs/inovasyon/psikoloji-karar-2026-11-05.md` ve `psikoloji-spor-diyet-ana-2026-11-05.md` bu oturumda okunmadı. Önceki bulgular ile çakışma ya da çelişki olabilir; birleştirmeden önce bakılmalı.
- `spor-C-v2.html` ve `diyet-yeni-C-v2.html` kurulum ekranı değil; kurulum akışı için tasarım henüz yok. Yeni bir tasarım isteniyorsa önce bu raporun 2–3 numaralı bölümleri (akış, bilgi yükü) onaylanmalı.

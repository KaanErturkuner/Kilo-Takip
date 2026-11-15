# Kilo Takip: Renk Paleti ve Görsel Dilin Tutma ve Kullanılabilirlik Üzerine Etkisi

Tarih: 2026-11-05. Girdi: `src/theme.ts`, `src/components/ui.tsx`, `docs/inovasyon/fikirler-2026-11-04.md`, `docs/inovasyon/rakipler-2026-11-04.md`. Kontrast oranları bu rapor için `theme.ts` içindeki değerlerden WCAG 2.x formülüyle hesaplandı (Node ile, kaynak değiştirilmedi).

**Kanıt sınırı:** Bu bir uzman görüşü ve literatür taramasıdır. Ürünün kendi kullanıcı verisi yoktur. Literatür kaynakları bu oturumda çevrimiçi doğrulanmadı; "hatırlama" olarak işaretlidir ve kullanılmadan önce kontrol edilmelidir. Renk ve tutma arasında kesin bir nedensel ilişki bu raporla kurulmaz. Kesin sonuç için A/B testi gerekir.

## 1. Özet

Palet, WCAG AA kontrastına büyük ölçüde uyuyor, ancak kodun kendi yorumlarındaki "her renk 5:1'in üstünde" iddiası doğru değil: ikincil metin (`textFaint`) iki temada da, açık temada durum renkleri ve vurgu ise sınırda ya da altında kalıyor. Renk-duygu ilişkileri için güvenilir kanıt yok; tutma üzerindeki en somut etkiler kontrast, tutarlılık ve geri bildirim dilinden geliyor. Tasarımın riskli kısmı renk değil, streak ve kırmızı ile ceza hissi yaratan kullanımlar.

## 2. Mevcut palet ölçümü (WCAG 2.x, hesaplanmış)

| Pair | Gece (koyu) | Gündüz (açık) | Eşik | Durum |
|---|---|---|---|---|
| text / card | 13,13 | 17,34 | 4,5 | geçer |
| textDim / card | 7,25 | 5,88 | 4,5 | geçer |
| **textFaint / card** | **3,88** | **2,96** | 4,5 | **başarısız** |
| **textFaint / cardAlt** | **3,40** | **2,63** | 4,5 | **başarısız** |
| accent / card (yazı) | 7,87 | **4,48** | 4,5 | açık temada sınırda başarısız |
| **bad / card (yazı)** | **4,38** | 8,91 | 4,5 | koyuda başarısız |
| good / card | 7,88 | 5,06 | 4,5 | geçer |
| **violet / card (yazı)** | 7,21 | **4,40** | 4,5 | açık temada başarısız |
| warn / card | 6,72 | 7,42 | 4,5 | geçer |
| border / card (UI sınırı) | 1,44 | 1,29 | 3,0 (WCAG 1.4.11) | **başarısız** |

Kodda `textFaint` yazı rengi olarak kullanılıyor: `ui.tsx` içinde `tileHint`, `collapseHint`, `emptyText`, ayrıca `placeholderTextColor`. Bunlar 12–13 px yazılar; WCAG için büyük metin sayılmıyor. Yani tam da en çok okunan ikincil bilgiler (kutu açıklamaları, boş durum mesajları, alan ipuçları) düşük kontrastlı.

`theme.ts` satır 100–102 ve 165–166 yorumları "hepsi kart üstünde 5:1'in üstünde" diyor. Bu ölçümle çelişiyor; yorum düzeltilmeli.

Alan sınırları (`Field`, `input`) 1,29–1,44:1 kontrastlı bir kenarlıkla çiziliyor. WCAG 1.4.11, bir form alanını tanımlamak için gereken görsel sınırın 3:1 olmasını ister. Metin alanı içerde yazıyla belli olduğu için bu sorun şiddetli değil, ama alanın nerede başladığı görme azlığı olan kullanıcılar için belirsiz.

Ölçülmeyenler: primer düğme (`accentDeep` zemin + `onAccent` yazı) ve `accentSoft` zeminindeki yazılar. `readableOn` fonksiyonu en yüksek kontrastlı iki siyah/beyaz tonunu seçtiği için bu çiftlerin büyük olasılıkla geçmesi beklenir; yine de bir ölçüm gerekir.

## 3. Kanıt tablosu

Kanıt düzeyi: **güçlü** (birden çok bağımsız çalışma ya da normatif standart), **orta**, **zayıf**, **kanıt yok**. "Hatırlama" kaynaklar çevrimiçi doğrulanmadı.

| # | İddia | Kanıt düzeyi | Kaynak |
|---|---|---|---|
| E1 | Kontrast eşikleri (metin 4,5:1, büyük metin 3:1, UI bileşeni 3:1) | güçlü (normatif) | WCAG 2.1, 1.4.3, 1.4.11 |
| E2 | Renk tek başına bilgi taşımamalı (durum, hata) | güçlü (normatif) | WCAG 2.1, 1.4.1 |
| E3 | Düşük kontrastlı metin okumayı yavaşlatır ve hata oranını artırır; yüksek kontrast okunabilirliği iyileştirir | güçlü-orta | Legge ve ark. harf kontrast çalışmaları (1985 ve sonrası), hatırlama |
| E4 | Kırmızı-yeşil renk körlüğü erkeklerde yaklaşık %8 (kuzey Avrupa kökenli örneklemde); tüm renk körlükleri daha az yaygın | güçlü (prevalans) | Birch, J. (2012), Ophthalmic Physiol Opt, hatırlama |
| E5 | Koyu temada okuma, yaşa ve ortama göre değişir; pozitif/negatif polarite farkı tartışmalı; tek bir "koyu daha iyi" sonucu yok | zayıf-orta | Buchner ve Baumgartner (2007) ve sonrası, hatırlama |
| E6 | Koyu tema kullanıcı tercihi yüksek görünüyor, düşük ışıkta tercih artıyor | zayıf (anket) | Sektör anketleri, bağımsız hakemli kaynak doğrulanmadı |
| E7 | Renk-duygu ilişkileri (ör. kırmızı = tehlike, mavi = sakinlik) kültüre ve bağlama bağlı; evrensel etki yok | zayıf | Elliot ve Maier (2014), Annual Review of Psychology, hatırlama |
| E8 | Kırmızının test performansını düşürdüğü bulgusu (Elliot ve ark. 2007) sonraki tekrarlarda tutarsız çıktı | zayıf (tekrar krizi) | Hatırlama; tekrar çalışmaları doğrulanmadı |
| E9 | Ayrıntılı diyet kaydı, kiloyu azaltmakla ilişkili | orta | Burke, Wang, Sevick (2011), J Am Diet Assoc, sistematik derleme, hatırlama; Hollis ve ark. (2008) |
| E10 | Alışkanlık oturması ortalama 66 gün (aralık geniş; 18–254 gün) | orta | Lally ve ark. (2010), Eur J Soc Psychol, hatırlama |
| E11 | Kayıp korkusu (loss aversion) davranışı yönlendirir | güçlü (genel), zayıf (uygulama bağlamı) | Kahneman ve Tversky (1979); uygulama streak etkisi için kanıt yok |
| E12 | Karanlık örüntüler (sahte aciliyet, suçluluk, zor iptal) kullanıcı zararı ve güven kaybı yaratır | orta (derleme) | Gray ve ark. (2018, CHI) taksonomi; Mathur ve ark. (2019, CSCW) büyük ölçekli tarama, hatırlama |
| E13 | Streak / seri özelliği tutmayı artırır | zayıf (şirket verisi) | Şirket açıklamaları (ör. dil uygulamaları), hakemli bağımsız çalışma bulunamadı |
| E14 | Kalori takibi ve yoğun geri bildirim, yeme bozukluğu eğilimi olan bazı kullanıcılarda zarar verebilir | orta (klinik gözlem), kanıt karışık | Klinik konsensüs; uygulama üzerine kontrollü çalışma bulunamadı |
| E15 | Tabak rengi algılanan tatlılığı ve porsiyon algısını etkileyebilir | zayıf (küçük lab) | Piqueras-Fiszman ve Spence (2012), hatırlama |
| E16 | Rakip örneği: rakiplerde doğrulanmış besin verisi ve porsiyon birimi eleştirisi var | kanıt yok (yorum örneği küçük, rakip raporunda belirtildi) | `rakipler-2026-11-04.md` |

## 4. Tutmayı artırabilecek ama riskli öğeler

Kilo Takip'te bunlar mevcut değil ya da kullanım biçimine bağlı. Liste karar kolaylığı için.

- **Streak baskısı (seri kırılınca kayıp):** Mevcut `AchievementsScreen` ve `StreakFlame` var. Seri kırılınca kırmızı ya da suçluluk dili kullanılırsa E14 ile çelişir. Risk: yüksek. Kullanılacaksa seri "kırıldı" yerine "bugün yoktu, yarın devam" dili, ve sıfırlanmayan (dinlenme günü) bir mekanizma. Ayrıca kazanç değil kayıp odaklı göstergeler kullanılmamalı.
- **Kırmızı ile ceza hissi:** `colors.bad` kalori aşımında kullanılırsa ceza algısı yaratır. Yorum: hata durumlarında kırmızı tamam, ama "aşım" gibi yargısal durumlarda nötr ton ya da düz metin daha güvenli. Risk: orta-yüksek (E14).
- **Renkli öğünlere "iyi/kötü" etiketi:** Kalori ya da makro rengine değer yüklemek (yeşil = iyi yemek, kırmızı = kötü yemek) yeme davranışını yargılayan bir dil üretir. Risk: yüksek.
- **Suçluluk dili ("bugün kaçırdın", "hedefini bozdun"):** Karanlık örüntü kategorisine yakın (E12). Reddedilir.
- **Uyarı rengini çok yaygın kullanmak (`warn`):** Ne kadar çok uyarı, o kadar az anlam. Risk: düşük-orta.
- **Açık temada vurgu rengi (`accent`, 4,48:1) ve mor (`violet`, 4,40:1) yazı olarak:** Hemen düzeltilebilir. Risk: erişilebilirlik.
- **Koyu temada `textFaint` ile ikincil bilgi:** Kutu açıklamaları, boş durumlar. Nötr: düzeltmek kolay, kazanç okunabilirlik.

## 5. Tasarımcıya ilkeler: hangi renk rolleri kalmalı, hangileri sabitlenmeli

**Kalmalı (rol olarak):**
- `text`, `textDim`: birincil ve ikincil metin. Koyu ve açıkta yeterli kontrast (E1).
- `accent` / `accentDeep` / `onAccent`: birincil eylem ve seçili durum. Açık temada `accent` yazı olarak kullanılmadan önce kontrastı 4,5:1'in üstüne çıkar (örn. koyulaştır).
- `good`, `warn`, `bad`: durum renkleri, yalnızca metin ve simge ile birlikte (E2). Açık temada `violet` yazı olarak kullanılmasın ya da koyulaştırılsın.
- `card`, `cardAlt`, `bg`: yüzey hiyerarşisi.

**Sabitlenmeli (değiştirilmemeli, ölçüm olmadan):**
- Metin yüzeyi çiftleri (`text` / `card`, `textDim` / `card`): mevcut değerler geçiyor, değiştirilirse yeniden ölçülmeli.
- `DEFAULT_SCHEME = 'dark'`: varsayılan koyu. Bu bir ürün kararıdır; A/B testi olmadan değiştirilmemeli (bkz. insan kararı).
- Gölge değerleri (`SHADOWS`): açık temada hafif bırakılmış; kaldırılırsa kart sınırı belirsizleşir.

**Düzeltilmeli (sabit değil, kural ihlali):**
- `textFaint` yazı olarak: en az `textDim` seviyesine çekilmeli ya da yalnızca büyük/dekoratif metinde kullanılmalı.
- Alan kenarlığı (`border`) form alanı sınırı olarak: 3:1'e yükseltilmeli ya da alan zemini ile birlikte ayrı bir sınır kullanılmalı.
- `theme.ts` yorumları: ölçülen değerlerle yeniden yazılmalı.

**Yasak (kural olarak):**
- Renk yalnızca bilgi taşıyamaz (E2). Durum rozetleri ve hata alanları metinle birlikte kalmalı (mevcut `Badge` ve `fieldError` bunu yapıyor, bu doğru).
- Kalori ya da makro değerine ahlaki renk (iyi/kötü) atanamaz.
- Ham renk kodu (`colors.*` dışında) yazılamaz; mevcut proje kuralı.

## 6. Değerlendirme yöntemi: her palet kararı için

### 6.1 Erişilebilirlik kontrolü (her değişiklikte, otomatik)

- **Kontrast:** Her metin/zemin çifti için oran hesaplanır; metin 4,5:1, büyük metin ve UI sınırı 3:1. Hedef: 0 başarısız metin çifti. Mevcut durum: 4 metin çifti, 1 UI sınırı (tablo 2) başarısız.
- **Renk körlüğü simülasyonu:** Protanopi, deuteranopi, tritanopi simülasyonuyla ekran görüntüsü alınır; `good` ile `bad` ve `warn` ayırt edilebilir olmalı. Hedef: her durumun ayrı bir metin ya da simge olması (E2).
- **Ekran büyütme ve yazı boyutu:** En büyük sistem yazı boyutunda kırpılma ya da üst üste binme olmamalı.
- **Erişilebilirlik ölçütleri (metrik):** Başarısız metin çifti sayısı; renk körlüğü simülasyonunda belirsiz durum sayısı; yazı boyutu testinde kırpılan ekran sayısı.

### 6.2 A/B test tasarımı (palet değişikliği tutmayı etkiler mi)

Önerilen tasarım: iki kollu, rastgele atama, kullanıcı düzeyinde.

- **Kollar:** Mevcut palet (kontrol) ve düzeltilmiş palet (test). Tek değişken: yalnızca kontrast düzeltmesi (`textFaint`, `accent` açık temada, `violet`). Renk ailesi aynı kalır.
- **Birincil metrik:** D30 tutma (30. günde en az bir kayıt).
- **İkincil metrikler:** Günlük kayıt sayısı; ilk hafta kayıt sayısı; hata ekranı açılma oranı; ayarlarda tema değiştirme oranı; erişilebilirlik şikâyet sayısı.
- **Güvenlik metrikleri:** Seri kırılma sonrası çıkış (uygulamadan ayrılma) oranı; kalori aşım sonrası uygulamayı silme oranı. Bu iki metrik düşmeli, artmamalı.
- **Örneklem (hesaplanmış, iki yönlü %5, güç %80, formül normal yaklaşımı):**
  - D30 tutma 30%'dan 32%'ye (2 puan) çıkışı tespit etmek için kolu başına yaklaşık 8.400 kullanıcı.
  - 30%'dan 35%'e (5 puan) çıkışı tespit etmek için kolu başına yaklaşık 1.370 kullanıcı.
  - Küçük etkiler (1–2 puan) pratikte çok büyük örneklem ister; ekip bu etkiye değer veriyorsa test süresi ve kullanıcı sayısı önceden belirlenmeli.
- **Süre:** En az 30 gün (D30 metrik için), mevsimsel etkiyi azaltmak için 4–6 hafta.
- **Karar kuralı:** D30 için iki kollu fark güven aralığı 0'ı içermiyorsa ve güvenlik metrikleri kötüleşmediyse değişiklik tutulur. Güven aralığı 0'ı içerirse değişiklik yine de erişilebilirlik gerekçesiyle uygulanabilir (kontrast düzeltmesi tutmaya bağlı değil, WCAG gereği).

### 6.3 Gece/gündüz varsayılan testi

- Varsayılan koyu tema, gündüz varsayılanına göre test edilebilir. Metrik: tema değiştirme oranı ve D30 tutma. Kanıt zayıf (E5, E6), bu yüzden test sonucu beklenmeden varsayılan değiştirilmemeli.

### 6.4 Kullanıcı görüşmesi (nitel)

- 8–12 kullanıcı; 5 soru: "Bu ekranda ne bulmakta zorlandın?", "Kırmızı bir değeri gördüğünde ne hissettin?", "Seri kırıldığında ne düşündün?", "Açık ve koyu temada hangisi daha rahat?", "Kalori rakamı sana neyi söylüyor?".
- Amaç: ceza ve suçluluk algısını nitel olarak yakalamak. Nitel bulgu, kanıt değil, hipotez üretir.

## 7. Erişilebilirlik kontrolü

| Kontrol | Yöntem | Hedef | Mevcut durum |
|---|---|---|---|
| Metin kontrastı (AA) | Hesaplama (bu raporda) | 0 başarısız | 4 başarısız çift (tablo 2) |
| UI sınırı kontrastı (1.4.11) | Hesaplama | 3:1 | 1,29–1,44:1 (başarısız) |
| Renk körlüğü | Simülasyon | Tüm durumlar metinle ayrılır | Rozet ve hata metinle birlikte, iyi; simülasyon yapılmadı |
| Büyük yazı | Sistem yazı boyutu testi | Kırpılma yok | Ölçülmedi |
| Ekran okuyucu | Etiket kontrolü | Tüm kutucuk ve düğmelerde etiket | Kodda `accessibilityLabel` kullanılıyor; tam tarama yapılmadı |

Notlar:
- Ölçülmeyenler (primer düğme, `accentSoft` yazıları) için araçla kontrol yapılmalı.
- Kontrast oranları yalnızca theme değerlerine dayanır; gerçek ekran rengi, cihaz profili ve OLED farkı ölçülmedi.

## 8. Reddedilenler ve nedenleri

- **Kalori aşımını kırmızı ve ünlemli gösterme:** Ceza hissi (E14), karanlık örüntüye yakın. Reddedildi.
- **Seri kırıldığında kırmızı ya da "kaybettin" dili:** Kayıp korkusuyla tutma (E11, E12), zarar riski. Reddedildi.
- **Yeşil = iyi yemek, kırmızı = kötü yemek sınıflandırması:** Yeme davranışını yargılar; yeme bozukluğu riski (E14). Reddedildi.
- **"Renk X ruh halini Y yapar" gerekçeli palet seçimi:** Kanıt zayıf (E7, E8, E15). Pazarlama gerekçesi olarak da kullanılmaz.
- **Varsayılan temayı test olmadan değiştirme:** Kanıt zayıf (E5, E6), kararın dayanağı yok. Reddedildi; önce test.
- **Kontrast düşürerek "estetik" görünüm:** WCAG ihlali ve okunabilirlik kaybı (E1, E3). Reddedildi.
- **Yüksek kontrast zorunluluğunu tek sayı olarak "5:1" diye pazarlama:** Yorumdaki iddia doğru değil; düzeltilmeli.

## 9. İnsan kararı gerekenler

1. **Varsayılan tema (koyu mu gündüz mü):** Ürün ve kullanıcı kararı. Kanıt zayıf; test sonrası karar verilmeli.
2. **Açık temada vurgu rengi:** `accent` ve `violet` yazı olarak kullanılacaksa koyulaştırma (renk kimliği değişir). Tasarımcı kararı.
3. **Streak ve seri mekanizması:** Kayıp odaklı mı, dinlenme günlü mü, tamamen mi kaldırılacak? Ürün ve diyetisyen görüşü.
4. **Kalori aşım ve kırmızı kullanımı:** Hangi durumda kırmızı kullanılacak? Ürün, tasarımcı ve (yeme bozukluğu riski açısından) klinik danışman.
5. **A/B testinin uygulanması:** Kullanıcı sayısı ve süre; ekip kararı. Test için analitik altyapısı (`amplitude` ya da benzeri) doğrulanmalı.
6. **Yorum metnindeki yanlış iddianın düzeltilmesi (`theme.ts`):** Kod değişikliği; `src/` bu ajanın kapsamı dışında.
7. **Yorum kaynakları ve literatür kontrolü:** Bu raporda hatırlama olarak işaretlenen tüm kaynaklar, kullanılmadan önce kaynağa bakılarak doğrulanmalı.

## 10. Sağlık sınırı

Bu rapor renk ya da tasarımın kilo, beslenme ya da ruh sağlığı üzerinde sonuç doğuracağını söylemez. E14 yalnızca bir risk işaretidir; kullanıcı için tıbbi bir değerlendirme değildir. Yeme bozukluğu riski taşıyabilecek kullanıcılar için uygulamanın ekranlarında kalori rakamını ceza gibi gösteren ya da "kötü gün" gibi dil kullanan öğelerin kaldırılması önerilir; bunun uygulama tasarım kararı olduğu ayrıca belirtilmelidir.

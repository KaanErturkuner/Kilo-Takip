# Kilo Takip: Spor, Diyet ve Ana Ekran Tasarımının Tutma ve Kullanılabilirlik Üzerine Etkisi

Tarih: 2026-11-05. Girdi: `src/screens/SportScreen.tsx`, `src/screens/GymModeScreen.tsx` (kayıt alanları), `src/screens/DietScreen.tsx`, `src/screens/HomeScreen.tsx`, `src/components/ui.tsx`, `src/theme.ts`, `src/achievements.ts`, `src/i18n/locales/{diet,home,sport}.ts`, `src/plan.ts` (ağrı metni), `knowledge/beslenme.md` (onay tablosu ve kalori tabanı). Bağlam: `docs/inovasyon/psikoloji-2026-11-05.md` (kontrast ölçümü ve E1–E16 kanıt tablosu; burada tekrarlanmadı, kod numarasıyla atıf yapıldı). `palet-karari.md` bu depoda yok; okunamadı.

**Kanıt sınırı:** Bu bir uzman görüşü ve kod incelemesidir. Ürünün kendi kullanıcı verisi yoktur. Bu oturumda yeni literatür taraması yapılmadı; kanıt düzeyleri önceki raporun E-numaralarına ve bu raporda açıkça yazılan "kod incelemesi" gerekçesine dayanır. Hiçbir öneri, kilo, beslenme ya da ruh sağlığı üzerinde sonuç doğuracağını iddia etmez. Yeme bozukluğu riski ile ilgili bulgular yalnızca risk işaretidir, tıbbi değerlendirme değildir. Kesin sonuç için A/B testi ve klinik danışman görüşü gerekir.

## 1. Özet

Üç ekranın da iyi yanı tek dokunuşla kayıt (Yedim, Yaptım, Atladım) ve sayının yanında şekil/yazı ile durum göstermesi; kullanım sürtünmesi düşük. Asıl risk, Diyet ekranında kalan kaloriyi kırmızı ve eksi işaretle göstermek, "atladım"ı kalori düşürme dili olarak sunmak ve kilo artışını kırmızıyla işaretlemek; bunlar yeme davranışı ve beden algısı açısından riskli. Spor ekranında "seri" günlük olarak kurulduğu için planlı dinlenme günü bile seriyi sıfırlıyor ve ağrı/yorgunluk bilgisi uygulamada yapılandırılmış biçimde toplanmıyor. Ana ekranda kilo ilk bakışta en büyük öğe ve kilo değişimi renklendirilmiş; ana ekranın "geri dönüş" nedeni ise kanıtsız bırakılmış bir oyunlaştırmaya değil, günlük tek dokunuşluk ritme dayanmalı.

## 2. Kanıt tablosu

Kanıt düzeyi: **güçlü**, **orta**, **zayıf**, **kanıt yok**. "Kod incelemesi" ifadesi, iddianın ürün kodundan okunduğunu ve literatürle desteklenmediğini gösterir.

| # | İddia | Kanıt düzeyi | Kaynak |
|---|---|---|---|
| T1 | Kontrast eşikleri ve renk tek başına bilgi taşımamalı | güçlü (normatif) | WCAG 2.1 1.4.1, 1.4.3, 1.4.11; psikoloji-2026-11-05 E1, E2 |
| T2 | Düşük kontrastlı ikincil metin okumayı yavaşlatır | güçlü-orta | psikoloji-2026-11-05 E3 (hatırlama, doğrulanmadı) |
| T3 | Kalori takibi ve yoğun geri bildirim, yeme bozukluğu eğilimi olan bazı kullanıcılarda zarar verebilir | orta (klinik gözlem), kanıt karışık | psikoloji-2026-11-05 E14 |
| T4 | Karanlık örüntüler (suçluluk, sahte aciliyet) güven kaybı ve kullanıcı zararı yaratır | orta (derleme) | psikoloji-2026-11-05 E12 |
| T5 | Streak/seri özelliği tutmayı artırır | zayıf (şirket verisi, bağımsız çalışma yok) | psikoloji-2026-11-05 E13 |
| T6 | Kayıp korkusu davranışı yönlendirir (genel) | güçlü (genel), zayıf (uygulama bağlamı) | psikoloji-2026-11-05 E11 |
| T7 | Alışkanlık oturması ortalama 66 gün, geniş aralık | orta | psikoloji-2026-11-05 E10 (hatırlama) |
| T8 | Kırmızı ve yeşilin tek başına "ceza/ödül" hissi yaratması kültüre ve bağlama bağlı | zayıf | psikoloji-2026-11-05 E7 |
| T9 | Kalan kalori geri sayımında eksi değer kırmızıyla ve "aştın" diliyle verildiğinde ceza algısı oluşabilir | kanıt yok (uygulamaya özgü); T3 ve T4'ten mantıksal çıkarım | kod incelemesi: `DietScreen.tsx:352-356, 627-628, 646`; `diet.ts:75` |
| T10 | "Atladım" öğününün "atlanan X kcal, günün X kcal'e indi" diye sunulması atlamayı kalori azaltma aracı gibi gösterir | kanıt yok (uygulamaya özgü); T3'ten mantıksal çıkarım | kod incelemesi: `home.ts:191`, `HomeScreen.tsx:889-891`, `diet.ts:62` |
| T11 | Kilo artışının kırmızı, düşüşün yeşil gösterilmesi beden algısı açısından riskli olabilir | kanıt yok (uygulamaya özgü); T3 ve E7'den mantıksal çıkarım | kod incelemesi: `HomeScreen.tsx:136-154, 388-390` |
| T12 | Seri günlük hesaplanıyor ve planlı dinlenme günü seriyi kırıyor; yapısal olarak "kaçırmak = başarısızlık" dilini besliyor | kanıt yok (tasarım mantığı); T5 ve T6 ile birlikte okunmalı | kod incelemesi: `SportScreen.tsx:184-190`; `achievements.ts:13` (aynı uygulamada "seri değildir" ilkesi) |
| T13 | Ağrı/yorgunluk ayrımı ve "ağrıda bırak" metni güvenlik için doğru, ancak uygulamada yapılandırılmış kayıt alanı yok | güvenlik tasarımı; kanıt düzeyi yok (uygulama içi veri yok) | kod incelemesi: `GymModeScreen.tsx:239` (alanlar: ağırlık, tekrar, RPE, dakika, kcal); `plan.ts:320-325`; `programGen.ts:809`; `sport.ts:267` |
| T14 | Tek dokunuşla kayıt sürtünmeyi düşürür, düzenli kullanımı kolaylaştırır | kanıt yok (uygulamaya özgü); davranış bilimi genel mantığı | kod incelemesi: `MealTile` (`DietScreen.tsx:969-983`), Spor tamamlama düğmesi (`SportScreen.tsx:412-416`) |
| T15 | Kayıt günlüğü (ayrıntılı diyet kaydı) kiloyla ilişkili | orta | psikoloji-2026-11-05 E9 (hatırlama) |
| T16 | Renk ve tasarım ilkeleri, uzman görüşüyle ayrıştırılmadan "tutma" etkisi belirleyici değil | güçlü (genel ilke, ölçüm gerekir) | psikoloji-2026-11-05 bölüm 6 |

## 3. Ekran bazlı bulgular ve öneriler

Her öneri şu sınıflardan birindedir: **Tutmayı artıran**, **Nötr** (kullanılabilirlik ya da erişilebilirlik gerekçesi, tutma etkisi beklenmez), **Riskli** (kaldırılmalı ya da insan kararı gerektirir). Her öneri için kanıt düzeyi yazılmıştır.

### 3.1 Diyet ekranı

Mevcut durum: Kalan kalori büyük sayıdır; hedef aşılınca sayı `-` ile kırmızı gösterilir (`DietScreen.tsx:352-356, 627-628, 646`). Erişilebilirlik etiketi "Hedefi X kilokalori aştın" der (`diet.ts:75`). Makro çubuğu hedef aşılınca uyarı rengine döner (`DietScreen.tsx:858`). Atlanan öğün üstü çizili ve uyarı renkli gösterilir (`DietScreen.tsx:938, 957-960`). Gün notu "atlanan X kcal" (`diet.ts:62`) ve ana ekran dibi "atladıklarınla günün X kcal'e indi" (`home.ts:191`) yazar.

| Öneri | Sınıf | Kanıt | Gerekçe |
|---|---|---|---|
| D1. Hedef aşılınca kalan kalori yerine "hedefin üstünde X kcal" ve nötr renk; eksi işaret kullanılmasın. Aşım bilgisi sayı olarak kalsın ama yargı rengi ve "aştın" fiili kaldırılsın. | Riskli → nötr | T3, T9 | Ceza hissini azaltır; bilgi kaybolmaz. |
| D2. "Atladım" öğününün kalori etkisini ana ekranda ve gün notunda kalori azaltma olarak sunmayı bırak. Tarafsız dil: "bu öğün işaretli değil" ya da "atlandı" ile birlikte gün toplamı "planlanan X kcal" olarak. | Riskli → nötr | T3, T10, T12 | "Atlamak kalori düşürür" çerçevesi yeme davranışını yanlış yönde pekiştirebilir. |
| D3. Atlanan öğünde üstü çizili ve soluk renk yerine nötr durum (ör. "işaretsiz" veya "atlandı" metni) ve uyarı rengi yok. Üstü çizgi "başarısızlık" metaforu taşıyor. | Nötr | T1, T9 | Erişilebilirlik ve dil kaygısı; kanıt zayıf. |
| D4. Makro aşımında uyarı rengi kaldırılsın; aşım yalnızca sayıyla gösterilsin. Protein ya da yağ aşımı tek başına "hata" değil. | Nötr | T9 | Renk ile yargı ayrımı. |
| D5. "Kalan kalori" yerine (ya da yanında) "alınan" birincil gösterilebilsin ve kalori sayılarını gizleme seçeneği (sayı yerine öğün işaretleri ve protein) sunulsun. Varsayılan değişikliği insan kararı. | Tutmayı artıran (yalnızca seçenek olarak) / insan kararı | T3, T14 | Riskli kullanıcılar için koruyucu seçenek; varsayılan olarak değiştirilmesi için klinik danışman şart. |
| D6. Öğün kaydı "Yedim" tek dokunuş olarak kalmalı. | Tutmayı artıran | T14 | Kayıt sürtünmesi düşük; kanıt uygulamaya özgü değil. |
| D7. Kalan kalori tabanı ve aşım eşiği `knowledge/beslenme.md` ile tutarlı kalmalı. Kalori tabanı (`taban = max(BMR, 1200, TDEE × 0.75)`) dosyada "diyetisyen teyidi bekliyor" olarak işaretli; bu rapor tabanı değiştirmez, yalnızca gösterimi ele alır. | Nötr, insan kararı | knowledge dosyası | Sayılar uydurulmadı. |

### 3.2 Spor ekranı (köklü değişecek)

Mevcut durum: Seri, planlı günlere bakmadan takvim günü bazında hesaplanıyor; bugün yapılmadıysa dünden geriye ardışık "yapıldı" günleri sayıyor; bir gün boşsa seri kırılıyor (`SportScreen.tsx:184-190`). Uygulamanın başarım ilkesi ise tam tersini söylüyor: "kaçırılan bir gün ... kazanılmış hiçbir şeyi geri almaz" (`achievements.ts:13`). Haftalık hedef halkası ve "X antrenman kaldı" dili nötr ve tamamlanınca yeşil onay gösteriyor (`SportScreen.tsx:106, 370-374`). Ağrı/yorgunluk alanı Gym modunda yok; alanlar ağırlık, tekrar, RPE, dakika, kcal (`GymModeScreen.tsx:239`). Ağrı trafik ışığı yalnızca metin olarak var ve kullanıcıdan "log'a yaz" bekliyor (`plan.ts:320-321`).

| Öneri | Sınıf | Kanıt | Gerekçe |
|---|---|---|---|
| S1. Seriyi kaldır ya da planlı günlere göre yeniden tanımla: dinlenme günü planlıysa seriyi kırmasın; "bu hafta X / Y tamamlandı" ana sayı olsun. Seri kullanılacaksa "kırıldı" dili değil "bugün yoktu, yarın devam" dili ve sıfırlanmayan bir dinlenme payı. | Riskli (mevcut hâli) → tutmayı artıran (düzeltilmiş hâli) | T5, T6, T12 | Mevcut seri, 3 günlük planlarda en fazla bir gün gösterir ve kullanıcıya sürekli "kırdın" sinyali verir. Kanıt zayıf; karar insan kararı (bkz. 5). |
| S2. Haftalık hedef halkasını birincil ilerleme göstergesi yap. Halka zaten var ve nötr. | Tutmayı artıran | T1, T16 | Mevcut kodun en iyi kısmı. |
| S3. Yapılmamış geçmiş antrenmanlar kırmızı ya da "kaçırdın" dili olmadan, nötr metinle gösterilsin (ör. "yapılmadı"). Bugün dışındaki yapılmamış planlar için hiçbir uyarı olmasın. | Nötr | T12 | Suçluluk dilinden kaçınma. |
| S4. Ağrı/yorgunluk için yapılandırılmış check-in: oturum sonunda 0–10 ağrı puanı, "ağrı yok / hafif / dikkat / dur" trafik ışığı, RPE'den ayrı. Dil "dur" ve "bırak" ile kalmalı; "dayan" ya da "devam et" varsayılanı olmamalı. Ağrı yeşil/sarı/kırmızı kategorisi `knowledge/antrenman.md` ve güvenlik kuralına bağlanmalı. | Nötr (güvenlik) — ürün gereği | T13 | Mevcut `sport.note.fatigueVsPain` ayrımı doğru; yapılandırılmamış kayıt eşik kararını uygulamada görünmez kılıyor. Klinik tavsiye değildir; "uzmana danış" çıkışı zorunlu. |
| S5. Ağrı check-in'i ekranda "tıbbi" ya da teşhis gibi görünmeden, kullanıcının kendi kaydı olarak sunulsun. Ağrı yüksekse "bu hareketi bırak, gerekirse bir uzmana danış" çıkışı tek dokunuşla erişilebilir. | Nötr (güvenlik) | T13 | Sağlık iddiası yapmadan güvenlik yönlendirmesi. |
| S6. Tamamlanan antrenmanda kısa ve düşük yoğunluklu geri bildirim (mevcut halka onayı yeterli). Konfeti, ödül ve değişken ödül animasyonları eklenmesin. | Nötr | T5, T8 | Ödül yoğunluğu artırmadan tamamlamayı görünür kılmak. |
| S7. Plan ekranındaki "Sil" bağlantısı kırmızı kalsın, ama silme onayı (`Alert`, mevcut) korunsun. | Nötr | T1 | Yıkıcı işaret; renk tek başına değil, metin de var. |

### 3.3 Ana ekran

Mevcut durum: İlk öğe kilo (hero), altında su, diyet ve spor kutucukları, ardından günün programı, sonra gidişat grafiği (`HomeScreen.tsx:203` yerleşim notu). Kilo değişimi `DeltaChip` ile artışta kırmızı, düşüşte yeşil (`HomeScreen.tsx:136-154`); gidişat okunu da aynı kural renklendiriyor (`HomeScreen.tsx:388-390`). Diyet kutucuğunun büyük sayısı, sıradaki öğün varken o öğünün kalorisi, hepsi tamamlanınca günün toplamı oluyor (`HomeScreen.tsx:297`). Kilo kutucuğunda BMI ve sınıfı gösteriliyor (`HomeScreen.tsx:572`).

| Öneri | Sınıf | Kanıt | Gerekçe |
|---|---|---|---|
| H1. Kilo artışını kırmızı, düşüşü yeşil göstermeyi bırak; değişim yönü ok ve metinle, renk nötr (`textDim`) kalsın. | Riskli → nötr | T11, T3 | Beden algısına yargı yüklemeden bilgi korunur. |
| H2. Ana ekranda BMI satırı varsayılan olarak gizli, ayarlardan açılan bir bilgi olsun. | Riskli → nötr (insan kararı) | T3 | Günlük ekranda BMI sınıfı bazı kullanıcılar için zararlı olabilir; kanıt klinik gözlem düzeyinde. |
| H3. Diyet kutucuğunun büyük sayısının anlamı sabit kalsın ya da etiketle açıklansın ("sıradaki öğün" / "bugün yenen"). Anlam değişimi ilk bakışta okunabilirliği bozuyor. | Nötr | T16 | İlk bakışta okunabilirlik. |
| H4. "Atladıklarınla günün X kcal'e indi" cümlesi (`home.ts:191`) D2 ile birlikte kaldırılsın. | Riskli → nötr | T10 | Aynı gerekçe. |
| H5. Ana ekranın "geri dönüş" nedeni günlük tek dokunuşluk ritim olsun: bugünün öğünü, su ve antrenman için tek sıradaki iş. Sayı ve grafik ikincil kalsın. | Tutmayı artıran | T7, T14 | Tekrarlanan kısa eylem alışkanlık için kanıtlı genel mantık; uygulamaya özgü kanıt yok. |
| H6. Hero kutucuğu kullanıcı tercihine bağlı olsun: kilo ya da bugünün işleri. Varsayılan insan kararı. | Tutmayı artıran / insan kararı | T3, T16 | Kilo öncelikli görünüm bazı kullanıcılarda baskı yaratabilir. |
| H7. Ana ekrandaki animasyonlu sayılar (`useSmoothNumber`, 420 ms) kalsın; kalori sayısı için animasyon değerleri ara değer olarak okunmasın (zaten `accessibilityLabel` gerçek değeri veriyor). | Nötr | T1 | Mevcut erişilebilirlik kararı doğru. |

## 4. Ölçüm planı

Tüm ölçümler gizlilik ilkesiyle yapılır: kişisel beslenme ya da vücut verisi analitik araçlarına ham olarak gitmez; yalnızca toplulaştırılmış olaylar. Analitik bağlayıcıları (`plugin:data:amplitude` vb.) bu oturumda kimlik doğrulaması bekliyor; bağlantı kurulmadan ölçüm başlatılamaz.

| Metrik | Yöntem | Süre | Ekran | Tür |
|---|---|---|---|---|
| D30 tutma | Kullanıcı düzeyinde iki kollu A/B (mevcut ve düzeltilmiş dil/renk) | 30 gün, 4–6 hafta önerilir | Hepsi | Birincil |
| Haftalık hedefe ulaşma oranı | Hafta sonu hedef tamamlanma | Sürekli | Spor | İkincil |
| Seri kırılma sonrası 7 gün içinde geri dönüş | Seri olan ve olmayan kollarda karşılaştırma | 6 hafta | Spor | İkincil; seri değişikliği için |
| Günlük öğün işaretleme oranı | Öğün olayı / planlanan öğün | Sürekli | Diyet, Ana | İkincil |
| "Atladım" oranı | Öğün olayı | Sürekli | Diyet | Koruyucu: artışı kötü sinyaldir, hedef değil |
| Kalori sayılarını gizleme tercihi | Tercih olayı | Sürekli | Diyet | Koruyucu ve gözlem (D5) |
| Tercihten sonra uygulamayı silme oranı | Silme olayı (toplulaştırılmış) | Sürekli | Hepsi | Koruyucu: artmamalı |
| Ağrı check-in tamamlama oranı | Check-in olayı | Sürekli | Spor | Güvenlik ve kullanım |
| "Dur" işaretinden sonra oturumu sürdürme | Check-in + sonraki oturum | Sürekli | Spor | Güvenlik izleme; hedef değil |
| Ana ekran ilk 5 saniye görev tamamlama | 5 kişi, kullanılabilirlik testi (görev: bugünkü öğünü işaretle) | Tek seferlik, 8–10 kişi | Ana | Kullanılabilirlik |
| Kullanılabilirlik ölçeği | SUS (Brooke 1986, hatırlama) | Test sonrası | Hepsi | Kullanılabilirlik |

Örneklem: önceki raporun hesabına göre (iki yönlü %5, güç %80), D30 tutmada 30%'dan 35%'e çıkışı tespit etmek kol başına yaklaşık 1.370 kullanıcı; 2 puanlık fark için yaklaşık 8.400. Küçük etkiler pratikte çok büyük örneklem ister.

Karar kuralı: Koruyucu metriklerden biri (atlama oranı artışı, silme artışı) kötüleşirse değişiklik geri alınır, tutma kazancı ne olursa olsun.

Nitel: 8–12 kullanıcı; sorular: "Kalan kalori rakamı sana neyi söylüyor?", "Kilo kutusunu gördüğünde ne hissediyorsun?", "Seri kırıldığında ne düşündün?", "Ağrı kaydını nasıl bulduğun?" Nitel bulgu hipotez üretir, kanıt değildir.

## 5. Erişilebilirlik kontrolü

| Kontrol | Bulgu | Kaynak | Hedef |
|---|---|---|---|
| İkincil metin kontrastı | `tileHint` ve `collapseHint` `textFaint` kullanıyor (`ui.tsx:431`). Hesap önceki raporda: koyu 3,88:1, açık 2,96:1, 4,5:1 eşiğinin altında. Bu stil üç ekranda da kullanılıyor (kilo satırı, sporun "kaldı" metni, diyet gün notu). | psikoloji-2026-11-05 tablo 2 | Düzeltilmeli, en yüksek etkili bulgu |
| Hata ve uyarı metni kontrastı | `fieldError` ve `deleteLink` 12 px `bad`; koyuda 4,38:1, başarısız (`ui.tsx:441-442`, `SportScreen.tsx:636`). Diyet kalan kalori sayısı 26 px kalın olduğu için büyük metin kuralına girer (3:1 yeterli). | psikoloji-2026-11-05 | Koyuda `bad` açılmalı |
| Açık temada vurgu yazısı | `accent` açık temada 4,48:1 (`DietScreen.tsx` ve `SportScreen.tsx` `addLink`, `calToggleText`, `mealKcal` vb.) | psikoloji-2026-11-05 | Koyulaştırılmalı |
| Renk tek başına bilgi | Gün şeritlerinde tik / simge / boş ayrımı (`SportScreen.tsx:228-242`), öğün durumunda şekil (`DietScreen.tsx:146-163`), kilo farkında ok ve metin (`HomeScreen.tsx:136-154`). Kilo renk kuralı (H1) bu konuda yalnızca yön değil yargı taşıyor. | Kod incelemesi | Geçer; H1 ile ayrıca temizlenmeli |
| Hareket azaltma | Kodda `isReduceMotionEnabled` ya da eşdeğer kontrol yok (`useSmoothValue`, 420 ms, `ui.tsx:723`). | Kod incelemesi (arama sonucu 0) | Eklenmeli |
| Yazı boyutu | `allowFontScaling` ya da benzeri kısıt bulunmadı; en büyük yazı boyutunda kırpılma ve üst üste binme test edilmedi. | Kod incelemesi | Test edilmeli |
| Ekran okuyucu | Gün şeritleri, öğün kutucukları, kalan kalori bloğu ve makro kutucukları etiketli (`accessibilityLabel`). Kilo kutucuğu "BMI" satırı ve kilo değişimi için ayrı etiket var. Tam tarama yapılmadı. | Kod incelemesi | Tam tarama |
| Dokunma hedefi | Öğün ve gün kutucukları geniş; `hitSlop` çoğu düğmede var. Tanıtım ve gün şeridi ölçüleri cihazda test edilmeli. | Kod incelemesi | Cihazda ölçüm |

Not: Kontrast oranları yalnızca tema değerlerine dayanır. Gerçek ekran rengi ve OLED farkı ölçülmedi.

## 6. Reddedilenler ve nedenleri

- **Kalori aşımını kırmızı, eksi işaretli ve "aştın" diliyle göstermek** (mevcut hâli): ceza hissi, yeme bozukluğu riski (T3, T9). Reddedildi.
- **"Atladım" öğününü kalori düşürme aracı olarak sunmak** (`home.ts:191`): yanlış çerçeve (T10). Reddedildi.
- **Kilo artışını kırmızıyla göstermek** (`HomeScreen.tsx:139`): beden algısına yargı (T11). Reddedildi.
- **Seri kırılınca kırmızı ya da "kaybettin" dili, seri kırılma bildirimleri**: kayıp odaklı baskı ve karanlık örüntü (T4, T6, T12). Reddedildi.
- **"Bugün yapmadın" tipi bildirim ve suçluluk metinleri**: karanlık örüntü (T4). Reddedildi.
- **Ağrı check-in'inde "dayan" ya da "devam et" varsayılanı**: güvenlik riski (T13). Reddedildi.
- **Kalori ve makroya iyi/kötü rengi**: yeme davranışını yargılar (T3). Reddedildi.
- **Renk ailesiyle ruh hali ya da tutma iddiası**: kanıt zayıf (psikoloji-2026-11-05 E7, E8). Reddedildi.
- **Konfeti, ödül animasyonu, değişken ödül**: kanıt zayıf ve bağımlılık riski (T5, T8). Reddedildi.
- **Yeni native paket (haptik, animasyon kütüphanesi vb.)**: bu bir psikoloji gerekçesi değil; `CLAUDE.md` OTA kısıtı gereği yeni native paket eklenmez. Öneriler mevcut `Animated` ve `react-native-svg` ile yapılabilir.
- **Ağrı ve yorgunluğu tek RPE alanına karıştırmak**: güvenlik ayrımını kaybettirir (T13). Reddedildi.

## 7. İnsan kararı gerekenler

1. **Seri mekanizması (S1):** kaldırılacak mı, planlı günlere göre mi, yoksa haftalık "X / Y" ile mi değiştirilecek? Ürün kararı; tutma etkisi için A/B gerekli.
2. **Kalan kalori gösterimi ve gizleme seçeneği (D1, D5):** varsayılan değişikliği ürün, diyetisyen ve yeme bozukluğu konusunda klinik danışman görüşü gerektirir. Bu rapor bir klinik değerlendirme değildir.
3. **Kalori tabanı teyidi (D7):** `knowledge/beslenme.md` onay tablosunda "diyetisyen teyidi bekliyor". Bu rapor tabanı değiştirmez; gösterimin bu tabanla tutarlılığı için diyetisyen onayı gerekir.
4. **Ağrı check-in eşikleri ve metinleri (S4, S5):** 0–10 puan ve trafik ışığı eşikleri `knowledge/antrenman.md` ve güvenlik kuralına bağlanmalı. Eşikler fizyoterapist ya da hekim onayı gerektirir; `plan.ts:320-325` metni insan kaynağıdır.
5. **BMI ve kilo hero'su (H2, H6):** varsayılan gösterim ürün ve klinik danışman kararıdır.
6. **Kilo rengi (H1):** nötrleştirmeye ilişkin ürün ve tasarımcı kararı; kilo takip ürününün ana işlevi olduğu için kaldırma değil, yargısız gösterim önerilir.
7. **Hareket azaltma ve yazı boyutu politikası:** erişilebilirlik sahibi karar.
8. **Açık temada vurgu rengi ve koyu temada `bad` (erişilebilirlik):** renk kimliği değişikliği tasarımcı kararıdır (psikoloji-2026-11-05 bölüm 9 ile aynı).
9. **Analitik bağlantısı:** ölçüm için analitik bağlayıcısının yetkilendirilmesi ve veri minimizasyonu kararı.
10. **Literatür doğrulaması:** Bu raporda ve önceki raporda "hatırlama" olarak işaretli tüm kaynaklar kullanılmadan önce kaynağa bakılarak doğrulanmalı.

## 8. Sağlık sınırı

Bu rapor renk, tasarım ya da uygulama kullanımının kilo, beslenme ya da ruh sağlığı üzerinde sonuç doğuracağını söylemez. Yeme bozukluğu riski ile ilgili bulgular (T3, T9, T10, T11, D1, D2, H1, H2) yalnızca risk işaretidir ve uygulama tasarım kararlarıdır; kullanıcı için tıbbi bir değerlendirme değildir. Ağrı check-in'i ve güvenlik yönlendirmesi (S4, S5) teşhis ya da tedavi önermez; kullanıcıyı bir hekim ya da fizyoterapiste yönlendirir.

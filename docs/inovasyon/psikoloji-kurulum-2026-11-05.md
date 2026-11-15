# Psikoloji raporu: kurulum dili ve üç karar noktası

Tarih: 2026-11-05
Kapsam: diyet kurulumu "yemeyeceğin" alanı (serbest metin, Mini), spor kurulumu "Nerede çalışacaksın?" adımı, spor program türü etiketleri ve bilgi düzeyi soruları.
Okunan dosyalar: `.claude/agents/inovasyon-psikolog.md`, `docs/inovasyon/tasarim/README.md` ("Kurulum v3" ve "Revizyon v2" bölümleri), `diyet-kurulum-v3.html`, `spor-kurulum-v3.html`, `kurulum-kaydet-onay.html`, `docs/inovasyon/psikoloji-program-2026-11-05.md`.
Yazılan tek dosya: bu rapor. Kod, `knowledge/`, `package.json`, `app.json` ve `.claude/` değiştirilmedi.

**Kanıt sınırı:** Bu bir uzman görüşü ve tasarım okumasıdır. Kilo Takip'in kendi kullanım verisi yoktur. Literatür ana hatları genel bilgiye dayanır; bu oturumda tek tek kaynak doğrulaması yapılmadı ve atıf verilmedi. Kesin etki için A/B testi ve güç analizi gerekir. Bu rapor tıbbi ya da psikiyatrik değerlendirme değildir. Yeme bozukluğu konusunda klinik danışman görüşü şarttır.

## 1. Özet

Üç karar noktasının ortak sorunu, kurulumun dilinin kullanıcıyı "doğru" ya da "yanlış" seçim yapmaya itmesi: yasaklayıcı yemek başlığı, "bu uygulama senin için değil" hissi veren yer seçenekleri ve jargon program adları. En önemli öneri, alerji bilgisini yapısal bırakıp "yemeyeceğin" alanını "menünde olmasını istemediklerin" olarak yeniden adlandırmak ve sevmediklerin için "hiç girmez" dilini yumuşatmak. Mini'nin yanıtı tek cümle ve yargısız olmalı; yeme bozukluğu işareti görünce kısıtlayıcı plan kurmadan nazik bir çıkış sunmalı. Spor yer seçeneklerinde "ne var elinde" sorusu "nerede çalışacaksın" sorusundan daha kapsayıcı; program etiketleri ise süre, gün sayısı ve ne yapılacağını anlatmalı.

## 2. Konu 1: Diyet "yemeyeceğin" alanı

### 2.1 Serbest metin mi, seçim listesi mi

Mevcut tasarımda (`diyet-kurulum-v3.html`, adım 3) "Yemeyeceğin" iki seçenekli bir radyo ("Hayır, yok" / "Evet, var") ve altında üç ayrı liste var. Serbest metne geçiş üç açıdan değerlendirildi:

- **Kullanıcı kontrolü ve ifade:** Serbest metin, kişinin kendi dilinde yazabilmesi için iyi. Kanıt düzeyi: zayıf (UX ilkesi; uygulama içi etkisi ölçülmedi).
- **Yanlış anlama riski:** Mini metni çözdüğü sürece "fıstık", "fıstıklı", "kuruyemiş" gibi girdiler yanlış sınıflanabilir. Alerjen için bu risk kabul edilemez. Güvenlik ilkesi gereği alerji yapısal kalmalı (kanıt düzeyi: güçlü, ilke düzeyinde).
- **Kısıt diline kayma:** Serbest metin, kullanıcıyı yasak listesi yazmaya davet eder ("şeker yok", "karbonhidrat yok", "temiz yemek"). Sürekli ve sert kısıt, yeme bozukluğu risk faktörü olarak geniş literatürde tartışılır (kanıt düzeyi: orta, risk faktörü düzeyinde; uygulama içi kanıt yok).

**Karar önerisi:** Alerji ve sağlık nedeni için yapısal seçim korunsun (işaretleme + kısa onay). Serbest metin yalnızca "tercih" alanında, isteğe bağlı olsun. Mini'nin çıkardığı her kısıt, kullanıcıya bir cümleyle geri gösterilsin ve düzeltilebilsin.

### 2.2 Başlık ve metin kutusu örnek ifadesi

| Öğe | Mevcut | Öneri | Gerekçe |
|---|---|---|---|
| Başlık | "Yemeyeceğin bir şey var mı?" | "Menünde olmasını istemediklerin var mı?" | "Yemeyeceğin" bir yasak çerçevesi kurar. "Menünde olmasını istemediklerin" kişiye kontrol verir. |
| Alt metin | (yok) | "Alerjin ya da sağlık nedenin varsa onu ayrıca işaretle. Burası tercih için." | Alerji ile tercihi görsel olarak ayırır. |
| Örnek ifade (placeholder) | (yok) | "örn. mantar, hindistan cevizi, ıspanak" | Tarafsız gıdalar. "şeker", "ekmek", "yağlı" gibi "kötü yiyecek" çağrışımı yapan örnekler kullanılmasın. |

Notlar: placeholder etiket yerine geçmez; alan etiketi üstte kalmalı. Placeholder metni en az 4,5:1 kontrast tutmalı (tasarımda `textDim` kullanılıyor, uygun).

### 2.3 Mini'nin yanıtı: ne kadar yargısız

Yanıt ilkesi: **kısa, tarafsız, onaylayıcı.** Kullanıcının seçimine yorum yapılmaz; bilgilendirme ve düzeltme seçeneği sunulur.

| Girdi | Mini yanıtı (örnek) | Yapılmayacaklar |
|---|---|---|
| Boş | Yanıt yok, "Yok" varsayılır | "Emin misin?" sorusu, yeniden sorma |
| "mantar" | "Tamam, mantarı menüye koymayacağım." | "Neden?", "mantar sağlıklı", tebrik |
| "karbonhidrat yemem" | "Bu liste bazı öğünleri etkiliyor. Menü yine kurulur; istersen birlikte ayarlayabiliriz." | Ahlaki dil, "yanlış", besin uyarısı tekrarı |
| Anlaşılmayan girdi | "Şunu mu kastettin: mantar?" (onay düğmeleri) | Tahmin edip uygulamak |
| Yeme bozukluğu işareti (aşağıda) | Plan kurmadan, nazik çıkış (bkz. 2.5) | Teşhis, kalori hesabı, "bu sorun" dili |

Kaçınılacak: "Harika karar", "sağlıklı seçim", "bunu yemek zorunda değilsin ama..." gibi değerlendirme; "şeker yemiyorsun, güzel" gibi ödüllendirme (yasak besinin ödüllendirilmesi kısıt dilini pekiştirir).

### 2.4 Alerji ile tercih ayrımı: kullanıcıya nasıl anlatılır

Önerilen metinler (iki ayrı yerde görünsün):

- **Alerji ya da sağlık nedeni (yapısal işaretleme):** "Bunları menünde hiç çıkarmayız. Uygulama yine de etiketleri kontrol etmeni yerine koymaz; çapraz bulaşma olabilir."
- **Tercih (serbest metin):** "Yemek istemediklerin menüde mümkünse çıkmaz. Sonra değiştirebilirsin."

**Tasarımda bulunan sorun (riskli):** `diyet-kurulum-v3.html` "Sevmediğim yiyecekler" bölümü "Burada seçtiklerin menüye hiç girmez. Yumuşak bir tercih değil." diyor. Bu, bir tercihi alerji kadar sert gösteriyor. Hem doğruluk açısından (sevmediğin besin kuralı mutlak olmamalı) hem psikolojik açıdan (esneklik kaybı, kısıt dili) değiştirilmeli. Sert kural yalnızca alerji için kalmalı.

### 2.5 Kırmızı bayraklar ve sınır

Mini ya da alan şu işaretleri verirse kısıtlayıcı plan kurulmaz, nazik bir çıkış gösterilir (teşhis koymadan):

- çok düşük ya da "hiç yemek istemiyorum" ifadeleri
- kalori ya da gram saymaktan korku ya da kaçınma
- yemekten sonra kendini cezalandırma ya da suçluluk ifadesi
- bir yemeği yediği için kendinden nefret etme

Önerilen metin: "Bu konuda biraz konuşmak istersen bir hekim ya da psikologla görüşmek iyi olabilir. Bu uygulama bunun yerini tutmaz. İstersen kalori ve gram ekranlarını gizleyebilirsin." Düğme: "Kalori ekranlarını gizle" (varsayılan kapalı değil, kullanıcı kendisi açar; bu bir kişisel tercih olarak sunulur).

Kanıt düzeyi (kırmızı bayrak akışının faydası): zayıf-orta (yardım yönlendirmesi ve kullanıcı kontrolü ilkeleri; uygulama içi kanıt yok). Yanlış pozitif riski yüksek: bu ifadeleri kullanan herkes bozukluk taşımaz. Bu yüzden akış yargılamaz, yalnızca seçenek sunar.

## 3. Konu 2: Spor "Nerede çalışacaksın?"

### 3.1 Seçenek adları ve kapsam

Mevcut (`spor-kurulum-v3.html`): "Spor salonu" (halter, makine, kablo), "Evde ağırlıkla" (dambıl, kettlebell, bant), "Sadece vücut ağırlığı" (hiç ekipman yok). Önerilen dış mekan seçeneği (yürüyüş, kort tenisi, yüzme, bisiklet) eklenmeden önce kapsam kararı gerekir: bu aktiviteler mevcut program üretiminin (`exercises.ts`, `programGen.ts`) kapsamında değil.

| Seçenek | Mevcut ad | Önerilen ad | Gerekçe |
|---|---|---|---|
| Salon | Spor salonu | Salon ya da spor merkezi | "Spor" kelimesi tek tip sporcu çağrışımı yapar. Merkez, havuz ve kulüp gibi erişimleri kapsar. |
| Ekipman | Evde ağırlıkla | Birkaç ekipmanım var (dambıl, bant ya da benzeri) | Konum yerine kaynağa odaklanır; ev dışında da ekipman olabilir. |
| Ekipmansız | Sadece vücut ağırlığı | Ekipmansız (vücut ağırlığı) | "Sadece" azaltıcı ve kıyaslayıcı. |
| Dış mekan | (yok) | Dışarıda (yürüyüş, yüzme, bisiklet, raket sporları) | Kapsayıcı; kapsam kararı gerekir (aşağıda). |

**Önerilen soru yapısı:** "Ne kadar ekipmana erişimin var?" (ekipman sorusu) ve ayrı bir alt soru "Dışarıda ya da bir yerde mi çalışmak istersin?". İki soru yerine tek soru ("Nerede çalışacaksın?") kullanıcıyı mekâna göre kategorize eder. Akış 4 adımın 4. adımında tek soru olarak kalabilir; ancak seçenek adları kaynak odaklı olmalı.

### 3.2 Kimin yolu açılır, kimin kapanır

| Seçenek | Kimin için uygun | Kimi dışarıda bırakabilir |
|---|---|---|
| Salon | Erişimi, zamanı ve parası olan, ağırlık aletine alışkın kişi | Salonu ağır bulan, bedenine rahat olmayan, maliyet ya da ulaşım sorunu olan, yeni başlayan kişi |
| Birkaç ekipman | Evde alan ve birkaç ekipman olan | Ekipmanı olmayan; ekipman satın alma baskısı hisseden |
| Ekipmansız | Ekipman olmayan, ev ya da yolculuk içinde çalışan, yeni başlayan | Ağır yüklenme isteyen; "az" sinyali hisseden |
| Dış mekan | Yürüyüş, yüzme, raket sporu yapan; salona gitmek istemeyen | Dış mekan olanağı olmayan (apartman, hava, güvenlik); program karşılığı az olan |

Kapsam notu: dış mekan seçildiğinde uygulama ne yapabildiğini açıkça söylemeli. "Bu alan için program hazırlanmadı, yürüyüş hedefini kaydedebilirsin" gibi dürüst bir durum, sahte kapsam vaadinden iyidir.

### 3.3 "Bu uygulama bana göre değil" hissi

Kendini dışlanmış hisseden kullanıcı için değerlendirme:

- **Varsayılan seçim:** "Spor salonu" önceden seçili olduğunda, salona gitmeyen kişi ilk adımda "bu bana göre değil" diye düşünebilir. Önerilen: önceden seçim olmasın; ya da seçim sonrası geri dönüş açık olsun.
- **Dil:** "sadece", "yalnız", "hiç" gibi azaltıcı kelimeler kaldırılsın. Her seçenekte aynı derecede saygılı bir ad olsun.
- **Kapsam dürüstlüğü:** Hiçbir seçenek kullanıcıya "senin için" vaadinde bulunmasın. Program kapsamı dışında bir yer seçilirse düzenli bir açıklama gösterilsin.
- **Çıkış yolu:** "Bunların hiçbiri bana uymuyor" seçeneği (serbest metin ya da "sonra ayarlarım") eklenebilir. Bu, kullanıcıyı tamamen bırakmamanın yoludur.

Kanıt düzeyi:
- Özerklik desteğinin (kendi seçimine sahip olma) egzersiz bağlılığı ile ilişkisi: orta-güçlü (öz-belirleme kuramı yaklaşımındaki çok sayıda çalışma; uygulama içi kanıt yok).
- Erişim ve zaman engellerinin bağlılığı azaltması: orta (genel egzersiz bağlılığı literatürü).
- Salon ortamının dışlayıcı algılanması: orta-zayıf (nitel ve kesitsel çalışmalar).
- Ev ve ekipmansız egzersizin salonla karşılaştırılabilir bağlılık sağladığı: karışık (bazı çalışmalar eşit, bazıları düşük bağlılık bildirir). Bu nedenle "ev daha iyi" ya da "salon daha iyi" gibi bir yönlendirme yapılmaz.

## 4. Konu 3: Program türü etiketi ve bilgi düzeyi

### 4.1 Mevcut etiketler ve sorunları

- Spor: "Üst / Alt", "Tüm vücut" (kurulum v3 ve `kurulum-kaydet-onay.html`). Kullanıcının bilmediği jargon: "bölünme", "tüm vücut" yeni başlayana belirsiz gelir.
- Diyet: "Dengeli" ve "Yüksek protein" (`kurulum-kaydet-onay.html`). "Yüksek protein" bir beklenti ve görünüm çağrışımı yapabilir; "Dengeli" tek başına ahlaki bir üstünlük gibi okunabilir ("dengesiz" alternatifi olduğunu düşündürür).
- Yıldız ve "önerilen" etiketleri (spor gün sayısı "4 önerilen") ilk tercihin doğru olduğu hissini verebilir; bu tek başına bir değerlendirme.

### 4.2 Önerilen etiket dili

Etiket, programın **ne yapacağını ve haftada ne kadarını** anlatmalı; kategori adı yerine.

| Mevcut | Önerilen (başlık) | Alt satır (bir cümle) |
|---|---|---|
| Tüm vücut | Her antrenmanda tüm vücut | Her gün bütün kas gruplarına kısa çalışma; haftada 3 gün genelde yeterli. |
| Üst / Alt | Üst ve alt vücut, dönüşümlü | Bir gün üst, bir gün alt vücut; her grup haftada iki kez. |
| (bölünmüş, bro split) | Kas gruplarına göre ayrı günler | Her gün bir kas grubu; haftada daha fazla gün gerekir. |
| Dengeli | Standart öğün planı | Her öğünde protein, sebze ve karbonhidrat dengesi. |
| Yüksek protein | Protein ağırlıklı öğünler | Öğünlerde protein payı daha yüksek; gram değerleri ayrıca gösterilir. |

Not: Bölünme ve gün sayısı kararlarında kod (`bodyPart` 4 gün) ile `knowledge/antrenman.md` §3 (bro için 5–6 gün) arasındaki açık nokta korunur; etiket bu karara bağlanmadan yazılmamalı.

### 4.3 Bilgi düzeyine göre sorular

Kendini değerlendirme (yeni, orta, ileri) yanlı olabilir: yeni başlayan kendini ileri, ileri olan kendini orta görebilir. Bu nedenle düzey tek soru ile değil, kısa ve somut davranış soruları ile desteklenmeli.

| Düzey | Akış | Örnek soru |
|---|---|---|
| Yeni | Az soru, varsayılan güçlü. Terimler kısa açıklamalı. | "Haftada kaç gün ayırabilirsin?" + "Bilmiyorum, öner" seçeneği |
| Orta | Bölünme tercihi ve süre sorulur; her seçenekte bir cümlelik açıklama. | "Antrenman süren ne kadar?" |
| İleri | Bölünme, hacim ve teknik deneyimi. Yüksek yük seçenekleri ayrıntıda. | "Son bir yıldır hangi hareketleri düzenli yapıyorsun?" (serbest metin, isteğe bağlı) |

Kurallar:
- "Ağır hareketler seviyene göre açılır" gibi kapılayıcı dil yerine "Ağır hareketleri sonra da ekleyebilirsin" kullanılsın. Kullanıcı kilitli ya da yetersiz hissetmemeli.
- Terim açıklaması: "Set nedir?" için tek satır, tooltip değil; her zaman görünür, kısa.
- "Emin değilsen ilkini seç" metni korunabilir, ancak kullanıcıya "düşük seviye" damgası gibi okunmamalı.

### 4.4 Sakin ve kapsayıcı dil: örnek metinler

- Gün sorusu: "Haftada hangi günlerde çalışmak istersin? Kararsızsan önerilen planla başla; istediğin zaman değiştirirsin."
- Program açıklaması: "Bu plan her antrenmanda bütün vücuda çalışır. Daha az gün ayırabilirsin ve aralarda dinlenme kalır."
- Kapanış: "Hazır. İlk hafta nasıl gittiğine göre birlikte ayarlarız." (Başarısızlık ya da yetersizlik dili yok.)

Kanıt düzeyi (etiket ve açıklama dili): zayıf (açık dil ve kullanılabilirlik ilkeleri; Kilo Takip'te ölçülmedi). Anlama testi ile doğrulanmalı.

## 5. Öneriler ve kanıt tablosu

Her öneri için kanıt düzeyi, risk, ölçüm yöntemi ve sağlık sınırı.

| # | Öneri | Kanıt düzeyi | Risk | Ölçüm | Sağlık sınırı |
|---|---|---|---|---|---|
| D1 | Alerji ve sağlık nedeni yapısal kalsın, serbest metin yalnızca tercihte | güçlü (güvenlik ilkesi) | düşük (yapısal alan bakımı gerektirir) | alerjen girdisinde Mini hata oranı (test seti) | Alerji tıbbi garanti değil; etiket kontrolü kullanıcıda |
| D2 | Başlık "Menünde olmasını istemediklerin", örnekler tarafsız | zayıf (UX, dil) | düşük | "Yemeyeceğin" vs yeni başlık, anlama testi | — |
| D3 | "Sevmediğim" için "hiç girmez" dilini yumuşat | orta (esneklik ve kısıt riski); uygulama içi kanıt yok | düşük; tercih menüde nadir çıkabilir | sevmediğim seçen kullanıcıların menü düzenleme oranı | — |
| D4 | Mini yanıtı tek cümle, yargısız, onay düğmeli | zayıf-orta (yargısız geri bildirim ilkeleri) | düşük; kısa yanıt az anlaşılır olabilir | "Yanlış anladın" düzeltme oranı | Mini tıbbi tavsiye vermez |
| D5 | Kırmızı bayrak akışı: plan kurmadan nazik çıkış, kalori ekranı gizleme seçeneği | zayıf-orta (yönlendirme ve kullanıcı kontrolü) | yüksek: yanlış pozitif, dışlanma hissi | bayrak tetiklenme sayısı (anonim, toplu); gizleme açma oranı | Klinik danışman onayı şart; teşhis yok |
| S1 | Seçenek adları kaynak odaklı ve azaltıcı kelimesiz | zayıf (UX) | düşük | seçim dağılımı, adım tamamlama | — |
| S2 | Önceden seçili "Salon" kaldır ya da geri dönüşü açık tut | zayıf-orta | düşük | adım 4 terk oranı | — |
| S3 | Dış mekan seçeneği: yalnızca kapsam kararı sonrası ve dürüst açıklamayla | orta (erişim ve özerklik); kapsam riski | orta: program vaadi karşılanmayabilir | seçim sonrası 7 gün bağlılık, "bana uymadı" anketi | Yürüyüş, yüzme gibi aktivitelerde sağlık ön koşulu hekime bağlı |
| S4 | "Hiçbiri bana uymuyor" çıkış yolu | orta (dışlanmayı önleme) | düşük | çıkış seçen oranı ve sonraki 14 gün geri dönüş | — |
| P1 | Etiketler: ne yapılacağını ve haftada kaç gün olduğunu anlatan başlık | zayıf (anlaşılırlık) | düşük | anlama testi (doğru yanıt oranı) | — |
| P2 | Düzeye göre farklı soru sayısı, "bilmiyorum, öner" seçeneği | orta (kademeli açıklama); öz değerlendirme yanlılığı | düşük; yanlış düzey seçimi | düzey değişikliği oranı (ilk hafta) | Yoğun antrenman ve yük kararları hekim ya da antrenör onayı ister |
| P3 | Kapılayıcı dil yerine "sonra da ekleyebilirsin" | zayıf-orta | düşük | ileri seçenek değiştirme oranı | — |

Notlar: Kanıt düzeyleri literatür ana hatlarına dayanır; tek tek atıf ve kaynak doğrulaması bu oturumda yapılmadı. D5 ve S3 için en yüksek risk taşıyan iki öneridir.

## 6. Ölçüm planı

| Konu | Metrik | Yöntem | Süre | Not |
|---|---|---|---|---|
| Diyet metin alanı | Boş bırakma, tercih girme, alerji girme oranı | anonim sayım; ham metin saklanmaz, yalnızca kategori | 4 hafta | veri minimizasyonu |
| Diyet metin alanı | Mini yanıtından sonra "yanlış anladın" oranı | düzeltme olayı | 4 hafta | parse kalitesi vekili |
| Mini test seti | Alerjen ve tercih girdilerinde doğru sınıflandırma | 40 Türkçe örnek cümle (yazım hatalı dahil), etiketli, geliştirme öncesi | tek seferlik | n sayısı verilmedi; güç analizi gerekir |
| Kırmızı bayrak | Tetiklenme, gizleme açma, sonra bırakma | anonim toplu olaylar | 4 hafta | yalnızca guardrail; klinik danışman onayı |
| Spor yer seçimi | Seçenek dağılımı, adım 4 terk oranı | olay izleme | 2–4 hafta | en yüksek bilgi değeri |
| Spor dış mekan | 7 ve 30 gün bağlılık, kısa anket ("bana uydu mu?") | kohort; anket izinli | 30 gün | anket gönüllü olmalı |
| Program etiketi | Anlama: "bu program haftada kaç gün, nerede?" | 6–8 kişi, sesli düşünme | tek seferlik | kullanılabilirlik testi |
| Program etiketi | Seçim sonrası değiştirme oranı | olay izleme | 4 hafta | yüksekse etiket belirsiz olabilir |
| Düzey soruları | Düzey değişikliği, sonraki haftalarda bırakma | olay izleme | 4 hafta | öz değerlendirme yanlılığı |

**A/B testleri:** (a) "Yemeyeceğin" başlığı ve serbest metin ile mevcut radyo ve liste; (b) "Salon" önceden seçili vs önceden seçili değil. Güç analizi ile örneklem hesaplanmalı; bu raporda n verilmedi. Süre: 2–4 hafta.

**Güvenlik izleme:** Yeme bozukluğu işaretleri dolaylı ve davranışsal; tanı koymaz. Hangi göstergelerin kullanılacağı klinik danışman ve etik onayla belirlenmeli. Veri anonim, izinli ve toplu olmalı.

## 7. Erişilebilirlik notu

- Serbest metin alanında etiket üstte kalmalı; placeholder etiket yerine geçmez.
- Yer seçeneklerinde yalnız ikon kullanılmamalı; kısa metin altta olmalı (önceki raporla aynı).
- Seçenek adları ekran okuyucuda da aynı anlamı taşımalı; "sadece" gibi azaltıcı kelimeler bu açıdan da sorunlu.
- Kırmızı bayrak metninde yalnız renk kullanılmamalı; metin ve düğme anlamı taşımalı.

## 8. Reddedilenler ve nedenleri

- **"Yemeyeceğin" başlığı ve "yasak" dili:** kısıt çerçevesi; yeme bozukluğu riski taşıyan kullanıcı için sakıncalı.
- **Alerji için serbest metin tek başına:** yanlış anlama riski alerjende kabul edilemez.
- **Sevmediğim için mutlak "hiç girmez":** esneklik kaybı; tercih, güvenlik kuralına dönüşmemeli.
- **Mini'nin "sağlıklı" ya da "sağlıksız" değerlendirmesi:** yargı ve besin ahlakı.
- **Kırmızı ya da uyarı rengiyle "yanlış seçim" bildirimi:** ceza hissi; önceki raporla aynı.
- **Kırmızı bayrakta teşhis ya da "bozukluğun var" dili:** tıbbi değerlendirme sınırı.
- **Dış mekan seçeneğinin kapsam kararı olmadan eklenmesi:** program vaadi karşılanamaz; sahte kapsam.
- **"Salon" önceden seçili ve tek "gerçek" spor gibi sunulması:** dışlayıcı varsayılan.
- **"Yüksek protein" ve "Dengeli" etiketlerinin ahlaki üstünlük çağrışımıyla bırakılması:** önerilen etiketlerle değiştirildi.
- **Düzeyi tek soruyla belirleyip kilitlemek:** öz değerlendirme yanlılığı; kapılayıcı dil.

## 9. İnsan kararı gerekenler

1. Serbest metin alanının kapsamı ve "tercih" adı: ürün sahibi.
2. Alerji ve sağlık nedeni işaretlerinin listesi (yumurta, soya, kabuklu deniz ürünü kategorileri henüz yok): `foods.ts` ve `knowledge/beslenme.md` §7 gerekir; diyetisyen.
3. Mini'nin kırmızı bayrak metni, kalori gizleme anahtarı ve varsayılanı: klinik danışman ve ürün sahibi.
4. Dış mekan seçeneğinin eklenip eklenmeyeceği ve kapsamı (yürüyüş, yüzme, raket sporları için içerik): ürün sahibi; spor alanı uzmanı.
5. "Salon" varsayılanının kaldırılması: ürün kararı.
6. Program etiketleri ve bölünme adları: bölünme gün sayısı kararı (`bodyPart` 4 gün, `antrenman.md` §3 bro için 5–6 gün) netleşmeden etiket kesinleşmemeli; spor alanı uzmanı.
7. Kalori uyarı eşiği (1000 kcal tasarımda, 1200 kcal `knowledge/beslenme.md` §3'te): diyetisyen. Bu raporda sayı önerilmedi.
8. Dinlenme süresi varsayılanı (60 sn tasarımda, 90 sn önceki kodda): spor alanı uzmanı.

## 10. Kanıt sınırı (tekrar)

Bu rapor bir uzman görüşü ve tasarım okumasıdır. Kilo Takip'in kendi kullanım verisi yoktur. Literatür ana hatları genel bilgiye dayanır; tek tek kaynak doğrulaması ve atıf yapılmadı. Kesin sonuç için A/B testi ve güç analizi gerekir. Bu rapor tıbbi ya da psikiyatrik değerlendirme değildir; yeme bozukluğu ve sağlık konularında klinik danışman görüşü şarttır.

# Kurulum v4 fikir raporu: spor kurulumu (2026-11-05)

Kapsam: kullanıcının beş sorusu (hedef akışı, serbest spor ve kalori, gün → program türü, hacim sınırı, geri alma). Kaynaklar: `docs/inovasyon/tasarim/README.md` (Kurulum v4), `spor-kurulum-v4.html`, `spor-hareket-duzenle-v4.html`, `src/screens/SportSetupScreen.tsx`, `src/calories.ts`, `src/programGen.ts`, `src/exercises.ts`, `src/onboarding.ts`, `knowledge/antrenman.md`.

Yöntem: yalnızca okuma. Kod çalıştırılmadı, `tsc` ve testler koşulmadı, tasarım tarayıcıda açılmadı. Uygulama kodu, `knowledge/` ve `.claude/` değiştirilmedi. Bu raporda yer alan hacim ve kalori sayıları kod okumadan elle hesaplanmıştır; doğrulanmamıştır.

## Özet tablosu

| # | Fikir / karar | Kategori | Maliyet | Tahmini etki | İnsan kararı |
|---|---|---|---|---|---|
| 1 | Hedef-önce akış, program ve serbest spor ayrımı, sade tek ekran | tutma | küçük (OTA) | kurulumu bitirme oranı | ürün; hedef listesi için uzman |
| 2 | Serbest spor: aktivite + süre/saat + "tahmini" kalori | edinme, güven | küçük (OTA) | serbest spor kullanımı | diyetisyen (kalori dili) |
| 3 | Gün sayısı → program türü eşlemesi (1–7 gün) | güven | küçük kod; önce uzman | yanlış program riski | antrenör |
| 4 | Haftalık kas grubu hacim tablosu ve §5 bağlantısı | güven | orta (programGen) | aşırı/az hacim riski | antrenör |
| 5 | Geri alma: anlık / 24 saat / bir sonraki kayda kadar | güven | küçük-orta (store, sync) | yanlış kaydı kurtarma | ürün |

Etki sütunu niteldir: uygulamada kullanım verisi yok. Her fikrin ölçütü ilgili bölümde yazılı.

## Önce: kod ile tasarım ve kural arasındaki farklar

Bu farklar beş sorunun da temelinde. Düzeltilmeden hiçbir öneri tam çalışmaz.

- **Varsayılan gün ve stil:** Tasarım varsayılanı "Üst ve alt vücut, 4 gün". Kod `defaultStyle(4)` ile "Tüm vücut" döndürür (`programGen.ts:480-482`, `SportSetupScreen.tsx:62`).
- **Varsayılan yer:** Tasarım "önceden seçili değil" diyor. Kod `gym` seçili başlar (`SportSetupScreen.tsx:60`).
- **5 gün:** `stylesFor(5)` hiçbir stil bulamaz ve üç stilin tamamını döndürür (`programGen.ts:475-478`). §3'e göre 5 gün için uygun stil yok; kod yine de üçünü gösterir ve varsayılanı "Tüm vücut" seçer.
- **6 gün:** Yalnız "Üst/Alt" sunulur. §3'te 6 gün için PPL, Arnold ve Bro da uygun.
- **Bölge bölge (bodyPart):** Yalnız 4 gün (`programGen.ts:310`). §3'te Bro 5–6 gün. Tasarımın "5–6 gün: kas grubuna göre" etiketinin kodda karşılığı yok.
- **Hareket sayısı §5'e bağlı değil:** `generateOptions` dakika parametresi almaz (`programGen.ts:620-661`). Stil planları sabittir (`STYLE_PLANS`): Tüm vücut 9 hareket, Üst gün 10, Alt gün 4, Göğüs 6, Omuz 6, Bacak 4. §5 ise 60 dk için 6 hareket öngörür. Yani §5 kurulum akışında uygulanmıyor.
- **Hedef alanı paylaşımlı:** `SportSetupScreen` `settings.goal` okur (`SportSetupScreen.tsx:74`). Aynı alan diyet kalori hedefinde de kullanılır (`onboarding.ts`, `goalKcal`, `macrosFor`). Spora özel hedef buraya yazılırsa diyet hedefi de değişir.
- **GoalKey yalnız 4 değer:** `lose | maintain | muscle | gain` (`onboarding.ts:24`). `scheme()` bunların dışındakileri `maintain` kolunda işler (`programGen.ts:178-187`). "Kas ve güç", "dayanıklılık", "genel sağlık", "sadece hareket" için §4'te satır yok.
- **Düzey eşlemesi §1 ile çelişiyor:** Tasarım "Birkaç aydır düzenli" → `intermediate` diyor. §1 ise orta seviyeyi 1–3 yıl tanımlar; birkaç ay "yeni başlıyorum" grubudur. Ayrıca `levelAllowed` ara seviyede `beginner: false` hareketleri de açar (`exercises.ts:525-529`). Yanlış eşleme yeni başlayana ileri-düzey sayılabilecek hareket verebilir.
- **Kalori girdisi:** `calories.ts` yalnızca kilo kullanır. Boy ve yaş MET formülünde yoktur; onlar yalnız BMR'de (hedef hesabında) kullanılır.
- **Aktivite verisi var:** Yürüyüş (`walk`), yüzme (`swim`), tenis, basketbol, futbol ve açık hava bisikleti `exercises.ts` içinde `muscle: 'cardio'` ve `kcalPerMin` ile kayıtlı. Güç programı üretimi cardio'yu dışlar (`programGen.ts:221`), bu yüzden sızma yok.
- **Atıf düzeltmesi:** İstekte "§2 süre" yazıyor, ama §2 yer ve ekipmandır; süre §5'tedir. "§8 aktiviteler" yazıyor, ama §8 kardiyo tercihidir (istemiyorum / hafif / orta / HIIT); aktivite tablosu yoktur.

## 1. Hedef-önce akış ve sade ekran

**Ne yapar:** Ekran 1: "Nasıl bir spor programı istiyorsun?" Beş hedef: kas ve güç, kilo verme, dayanıklılık, genel sağlık, sadece hareket etmek. "Serbest spor" ayrı bir satır olarak altta durur. Program yolunda: gün → düzey → ekipman. Serbest spor yolunda: aktivite → süre/saat.

**Kullanıcıya görünüm:** İlk ekranda hedef seçilir. Program yolunda tek kaydırmalı ekranda dört kutu yer alır. Kod zaten `SportSetupScreen`'de mozaik bir düzen kullanıyor; bu düzen korunabilir.

**Sadelik önerisi:**
- Program yolunda tek ekran, dört kutu: Hedef (5 seçenek), Gün (5 çip), Düzey (3 + "Bilmiyorum, öner"), Ekipman (3 seçenek).
- Stil kutusu kaldırılır. Gün sayısı, insan onaylı eşlemeye (bölüm 3) göre stili belirler. Stil "Ayrıntılar" altında değiştirilebilir.
- "Serbest spor" 6. seçenek olduğu için ayrı satırda tutulur. Tasarım kuralı (bir ekranda en fazla 5 karar) bunu gerektirir.
- Tasarım v4'teki 5 adımlı iz kuralı tek karar/ekran ilkesini daha katı uygular ama adım sayısını 7'ye çıkarır. İki seçenek var; hangisinin tercih edileceği ürün kararıdır. Öneri: tek ekran.

**Maliyet:** OTA. `.tsx` ve çeviri değişikliği. Hedef için ayrı bir ayar alanı gerekir (`settings` tipi). Bu yeni native paket gerektirmez; ancak yeni alan eski kayıtlarda yoksa varsayılan okunmalıdır (migrasyon kontrolü gerekir, bu rapor kontrol etmedi).

**Risk:**
- Hedef `settings.goal` ile birleşirse diyet kalori hedefi değişir. Ayrı alan şart.
- "Kas ve güç", "dayanıklılık", "genel sağlık", "sadece hareket" için §4'te karşılık yok. Şu an `maintain` kolu ile işlenirdi; bu yanlış sonuç üretir. Uzman karşılığı tanımlanmalı.
- Eski sürümler yeni alanı görmez. OTA ile iki sürüm yaşadığı için alan varsayılanla okunmalıdır.

**Ölçüt:** Kurulumu bitirip kaydetme oranı; adım başına çıkış; "Bilmiyorum, öner" seçilme oranı.

**Kanıt düzeyi:** Düşük-orta. Kod ve tasarım okundu; kullanıcı testi yok.

## 2. Serbest spor ve tahmini kalori

**Ne yapar:** Kullanıcı aktivite seçer (yürüyüş, yüzme, tenis, bisiklet, basketbol, futbol, diğer). Süre veya saat aralığı girer; ikisi de zorunlu değildir. Girilmezse 60 dk varsayılır. Sonuç olarak tahmini kalori gösterilir.

**Aktivite kümesi:** İstenen altı aktivite ve "Diğer" toplam yedi öğe eder. Tasarım kuralı ekranda en fazla beş seçenek ister. Öneri: üç kategori satırı (Su: yüzme; Top sporları: tenis, basketbol, futbol; Yürüyüş ve bisiklet). Her satır açılıp aktivite seçilir.

**Süre ve saat:** Saat aralığı girilirse dakika = bitiş − başlangıç; gece yarısını geçiyorsa +1440 dakika. Süre girilirse o kullanılır. İkisi de yoksa 60 dk. Bu dönüşüm `calories.ts` dışında küçük bir JavaScript yardımcısıdır.

**Kalori hesabı:** Mevcut fonksiyonlar yeterli. `resolveKcal({ name, minutes }, weightKg)` (`calories.ts:205-209`) kardiyo yolunu (`cardioKcal`) kendi seçer. Formül: dakika × kcal/dk × 0,95. Örnek: tenis 60 dk, 70 kg referansında ≈ 507 kcal, yuvarlanmış "yaklaşık 500 kcal".

**Kişisel bilgi:** Yalnız kilo. Kaynak: profil kilosu veya son tartı. Kilo yoksa 70 kg referansı kullanılır (`weightScale` = 1). Boy ve yaş istenmez; formülde yoktur. Kilo 35–300 kg aralığına kırpılır.

**Gösterim (örnek metin):**
"Tahmini harcama: yaklaşık 500 kcal (60 dk tenis). Genel bir tahmindir; tempoya, kişiye ve kiloya göre belirgin biçimde değişir. Günlük kalori hedefine eklenmez. Bilgi amaçlıdır; sağlık ya da kilo hedefi için kullanılmamalıdır."

Kullanılmayacak dil: "yağ yakarsın", "kilo verirsin", "kırmızı" ve aşım uyarısı.

**Kaydetme:** Aktivite kaydının nereye yazılacağı tasarımda tanımsız ("şimdilik yalnızca kaydedilir"). Bu bir veri modeli kararıdır; plan ya da ayar alanı gerekir.

**Maliyet:** OTA. Yeni native paket yok. Veri alanı eklenirse senkron kararı gerekir.

**Risk:**
- **Kilo varsayımı:** Kilo girilmezse 70 kg kullanılır. 50 kg'lık bir kullanıcıda değer yaklaşık %40 yüksek çıkar. Kilo bilinmiyorsa "varsayım" etiketi zorunlu olmalıdır.
- **Sağlık iddiası:** Kalori sayısı kilo yönetimiyle birlikte okunabilir. Diyetisyen onayı gerekir.
- **Kaynak eksikliği:** MET değerleri `knowledge/` içinde yoktur. `exercises.ts` yorumu bu değerlerin uzman imzası beklediğini söyler. CLAUDE.md, kalori formülünün `knowledge/`'dan gelmesini ister. Bu nedenle formül insan onayına bağlıdır.
- **Bilinmeyen aktivite:** "Diğer" için MET yoktur; genel bileşik varsayılanı (`KCAL_PER_MIN_UNKNOWN`) yanıltıcı olur. Öneri: "Diğer" için kalori gösterme.
- **Çifte sayım:** Hedefe eklenmemeli. `calories.ts` bu kuralı zaten koyar; ekranda da açıkça yazılmalı.

**Ölçüt:** Serbest spor kaydı oranı; "tahmini" açıklamasına bakma oranı; destek/geri bildirim sayısı.

**Kanıt düzeyi:** Düşük-orta. Formül kodda ve tutarlı, ancak birim testi kontrol edilmedi ve MET değerleri uzman onaylı değil.

## 3. Gün sayısı → program türü

Kaynak: `knowledge/antrenman.md` §3. Kolon "Kodda" mevcut durumu gösterir. "Önerilen" taslaktır; **antrenör onayı gereklidir**.

| Gün | §3 ile uygun split | Kodda şu an | Önerilen eşleme (taslak) | Uyum |
|---|---|---|---|---|
| 1 | yok | yok (seçenek yok) | Tüm vücut; "haftada 1 gün" yetersiz olabilir | §3'te yok, uzman |
| 2 | Tüm vücut, Üst/Alt | Tüm vücut, Üst/Alt | Tüm vücut | uyumlu |
| 3 | Tüm vücut, PPL, Arnold | Tüm vücut | Tüm vücut | uyumlu (PPL/Arnold eksik seçenek) |
| 4 | Tüm vücut, Üst/Alt | Tüm vücut (varsayılan), Üst/Alt, Bölge bölge | Üst/Alt (varsayılan); Tüm vücut alternatif | Bölge bölge §3 dışı |
| 5 | PPL+Üst/Alt, Bro | yok; üç stil gösterilir, varsayılan Tüm vücut | PPL+Üst/Alt | **uyumsuz** |
| 6 | PPL, Arnold, Üst/Alt, Bro | Üst/Alt | Üst/Alt; PPL alternatif | kısmen |
| 7 | yok | yok | Öneri yok; en fazla 6 gün ve dinlenme uyarısı, ya da uzman kararı | eksik |

Notlar:
- `pplUpperLower` (5 gün) ve PPL/Arnold şablonları `programGen.ts` içinde var (`SPLITS`, `template()`), ama kurulum ekranı yalnız üç stil sunuyor. 5–6 gün için stil katmanının genişletilmesi gerekir.
- "Bro" ile "Bölge bölge" aynı şey değildir: §3 Bro'yu 5–6 güne bağlar, kodda Bölge bölge yalnızca 4 gündür. Bu, `antrenman.md` ile `bodyPart` arasındaki bilinen çelişkidir.
- 1 ve 7 gün §3'te hiç yoktur; kullanıcı 1–7 aralığını istediği için bu bir ürün ve uzman kararıdır.

**Antrenör onayı gerekli.** Ben yalnızca kaynakla kodun çeliştiği yerleri işaretledim; tabloyu uzman onaylamadan uygulanmamalı.

**Maliyet:** Küçük kod değişikliği (`programGen.ts` ve `SportSetupScreen.tsx`), OTA. Ancak önce uzman onayı.

**Risk:** Yanlış gün-program eşlemesi, kullanıcının yanlış sıklıkta yanlış dengede antrenman yapmasına yol açar. Özellikle 5 gün, §3'e göre hiçbir stil ile uyumlu değildir.

**Ölçüt:** Kullanıcı gün seçtikten sonra program değiştirme oranı; antrenör denetimi.

## 4. Hacim ve set sınırı

**Sorun:** `antrenman.md` §6 "TANIMLI DEĞİL" der. Kod haftalık kas grubu hacmini hiçbir yerde sınırlamaz. Set sayısı yalnızca hareket başına belirlenir (§4), hacim ise gün × hareket × set'ten kendiliğinden çıkar.

**Kod okuma hesabı (yeni başlayan, salon havuzu tam, kullanıcı doğrulamadı):**
- Tüm vücut 4 gün: gün başına ≈ 22 set, 9 hareket. Göğüs ≈ 5 set/gün → haftada ≈ 20 set.
- Üst/Alt 4 gün (2 Üst gün): Göğüs yalnızca Üst günlerde → haftada ≈ 10 set.
- Yani aynı 4 gün, iki stilde göğüs hacmi yaklaşık 2 kat farklı. Hangisinin doğru olduğu tanımsız.
- Tüm vücut 2 gün: Göğüs ≈ 10 set/hafta; alt sınır yok.

**Hangi hataya yol açar:**
- **Aşırı hacim:** Toparlanma kapasitesi aşılabilir; §9 "yeterli dinlenme" kuralı da tanımsız.
- **Yetersiz hacim:** Gelişim için yetersiz kalabilir.
- **§5 ile bağlantı:** Kurulum 9–10 hareketlik günler üretir; §5 60 dk için 6 hareket öngörür. Seans süresi 60 dk'yı aşabilir (doğrulanmadı).

**Kim tanımlar:** Antrenör. §6 bunu açıkça ister. Kullanıcıdan hacim sayısı sorulmaz; kullanıcının bilmesi beklenmez. Uygulama tarafında hacim tablosu uzman tarafından doldurulur ve `programGen.ts` içinde zorlanır.

**Gerekli tablo (antrenör doldurur):**

```
| Kas grubu | Haftalık min set | Haftalık maks set | Seviyeye göre fark |
```

Ayrıca §5'in (seans süresi → hareket sayısı) kurulum akışına bağlanıp bağlanmayacağı kararı gerekir. §5 de onay bekliyor.

**Maliyet:** Orta. `STYLE_PLANS` ve doğrulama mantığı; OTA.

**Risk:** Sessiz hata. Kullanıcı sayıyı görmez, bu nedenle yanlış hacim fark edilmez. Tasarımdaki uyarılar sayı içermemelidir; bu doğru yaklaşım.

**Ölçüt:** Antrenör onaylı tablo ile programın denetimi; kullanıcıda aşırı yorgunluk ya da sakatlık bildirimleri.

**Kanıt düzeyi:** Kod okuma. Sayılar programGen kurallarından elle hesaplandı, test edilmedi.

**Öneri:** Antrenör tabloyu doldurana kadar hacim sayısı uygulamaya yazılmasın. Mevcut `STYLE_PLANS` değerleri belgelenip antrenöre onaya sunulsun.

## 5. Geri alma süresi

**Mevcut durum:** Kodda geri alma yok. Tasarım 24 saati "örnek" olarak gösteriyor.

| Seçenek | Ne yapar | Maliyet | Risk |
|---|---|---|---|
| A. Anlık | Geri alma yok; kaydetmeden önce onay | küçük, OTA | yanlış kayıt geri gelmez |
| B. 24 saat | Son kaydın önceki halini 24 saat saklar, sayaç tutar | orta: store alanı, zaman damgası, sync | sayaç ve saat değişimi; süre gerekçesi yok |
| C. Bir sonraki kayda kadar | Son kaydın önceki halini tek seviye saklar; "Geri al" düğmesi | küçük-orta: tek alan, kalıcılık | uygulama kapanınca kalıcı saklama gerekir |

**Öneri: C, kaydetmeden önce onay ile birlikte (A'nın onayı).** Gerekçe: 24 saatin ürün gerekçesi yoktur; sayaç ek karmaşıklık ve hata yüzeyi getirir. Tek seviyeli geri alma çoğu durumu karşılar. Kapsam: program (`plan.program`) geri alınır. Set kayıtları (antrenman geçmişi) geri alma kapsamına alınmamalıdır; bu veri kaybını önler. Kod bu kapsamı doğrulamadı. `sync.ts` plan alanını taşıyor; senkron ayrıntısı kontrol edilmedi.

**Maliyet:** OTA. Yeni native paket yok.

**Risk:** C'de uygulama kapanıp açılınca geri alma verisi kaybolabilir (kalıcılık gerekir). A'da kullanıcı yanlış kaydı kurtaramaz. B'de sayaç hatası ve sync çakışması olasılığı artar.

**Ölçüt:** Geri alma kullanım oranı; kaydetme sonrası "yanlışlıkla kaydettim" geri bildirimi.

**Kanıt düzeyi:** Düşük. Kodda geri alma yok; öneri yalnızca tasarım ve yapı üzerinden.

## Kapsam dışı not

`spor-C-bildirim.html` (kilit ekranı dinlenme kartı ve Live Activity) native bildirim gerektirir ve mağaza sürümü ister. Bu rapor kapsamında değil.

## İnsan kararı gerekenler

1. **Hedef listesi ve sport hedef alanı** (ürün): hedef `settings.goal` ile ayrılmalı. "Kas ve güç", "dayanıklılık", "genel sağlık", "sadece hareket" için §4 karşılığı (antrenör).
2. **Serbest spor yerleşimi ve tek ekran mı, adım izi mi** (ürün).
3. **Gün → program eşlemesi, 1 ve 7 gün, 5–6 gün etiketi** (antrenör).
4. **Hacim tablosu ve §5 bağlantısı** (antrenör).
5. **Düzey eşlemesi**, özellikle "birkaç aydır düzenli" → intermediate, §1 ile çelişiyor (antrenör).
6. **Varsayılan yer (gym seçili mi), varsayılan gün ve stil** (ürün; tasarım ile kod uyumu).
7. **Kalori gösterimi açılacak mı, MET değerleri, "tahmini" metni, kilo varsayımı** (diyetisyen ve ürün).
8. **Aktivite kaydının nereye yazılacağı** (veri modeli).
9. **Geri alma seçeneği ve kapsamı** (ürün).
10. **Dinlenme varsayılanı 60 sn ve titreşim** (spor alanı onayı; zaten açık).

Yeni native paket gerektiren öneri bu raporda yok. Beş fikrin hepsi OTA ile gidebilir; yalnızca yeni ayar alanı eklenirse eski sürümlerle uyum (varsayılan okuma) doğrulanmalıdır.

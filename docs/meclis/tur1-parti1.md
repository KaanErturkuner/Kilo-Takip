# Tur 1 — Parti 1: Sadelik ve güven (açılış savunması)

Tarih: 2026-11-05. Kapsam: yalnızca kod okuma. Uygulama koduna dokunulmadı.

## Kanıt sınırı

- Okunan dosyalar: `HomeScreen.tsx` (ana bölümler), `DietScreen.tsx` (boş ve dolu durum, öğün satırı), `DietSetupScreen.tsx` (ilk ekran, öğün seçimi, kaydetme), `SportScreen.tsx` (üst bölüm, mozaik, liste), `SportSetupScreen.tsx` (adımlar, özet, sakatlık), `ProgramEditorScreen.tsx` (uyarılar, alan etiketleri), `WeightScreen.tsx` (tamamı), `MenuScreen.tsx` (tamamı), `Mini.tsx` (sohbet sayfası ve sağlayıcı yolu), `src/mini.ts`, `App.tsx` (sekmeler, tur, Mini yerleşimi), `src/tour.tsx` (başlangıç).
- Okunmayan: Diyet kurulumunun önizleme ve düzenleyici kısmı, Spor özet ve önizleme ayrıntısı, `markTodayDone` gövdesi, Mini eylem uygulayıcısının tamamı, `src/tour.tsx` adım mantığının tamamı.
- Cihaz, emülatör ve kullanıcı testi yapılmadı. `CLAUDE.md` gereği klavye davranışı web önizlemesinde doğrulanamaz.
- Mini'nin sunucu tarafı (`functions/mini`) dağıtılmış mı, bu depodan doğrulanamadı.
- Puanlar ve yorumlar kod okumaya ve metin dosyalarına dayanır. Kullanıcı davranışı ölçülmemiştir.

## 1. Partinin temel önermesi

1. **Her iş için tek giriş noktası.** Plan ekleme Spor ekranında üç yerden açılıyor (`SportScreen.tsx:403`, `:431`, `:468`); antrenman başlatma iki yerden (`:251`, `:452`); menüyü yeniden kurma iki yerden (`DietScreen.tsx:744-762`, `MenuScreen.tsx:94-106`). Her işte bir düğme kalsın.
2. **Kurulum akışı tek biçimde olsun.** Spor kurulumu adım adım ve her adımda tek karar (`SportSetupScreen.tsx:49`, `:83`, `:417-419`). Diyet kurulumu ise 1229 satırlık tek sayfa, adım göstergesi yok (`DietSetupScreen.tsx:440-530`). Diyet ilk ekranda kalori ve üç makro rakamını birden gösterir.
3. **Üzerine yazmadan önce sor.** Spor kaydında mevcut program varsa onay açılıyor (`SportSetupScreen.tsx:320-325`). Diyet kaydında mevcut menü onaysız değişiyor (`DietSetupScreen.tsx:304-317`, `:414-416`, `:920`). Bu, kullanıcının en çok korktuğu hata.
4. **Dili sadeleştir.** "RPE", "Tahmini kalori", "Plan", "Salon modu", "Yaptım ✓" gibi terimler açıklamasız (`sport.ts` anahtarları: `sport.editor.rpeLabel`, `sport.editor.kcalLabel`, `sport.gymMode`, `sport.didIt`). Yeni başlayan kullanıcı bunları tahmin etmek zorunda kalır.
5. **Mini'yi yardımcı bir kapı yap, sihirli kutu değil.** Boş durumda üç dört örnek cümle, bağlı değilken "şu an eylem yapamıyorum" demesi ve gizleme seçeneği.

## 2. Ana ekranlar

### Ana ekran (`HomeScreen.tsx`)

- **Kısa değerlendirme:** Günün özeti tek kaydırmada. Ama yedi bölüm alt alta: adım kartı (534), hafta şeridi (472), bugün halkaları (536-569), kilo kartı (573-604), sıradaki öğün ve fotoğraf (608-657), program listesi (660-800), gidişat grafiği (803-826). İlk bakışta ne yapılacağı belli değil.
- **En iyi nokta:** "Sıradaki öğün" kartında tek dokunuşla "Ye" (`:620-627`). Liste satırında da aynı (`:769-775`).
- **En kötü nokta:** Bekleyen öğünde "Atladım" yalnızca Diyet ekranında (`:770` yorumu, `:729-731`). Ana ekranda bunu arayan kullanıcı yanlış yere gider.
- **İkinci sorun:** Halka merkezleri boş (`:546-547`). Değerler yalnızca kenardaki satırlarda. Renk ve yazı birlikte taşınmıyor.

### Diyet (`DietScreen.tsx`, `DietSetupScreen.tsx`)

- **Boş durum (`DietScreen.tsx:421-505`):** Açık bir "Menü oluştur" çağrısı var. Makro kutuları sıfırla başlıyor. Yeni kullanıcı için iyi.
- **Dolu durum:** Haftanın günleri (`:554-603`), takvim (`:605-616`), kalan kalori tek sayı ve bant (`:641-685`), öğün listesi "Yedim / Atladım" (`:934-966`), işaretli öğüne dokununca geri alma (`:865`). Güçlü taraf: "kalan kalori" tek bakışta okunuyor.
- **En kötü nokta:** Dört eylem düğmesi alt alta (`:704-741`): "Öğün ekle", "Fotoğrafla ekle", "Bu güne özel değişiklik", "Haftalık menü düzenle". Ayrım yardım metninde (`:742`). Ekranın altında ayrıca yeniden kurma kartı (`:744-762`) ve katlı bölüm (`:768`).
- **Kurulum:** Ana sorun ilk ekran. Kalori ve üç makro alanı hemen görünüyor (`DietSetupScreen.tsx:454-520`). Yeni kullanıcı ne yazacağını bilmez. 1000 kcal altında "Emin misin?" penceresi var (`:58`, `:345-353`, `:978-1003`), engel yok. Bu iyi bir koruma; ancak eşik kararı diyetisyen teyidi bekliyor (`knowledge/beslenme.md` §3 taban 1200 kcal diyor).
- **Öğün sayısı 1–2 seçilirse:** Üretim durur, ekran sessizce "Elle kur" kartına döner (`:601-615`, `:608-611`). Akış değiştiği halde ekranda adım sayacı yok.

### Spor (`SportScreen.tsx`, `SportSetupScreen.tsx`, `ProgramEditorScreen.tsx`)

- **Kısa değerlendirme:** Haftalık hedef ve seri en üstte, plan yoksa açık boş durum (`:476-487`). Ama dokuz kutucuk ve beş giriş noktası var.
- **En iyi nokta:** Program düzenleyicide eksikler kaydetmeden önce gösteriliyor (`ProgramEditorScreen.tsx:453-467`). "Tamamlanmadan program kaydedilmez" metni açık (`sport.ts` `sport.editor.gapCard`). Silme (`SportScreen.tsx:215-216`) ve son gün silme (`ProgramEditorScreen.tsx:234`) onaylı.
- **En kötü nokta:**
  - Giriş yolları: "Salon modu" (`:251`), "Salonda başla" (`:452`), "+ Plan" (`:403`), "+ Plan ekle" üç kez (`:431`, `:468`, `:486`).
  - "Yaptım ✓" (`:413-414`) bugünün bekleyen planlarını toplu işaretliyor. Onay yok; etiket sayıyı söylüyor ama geri alma akışını okumadım.
  - Kurulumda ekipman başta boş (`SportSetupScreen.tsx:121-122`), ilerlemek için seçmek gerekiyor ve hata yalnızca ilerleme anında görünüyor (`:585-588`).
  - Sakatlık metni varsa "Özet" ilk basışta yalnızca inceleme yapıyor, ikinci basış gerekiyor (`:266-273`, `:583`). Sakatlık kartı "Ayrıntılar" içinde kapalı (`:564-578`). Kullanıcı kartı kapatmışsa basış sessiz kalır.
  - Editörde "RPE" ve "Tahmini kalori" alanları (`ProgramEditorScreen.tsx:641-664`) açıklamasız; "Zorunlu değil" notu var, ama ne işe yaradıkları yok.

### Kilo (`WeightScreen.tsx`)

- **Kısa değerlendirme:** Tek sayfa, net sıra: son kayıt, giriş, grafik, hatırlatma, hedef. Ana ekranın kilo kartından açılıyor.
- **En iyi nokta:** Doğrulama 20–400 kg aralığında (`:60`). Geçersiz değerde "Kilo gir" düğmesi kapalı (`:117`, `:153`). Ondalıklı klavye ve bitti çubuğu var (`:120`, `:143`).
- **En kötü nokta:** Giriş alanının yer tutucusu son kilo (`:142`). Dolu gibi görünebilir; kullanıcı yanlışlıkla aynı değeri kaydedebilir. Kilo ekranı sekme değil, yalnızca ana ekrandan açılıyor. Yeni kullanıcı bulamayabilir; ama ana ekrandaki kart net.

### Menü (`MenuScreen.tsx`)

- **Kısa değerlendirme:** Menü yoksa tek "Menü oluştur" kartı (`:109-128`). Varsa düzenleme ve yeniden kurma. Altta yedi kutu: veri, alışveriş, tarifler, yemek fotoğrafı, başarılar, bildirimler, ayarlar.
- **En kötü nokta:** "Yemek fotoğrafı" kutusu terazi simgesi kullanıyor (`:38`, `IconScale`). Kilo kartıyla aynı simge. Yanlış beklenti yaratır.
- **En kötü nokta 2:** "Menüyü yeniden kur" (`:97`) onaysız üzerine yazar (bkz. madde 3 yukarıda).

## 3. Mini: yeni başlayan kullanıcı nasıl kullanır?

- **Görünüm:** Mini her ekranın üstünde yüzen bir top (`App.tsx:270`). Kısa dokunuş sohbeti açar (`Mini.tsx:64-66`), sürükleme kenara yapışır. Gizleme ayarı yok (kodda arandı, bulunamadı).
- **Tanıtım:** Tur ilk açılışta bir kez otomatik başlıyor (`App.tsx:214`, `tour.tsx:351-356`). Sonrası için Ayarlar'da düğme var (`SettingsScreen.tsx:339-342`). Tur metinleri iyi: Ana ekran, Diyet, Spor, Menü.
- **Sohbet açılışı:** Karşılama "Merhaba, ben Mini. Nasıl yardımcı olabilirim?" (`locales/mini.ts:12`). Alan yer tutucusu "Ne yapmak istiyorsun?" (`:19`). Örnek cümle yok. Yeni kullanıcı ne yazacağını bilemez.
- **Hızlı cevaplar:** Mini soru sorarsa seçenek düğmeleri çıkıyor (`Mini.tsx:1454-1468`). İyi bir yardım, ama yalnızca model soru sorarsa çalışıyor.
- **Bağlantı durumu:** Sağlayıcı sunucu işlevi çağırıyor (`src/mini.ts:285-332`). İşlev kurulu değilse "Henüz bir yapay zekâya bağlı değilim" yazılır (`Mini.tsx:1386-1395`, `locales/mini.ts:52`). Yer tutucu yalnızca isteği "anladığını" söyler ve eylem yapmaz (`src/mini.ts:257-272`). Yeni kullanıcı için bu, "kaydedildi sandım ama kaydolmadı" riski doğurur.
- **Eylem güvenliği (iyi):** Modelden gelen eylemler uygulanmadan önce tek tek doğrulanıyor (`Mini.tsx:1124-1138`). Bu, güvenin teknik temeli.
- **Eğlence katmanı:** Sallayınca baş dönüyor ve pizza çıkıyor (`Mini.tsx:400-420`). Yanlışlıkla sallamada dikkat dağıtır. Kapatma yolu yok.
- **Sonuç:** Yönlendirme yetersiz. Tur bir kez yapılıyor; sohbet açılışında örnek yok; bağlı değilken kullanıcıya ne yapabileceği söylenmiyor.

## 4. Kullanıcıyı bağlama: sağlıklı güven nasıl kurulur?

Bu partinin bağlılık yolu bağımlılık değil, anlaşılırlık ve az hatadır:

- **Az karar, açık varsayılan.** Her kurulum adımında tek soru, en fazla beş seçenek. Varsayılanlar gösterilir (Spor kurulumunda ekipman boş bırakılıyor; bilinçli bir seçim, ama başa yük bindiriyor).
- **Geri alınabilir işlem.** "Yedim / Atladım" geri alınabiliyor (`DietScreen.tsx:865`). Her yeni kayıt geri alma beklemeli.
- **Onay ve açıklama.** Üzerine yazmada onay, eksikte açık uyarı, 1000 kcal altında "Emin misin?". Sağlıklı güven, kullanıcının neyin ne zaman değiştiğini bilmesiyle gelir.
- **Mini'de açık sınır.** Mini'nin yapamadığını söylemesi, uydurmaktan iyidir (`src/mini.ts:253-256` zaten böyle tasarlanmış).
- **Karşı uç:** Seri ve rozet (`SportScreen.tsx:397-400`) yalnızca nötr bir ölçü olmalı. Kaybetme korkusu ya da suçluluk dili kullanılmamalı. Mevcut metinlerde bu dili bulmadım, ama seri vurgusunu sadeleştirmek kazanç.

## 5. Riskler ve zayıf noktalar (dürüst)

1. **Sadelik bilgili kullanıcıyı yavaşlatabilir.** Parti 2'nin kaygısı haklı: veri ve doğruluk ayrıntısı azalırsa ileri kullanıcı rakamı arar. Bizim önerimiz rakamı silmek değil, ilk ekrandan kaldırıp ayrıntıya taşımak.
2. **Kalori alt sınırı sağlık sınırı.** 1000 kcal altı engelsiz kabul ediliyor (`DietSetupScreen.tsx:58`, `:345-353`). Tasarım eşiği 1000, `knowledge/beslenme.md` 1200 diyor. Diyetisyen kararı bekliyor. Yeme bozukluğu riski taşıyan kullanım bu partinin önerisiyle de azalmalı, ama "rakamı gizle" tek başına yeterli değil; bu bir sağlık konusudur ve işaretlenmeli.
3. **Mini'nin gerçek durumu bilinmiyor.** Sunucu işlevi dağıtılmışsa yardımcı davranış farklı olur. Bu savunma kod okumaya dayanır.
4. **Kanıt sınırı.** Okunmayan ayrıntılar var (bkz. kanıt sınırı). Puanlar buna göre yumuşak.
5. **Tutarlılık riski.** Spor'un adım modeli Diyet'e uygulanırsa iki kurulum arasında ilk büyük değişiklik maliyeti doğar. Bu bakım yükü sayılmalı.
6. **Parti 3 ile çakışma.** Merak ve geçiş kaygısı sadelikle çatışabilir. Bilerek düşük tutuyoruz, bunu açıkça kabul ediyoruz.

## 6. Öz puan (Parti 1 yönü, uygulanırsa)

1 = çok zayıf, 5 = çok iyi.

| Başlık | Puan | Gerekçe |
|---|---|---|
| 1. Ne kadar kullanışlı? | 4 | Günlük iş (öğün, su, kilo) hızlanır; bilgili kullanıcı için derinlik azalır. |
| 2. Ne kadar kullanıcı dostu? | 4 | Tek giriş, tek karar, açık varsayılan. Jargon temizlenirse 5. |
| 3. Sağlıklı bağlılık | 3 | Güven ve az hata bağlılığı artırır; ama kullanma sebebini derinleştirmez. Kasıtlı olarak nötr. |
| 4. Görev tamamlama ve doğruluk | 4 | Onay ve doğrulamalar korunursa. Üzerine yazma onayı eklenmezse 2. |
| 5. Mini: kullanım ve verim | 3 | Tur ve seçenek düğmeleri var; örnek ve bağlı değilken açık sınır eksik. |
| 6. Geçiş ve merak (yeni nesil) | 2 | Sadelik merakı azaltır. Bu bilerek kabul edilen bir bedel. |
| 7. Diğer (güven, erişilebilirlik, bakım) | 4 | Erişilebilirlik etiketleri yaygın; klavye bitti çubuğu var. Akış sayısı azaldıkça bakım düşer. |

Toplam: 24 / 35.

## Üç öncelikli öneri

1. Plan ekle, menü kur ve salon modu için tek giriş; üzerine yazmada her yerde onay (Diyet kaydına onay eklenmesi).
2. Diyet kurulumunu Spor'un adım modeline getir; ilk ekranda rakam yerine hedef onayı.
3. Mini'de örnek cümleler, bağlı değilken eylem yapamadığının açık söylenmesi ve gizleme seçeneği.

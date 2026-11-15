# Ücret Kurulu — Faz 1: Ödeme anları ve kullanıcı akışı

Durum: yalnızca tasarım. Kod, `package.json` ve App Store Connect değişmedi. Köşeli parantezli değerler (`[...]`) karar bekliyor.

## 0. Temel ilkeler

- **Çekirdek ücretsiz:** kilo, su, öğün, antrenman, adım, geçmiş ve kayıt. Ücretli katman yalnızca sunucu maliyeti olan AI özellikleridir.
- **Veri kilitlenmez.** Abonelik biterse kayıtlar olduğu gibi kalır; yalnızca yeni AI kullanımı durur.
- **Satılmayan özelliğe paywall yok.** Mini'nin model bağlantısı şu an kapalı (`OfflineProvider`).
- **Paywall kullanıcının eylemiyle açılır:** ücretli bir düğmeye dokunmak ya da Ayarlar. Açılışta veya bildirimle açılmaz. Tek istisna: deneme bitiş şeridi.

## 1. Ödeme anları

### Anı 1: İlk açılış
- Tetikleyici: yok. Onboarding'de fiyat geçmez.
- Ekran: yok. Ayarlar'daki "Abonelik" satırı yeterli.

### Anı 2: İlk Mini kullanımı
- Tetikleyici: yok. Gün raporu ve yerel yanıtlar ücretsiz.
- Model bağlandığında ücretli yanıtlar, Anı 3'teki kota kuralına tabi olur.

### Anı 3: Fotoğraf kotası bitti (ana dönüşüm anı)
- Tetikleyici: "Fotoğrafla ekle" dokunuşu. İki giriş noktası var: `HomeScreen.tsx` (hızlı öğün kutusu) ve `DietScreen.tsx` (`onOpenPhoto`). Kota, kamera açılmadan **önce** kontrol edilir. `FoodPhotoScreen.run()` içindeki sunucu kontrolü yalnızca yedektir.
- Kota doluysa kamera açılmaz, rıza sorulmaz, fotoğraf gönderilmez.
- TR: "Bu dönemki fotoğraf tahmin hakkın doldu. Yenilenme: [tarih]. Öğünlerini elle eklemeye devam edebilirsin."
- EN: "You've used this period's photo estimates. They renew on [date]. You can keep adding meals by hand."

### Anı 4: Deneme bitti
- Tetikleyici: deneme süresi bittiğinde, ilk açılışta bir kez. Sheet değil; kapatılabilir bir şerit (yeni bileşen).
- TR: "Deneme süren bitti. Ücretli özellikler kapandı; kayıtların olduğu gibi duruyor."
- EN: "Your trial has ended. Paid features are off, and your records are unchanged."
- Şerit kapatılırsa bir daha şerit çıkmaz. Anı 3 ve Ayarlar yolu açık kalır.

### Anı 5: Ayarlar
- Tetikleyici: kullanıcı açar. Satır: "Abonelik: Ücretsiz" veya "[Plan] · yenileme [tarih]".
- Abonelik varsa: "Aboneliği yönet" (App Store ekranı) ve "Satın alımı geri yükle".

### Paywall ekranı (yeni; tüm anılarda ortak)

Sıra: fayda önce, fiyat sonra.

1. **Durum başlığı:** anıya göre yukarıdaki metin.
2. **Ücretsiz kalanlar:** "Öğün, su, kilo ve antrenman kaydın ücretsiz kalır."
3. **Ücretli olanlar:** somut ve ölçülebilir. Örnek: "Bu dönem [N] fotoğraf tahmini." Belirsiz vaat yok.
4. **Planlar:** yıllık ve aylık yan yana. Yıllık seçili gelir. Seçim işaret ve "Seçili" metniyle de belli olur, yalnızca renkle değil. Yıllıkta aylık eşdeğer yazılır: "[₺X] / yıl (aylık yaklaşık [₺Y])". Deneme varsa: "[N] gün ücretsiz, sonra [fiyat]".
   - Yıllık varsayılanı gerekçesi: aylık maliyeti düşük. Aylık seçenek aynı boyutta ve aynı görünürlükte kalır.
5. **Ana düğme:** "[Planı başlat]" / "Start [plan]".
6. **Eşit ağırlıklı iki ikincil seçenek:** "Şimdi değil" ve "Ücretsiz devam et". Aynı genişlik, aynı çizgili stil, aynı yazı boyutu. Yan yana; dar ekranda alt alta, ikisi de tam genişlik.
   - "Şimdi değil": ekran kapanır, aynı tetikleyici 7 gün sorulmaz.
   - "Ücretsiz devam et": ekran kapanır, eylem yapılmaz, ana akışa dönülür. Bu tetikleyici bir daha sorulmaz; Ayarlar'dan açılabilir.
7. **Alt bağlantılar:** "Satın alımı geri yükle", "Kullanım koşulları", "Gizlilik". Fiyat, süre, otomatik yenileme ve iptal bilgisi (Apple 3.1.2) bu ekranda kalıcı olarak görünür.

**Yasak ifadeler:** "son fırsat", "bugün", "kaçırıyorsun", "bırakma", "hedefine ulaşamazsın", sahte geri sayım, kanıtsız indirim, sonuç vaadi ("kilo verdirir", "garantili").

### Geri yükleme ve iptal
- **Geri yükleme:** paywall ve Ayarlar'da. Başarı: "Aboneliğin geri yüklendi." Yoksa: "Bu Apple Kimliği ile etkin abonelik bulunamadı." Ağ hatası: "App Store'a şu an ulaşılamadı. Tekrar dene." Geri yükleme hatası paywall'ı yeniden açmaz.
- **İptal:** uygulama kendi içinde iptal yapmaz. Ayarlar'daki "Aboneliği yönet" App Store'a gider. Metin: "İptal, dönem sonuna kadar kullanımı sürdürür."

## 2. Asla ödeme duvarının arkasında olmayanlar

- Sağlık kaydı: kilo, ölçü, öğün, su ve antrenman girişi ve görüntülenmesi. Laboratuvar sonucunu elle girmek ve görmek de ücretsiz (AI analizi ayrı karar, bkz. §6).
- Güvenlik bilgisi ve sakatlık filtresi (`knowledge/safety.md` trafik ışığı).
- Apple Sağlık'tan adım okuma, bildirim izni, widget.
- Mevcut verinin dışa aktarımı ve hesap silme.
- Rıza, gizlilik, geri yükleme, iptal yolu, hata mesajları, destek, onboarding, Ayarlar.

## 3. Rıza ve paywall sırası

1. Kota kontrolü rıza sorulmadan önce yapılır. Kota doluysa yalnızca paywall açılır; veri gönderilmediği için rıza sorulmaz.
2. Kota varsa ve rıza yoksa `ensureAiConsent` (native Alert) gösterilir. Bu, veri gönderilmeden önceki yasal kapıdır.
3. Rıza reddedilirse paywall açılmaz; yalnızca "rıza verilmedi" mesajı görünür.
4. Paywall ve Alert aynı anda açılmaz. Alert kapandıktan sonra paywall gelir.
5. Rıza metni satış dili taşımaz.
6. Rıza özellik bazında saklanır. Laboratuvar analizi için ayrı rıza gerekir.

## 4. Erişilebilirlik (VoiceOver)

- Odak sırası: başlık, fayda listesi, planlar, ana düğme, iki ikincil seçenek, alt bağlantılar.
- Plan kartı tek etiket: "Yıllık, [fiyat], seçili".
- Dokunma alanı en az 44 pt. Düğmeler 46 pt (mevcut `btn` ölçüsüyle aynı).
- Ekran `accessibilityViewIsModal` ile modal olarak duyurulur; "Şimdi değil" kapatma yolu olarak etiketlenir.
- Hareket azaltma açıksa paywall animasyonsuz açılır.
- Yazı Dynamic Type ile büyür; düğme metni kırpılmaz.
- Ücretli/ücretsiz ve seçim bilgisi metinle verilir, yalnızca renkle değil.

## 5. Önkoşullar (Faz 2'den önce)

- Satın alma için yerel modül gerekir. `CLAUDE.md` gereği bu paket yeni native build ister; OTA ile gönderilemez. Önce modül native build ile çıkar, paywall bayrakla kapalı kalır, sonra OTA ile açılır.
- Hak ve kota sunucuda doğrulanır (Supabase). Çevrimdışıyken son doğrulanmış hak kısa süre geçerli sayılır; kullanıcı çevrimdışı diye kilitlenmez.
- Kota sayısı ve dönemi kodda yok; tanımlanmalı.

## 6. Açık kararlar

1. Ücretsiz deneme var mı, kaç gün?
2. Fiyatlar ve ürün adı.
3. Hangi AI özellikleri ücretli: fotoğraf, Mini, laboratuvar analizi? Laboratuvar analizi `karar.md` açık karar 1 ile birlikte ele alınmalı. Ücretli olması sağlık kaydını ücretli yapmaz; yalnızca AI yorumunu etkiler.
4. Fotoğraf kotası: N ve dönem.
5. Yıllık varsayılanı onaylanacak mı?

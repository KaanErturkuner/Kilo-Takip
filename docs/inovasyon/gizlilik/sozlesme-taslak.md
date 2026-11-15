# Kilo Takip: Sözleşme, Aydınlatma Metni ve Açık Rıza Taslağı

> **Hukuk uzmanı incelemesi gerekir.** Bu taslak hukukçu olmayan ekip tarafından, kod incelemesine dayanarak hazırlandı. Kullanıcıya gösterilmeden önce KVKK konusunda yetkili bir avukat tarafından gözden geçirilmeli. Köşeli parantez içindeki ve **[DOĞRULANACAK]** işaretli alanlar kapatılmadan metin yayımlanmamalı.

Taslak v0.1 · 6 Kasım 2026 · Durum: taslak

---

## Bölüm 1: Kişisel Verilerin İşlenmesi Sözleşmesi

### 1. Taraflar

- **Veri sorumlusu:** [VERİ SORUMLUSU ADI — doldurulacak], [ADRES — doldurulacak]. İletişim ve KVKK başvuruları: kaan.erturkuner.00@gmail.com **[DOĞRULANACAK: başvuru kanalı; KEP veya posta adresi gerekiyorsa eklenecek]**.
- **Kullanıcı:** Kilo Takip uygulamasına kayıt olan ve uygulamayı kullanan kişi.

### 2. Sözleşmenin konusu

Bu sözleşme, Kilo Takip'in kilo, beslenme, antrenman, su ve hedef takibi hizmetini sunabilmesi için kullanıcının kişisel verilerinin hangi amaçla, hangi yöntemle ve hangi taraflara aktarılarak işleneceğini düzenler.

### 3. Veri kategorileri

- **Hesap bilgileri:** e-posta adresi ve şifre. Şifre kimlik doğrulama hizmetinde (Supabase Auth) korunur.
- **Takip kayıtları:** kilo, öğün, antrenman, su ve hedef kayıtları. **[DOĞRULANACAK: hedef hesabında kullanılan profil alanlarının tam listesi, ör. boy, yaş, cinsiyet]**
- **Yemek fotoğrafları** ve fotoğraftan çıkan besin tahminleri.
- **Laboratuvar sonucu dosyaları:** kullanıcının yüklediği belgeler.
- **Mini asistan mesajları** ve asistana iletilen bağlam bilgileri.
- **Adım sayısı:** Apple Sağlık veya Health Connect'ten yalnızca okunur. **[DOĞRULANACAK: adım verisinin bulut yedeğine girip girmediği]**

Kilo, öğün, antrenman ve su kayıtları, laboratuvar sonuçları ve fotoğraflar sağlıkla ilgili olduğu için KVKK m.6 kapsamında değerlendirilir. **[Hukuk uzmanı doğrulayacak]**

### 4. İşleme amaçları

a) Hesap açma, giriş ve hesabın yönetimi
b) Kayıtların cihaz ile hesaba bağlı bulut yedeği arasında eşitlenmesi
c) Grafik, özet ve önerilerin gösterilmesi
d) Yemek fotoğrafından besin tahmini yapılması (kullanıcı kaydı onaylar)
e) Laboratuvar dosyasının analizi (kullanıcı başlatır)
f) Mini asistanın yanıt üretmesi
g) Adım sayısının uygulama içinde gösterilmesi
h) Hesap silme talebinin yerine getirilmesi

Veriler reklam amacıyla kullanılmaz ve satılmaz. Kişisel veriler yukarıdaki amaçlar dışında kullanılmaz.

### 5. Hukuki sebepler

- Hesap ve temel takip: KVKK m.5/2-c (sözleşmenin kurulması ve ifası).
- Sağlık verisinin bulut yedeği, laboratuvar analizi, fotoğraf tahmini ve Mini yanıtları: KVKK m.6 uyarınca açık rıza (Bölüm 3). Sağlık verisi için m.6/3'teki istisnaların bu uygulamaya uygun olmadığı varsayılarak açık rıza alınır. **[Hukuk uzmanı doğrulayacak]**
- Adım verisinin gösterimi: hangi rıza kapsamında olduğu **[DOĞRULANACAK]**.
- Yurt dışına aktarım: KVKK m.9 uyarınca açık rıza ve **[DOĞRULANACAK: uygun güvence yolu, bkz. madde 7]**.

### 6. Alt işleyiciler ve hizmet sağlayıcılar

- **Supabase:** kimlik doğrulama ve hesaba bağlı bulut yedeği. Sunucu bölgesi: **[DOĞRULANACAK]**.
- **Anthropic (ABD):** yemek fotoğrafı tahmini, laboratuvar dosyası analizi ve Mini yanıtları. Yalnızca kullanıcı bu özellikleri kullandığında.
- **Apple Sağlık / Health Connect:** uygulama bu platformlardan yalnızca okur, bu platformlara veri yazmaz.
- Başka alt işleyici (analitik, hata izleme vb.) yoktur. **[DOĞRULANACAK]**

### 7. Yurt dışına aktarım

Yapay zekâ analizleri için veriler ABD'de bulunan Anthropic'e gönderilir. KVKK m.9 kapsamında aktarım için şu bilgiler **[DOĞRULANACAK]**:

- ABD için Kurul tarafından verilmiş bir yeterlilik kararı olup olmadığı. Bu taslak yeterlilik durumunu varsaymaz.
- Yeterlilik yoksa, Kurul standart sözleşmesinin veya Anthropic ile yapılacak veri işleme sözleşmesinin bu aktarım için uygun olup olmadığı.
- Bu aktarım için ayrıca açık rıza alınır (Bölüm 3, onay ii).

Supabase sunucu bölgesi Türkiye dışındaysa bu madde ve Bölüm 2 güncellenir.

### 8. Saklama ve silme

- **Bulut verisi:** Hesap silindiğinde hesaba bağlı kayıtlar (`app_data`) ve hesabın kendisi silinir. Silme sunucu tarafında yapılır.
- **Telefondaki kopya:** Hesap silme, telefondaki kayıtları ve laboratuvar dosyalarını da siler.
- **Uygulamayı silmek** tek başına bulut verisini silmez. Önce hesap silinmelidir.
- **Silme yöntemi:** Uygulama ayarlarında "Hesabı sil". Şifre ve onay ifadesi istenir. İşlem geri alınamaz.
- **Anthropic tarafı:** Uygulama bu isteklerdeki verileri ayrıca saklamaz. Anthropic'in saklama süresi kendi politikasına tabidir. **[DOĞRULANACAK: API saklama ayarları ve veri kullanım koşulları]**
- **Diğer süreler:** Hesap açık olduğu sürece kayıtlar tutulur. **[DOĞRULANACAK: hareketsiz hesap süresi, sunucu log saklama süresi]**

### 9. Yükümlülükler

**Veri sorumlusu:**
- Kişisel verileri hukuka, dürüstlük kuralına ve amaçla sınırlı olarak işlemek.
- Uygun teknik ve idari tedbirleri almak: kimlik doğrulama, kullanıcıya özel erişim kuralları, şifreli bağlantı **[DOĞRULANACAK]**.
- Kullanıcının başvurularını KVKK m.13 uyarınca en geç 30 gün içinde yanıtlamak.
- Veri ihlali olursa KVKK m.12 uyarınca Kurul'a ve ilgili kişilere bildirimde bulunmak. **[Hukuk uzmanı doğrulayacak]**

**Kullanıcı:**
- Bilgilerini doğru girmek.
- Yalnızca kendisine ait veya sorumluluğunu taşıdığı belgeleri yüklemek.
- Hesap şifresini gizli tutmak.

### 10. Tıbbi cihaz değildir

Kilo Takip tıbbi bir cihaz değildir. Hastalık tanısı koymaz, tedavi, ilaç, doz veya diyet tedavisi önermez, sağlık tavsiyesi vermez. Laboratuvar analizleri, fotoğraf tahminleri ve Mini yanıtları yalnızca genel bilgilendirme amaçlıdır. Bu çıktılara dayanarak hekim yerine geçecek bir karar almayın. Sağlığınızla ilgili soru veya belirtileriniz için hekiminize başvurun.

### 11. Kullanıcı hakları (KVKK m.11)

Kullanıcı; verilerinin işlenip işlenmediğini öğrenme, işlenmişse bilgi isteme, amaca uygun kullanılıp kullanılmadığını öğrenme, aktarıldığı kişileri bilme, eksik veya yanlış verinin düzeltilmesini isteme, KVKK m.7 koşullarında silinmesini veya yok edilmesini isteme, bu işlemlerin aktarılan kişilere bildirilmesini isteme, otomatik sistemlerle analiz sonucuna itiraz etme ve zararın giderilmesini talep etme hakkına sahiptir. Başvuru yolu Bölüm 2, madde 8'de yazılıdır. Kullanıcı, ihlal iddiasında Kişisel Verileri Koruma Kurulu'na şikâyette bulunabilir (KVKK m.14).

### 12. Değişiklik ve yürürlük

Bu sözleşme, kullanıcı kayıt sırasında **[DOĞRULANACAK: onay yöntemi]** onayladığında yürürlüğe girer. Önemli değişikliklerde kullanıcıya yeniden bilgi verilir ve onayı alınır. **[DOĞRULANACAK]** Uygulanacak hukuk: Türk hukuku. Yetkili merci: **[hukuk uzmanı doldurur]**.

---

## Bölüm 2: Aydınlatma Metni (Gizlilik Politikası)

> **Kısaca**
> 1. Hesabın ve takip kayıtların cihazında tutulur. Hesabına bağlı yedek olarak Supabase'de saklanır.
> 2. Laboratuvar dosyan telefonda durur. Analiz istediğinde Anthropic'e gönderilir.
> 3. Yemek fotoğrafın ve Mini mesajların, yanıt üretmek için Anthropic'e gider.
> 4. Reklam yok, satış yok. Adım verisini yalnızca okuruz.
> 5. Uygulama tıbbi cihaz değildir ve sağlık tavsiyesi vermez. Hesabını ve verilerini ayarlardan silebilirsin.

### 1. Veri sorumlusu

[VERİ SORUMLUSU ADI], [ADRES]. İletişim: kaan.erturkuner.00@gmail.com.

### 2. Hangi verileri, nasıl topluyoruz

| Veri | Nasıl toplanır | Durum |
|---|---|---|
| E-posta, şifre | Kayıt ve giriş ekranı | Zorunlu |
| Kilo, öğün, antrenman, su, hedef | Sen girersin | Zorunlu (takip için) |
| Yemek fotoğrafı | Sen çekersin veya seçersin | İsteğe bağlı |
| Laboratuvar dosyası | Sen yüklersin | İsteğe bağlı |
| Mini mesajları ve bağlam | Sen yazarsın; bağlam uygulamadan gelir | İsteğe bağlı |
| Adım sayısı | Apple Sağlık / Health Connect'ten okunur, izin verirsen | İsteğe bağlı |

### 3. Neden kullanıyoruz ve hukuki sebep

| Amaç | Veri | Hukuki sebep |
|---|---|---|
| Hesap ve giriş | E-posta, şifre | KVKK m.5/2-c (sözleşme) |
| Takip, grafik, özet, öneriler | Takip kayıtları | KVKK m.5/2-c (sözleşme) |
| Bulut yedeği ve cihazlar arası eşitleme | Takip kayıtları | Açık rıza (Bölüm 3, onay i) |
| Yemek fotoğrafı tahmini | Fotoğraf | Açık rıza (Bölüm 3, onay ii) |
| Laboratuvar analizi | Laboratuvar dosyası | Açık rıza (Bölüm 3, onay ii) |
| Mini yanıtları | Mesajlar, bağlam | Açık rıza (Bölüm 3, onay ii) |
| Adım sayısı gösterimi | Adım sayısı | **[DOĞRULANACAK]** |

Reklam amacıyla kullanım yoktur, satış yoktur.

### 4. Kimlere aktarıyoruz

- **Supabase:** kimlik doğrulama ve bulut yedeği.
- **Anthropic (ABD):** fotoğraf, laboratuvar dosyası, Mini mesajları ve bağlam. Yalnızca sen bu özellikleri kullandığında ve açık rıza verdiğinde.
- Yasal zorunluluk olduğunda yetkili kamu kurum ve kuruluşları. **[Hukuk uzmanı doğrulayacak]**

### 5. Yurt dışına aktarım

Anthropic ABD'dedir. Fotoğraf, laboratuvar dosyası ve Mini mesajları ABD'ye aktarılır ve orada işlenebilir. Oradaki koruma düzeyi Türkiye'den farklı olabilir. Bu aktarım için açık rıza alınır. **[DOĞRULANACAK: aktarım güvencesi, bkz. Bölüm 1, madde 7]**

### 6. Veriler nerede ve ne kadar tutulur

- **Telefonunda:** Kayıtların bir kopyası cihazda durur ve uygulama çevrimdışı da çalışır. Laboratuvar dosyaların yalnızca telefonda saklanır, buluta yüklenmez.
- **Bulutta:** Hesabına bağlı yedek Supabase'de tutulur. Yalnızca sen, kendi girişinle erişebilirsin.
- **Anthropic'te:** Uygulama bu verileri ayrıca saklamaz. Anthropic'in saklama politikası geçerlidir. **[DOĞRULANACAK]**
- **Süre:** Hesabın açık olduğu sürece. Hesabı sildiğinde bulut verin ve telefondaki kopya silinir.

### 7. Sağlık ve analizler hakkında

Uygulama tıbbi cihaz değildir ve sağlık tavsiyesi vermez. Laboratuvar analizleri, fotoğraf tahminleri ve Mini yanıtları genel bilgilendirme amaçlıdır. Bu çıktılara dayanarak doktor yerine geçecek bir karar almayın.

### 8. Haklarınız ve başvuru

KVKK m.11 kapsamında; verilerinizin işlenip işlenmediğini öğrenme, düzeltme, silme, aktarılan kişileri öğrenme, otomatik analiz sonucuna itiraz ve zararın giderilmesini talep etme haklarınız vardır.

- **Başvuru:** kaan.erturkuner.00@gmail.com. Talepler en geç 30 gün içinde yanıtlanır (KVKK m.13). **[DOĞRULANACAK: resmi başvuru kanalı]**
- **Hesap silme:** Uygulama ayarlarında "Hesabı sil". Şifre ve onay gerekir.
- **Rıza geri alma:** İstediğin zaman geri alabilirsin. **[DOĞRULANACAK: uygulama içi yol veya e-posta]**
- **Şikâyet:** Kişisel Verileri Koruma Kurulu'na şikâyet edebilirsin (KVKK m.14).

### 9. İzinler

Kamera, fotoğraf kitaplığı, bildirim ve sağlık verisi izinleri isteğe bağlıdır. İstediğin zaman iPhone veya Android ayarlarından geri alabilirsin. İlgili özellik kapanır, diğerleri çalışmaya devam eder.

### 10. Değişiklikler

Bu metin değişirse bu sayfada güncellenir. Önemli değişikliklerde yeniden onay istenir. **[DOĞRULANACAK]** Son güncelleme: **[tarih]**.

---

## Bölüm 3: Açık Rıza Metni

> Bu metin Aydınlatma Metni'nden (Bölüm 2) sonra gösterilir. Her onay ayrıdır. Kutular **işaretsiz** gelir. Hiçbir onay diğerine bağlı değildir.

Aydınlatma Metni'ni okudum. Aşağıdaki iki onayı ayrı ayrı, özgür irademle veriyorum ya da vermiyorum.

### Onay (i): Bulut yedeği

☐ Kilo, öğün, antrenman, su ve hedef kayıtlarımın, sağlık ve takip verisi olarak, hesabıma bağlı olarak Supabase altyapısında yedeklenmesine ve cihazlarım arasında eşitlenmesine açık rıza veriyorum. **[Supabase bölgesi Türkiye dışındaysa şu cümle eklenir: "Bu verilerin yurt dışında da saklanabileceğini anladım."]**

### Onay (ii): Yapay zekâ analizi ve Anthropic'e aktarım

☐ Laboratuvar sonuç dosyalarımın, yemek fotoğraflarımın, Mini asistana yazdığım mesajların ve bu özellikler için gereken bağlam bilgilerinin, analiz ve yanıt üretmek üzere Anthropic'e (ABD) gönderilmesine ve orada işlenmesine açık rıza veriyorum.

Bilgilendirme:
- Bu veriler Türkiye dışına, ABD'ye aktarılır. Oradaki koruma düzeyi Türkiye'den farklı olabilir.
- Anthropic kendi saklama politikasına tabidir.
- Veriler yalnızca ilgili özelliği kullandığımda gönderilir. Laboratuvar analizini ben başlatırım.
- Çıktılar genel bilgilendirme amaçlıdır. Tıbbi tavsiye değildir.

### Ortak bilgi

**Kabul etmesem de temel takip çalışır; bulut yedeği ve analiz kapalı olur.**

- Onay (i) vermezsen bulut yedeği kapalı kalır. Kayıtların yalnızca bu cihazda tutulur.
- Onay (ii) vermezsen laboratuvar analizi, yemek fotoğrafı tahmini ve Mini yanıtları kapalı kalır.

Onayımı istediğim zaman geri alabilirim. Geri alma, daha önce yapılmış işlemleri geriye dönük etkilemez. Geri aldığımda ilgili veriler işlenmez. **[Bulut yedeği için silme davranışı: DOĞRULANACAK]** Geri alma yolu: **[DOĞRULANACAK]**

Onay tarihi, metin sürümü ve onay durumu kayıt altına alınır. **[DOĞRULANACAK: teknik kayıt yöntemi]**

---

## Ek A: Kaynak notu (koddan doğrulananlar)

- **Hesap silme:** `supabase/functions/delete-account/index.ts` (`app_data` silinir, sonra `auth.admin.deleteUser`). `src/account.ts` (yerel verinin temizlenmesi, `deleteAllLabFiles`). `src/components/DeleteAccountSheet.tsx` (şifre ve onay ifadesi).
- **Bulut şeması ve erişim:** `supabase/schema.sql` (`public.app_data`, satır düzeyi güvenlik: yalnızca kendi verisini okuma, yazma, güncelleme, silme; `auth.users` ile cascade).
- **Eşitleme:** `src/sync.ts`, `src/auth.tsx`, `src/supabase.ts`.
- **Adım verisi:** `src/health.ts` (yalnızca okuma izni: HealthKit `StepCount`, Health Connect `Steps`, `accessType: 'read'`).
- **Yapay zekâ çağrıları:** `supabase/functions/food-photo/index.ts`, `supabase/functions/mini/index.ts`, `supabase/functions/mini-analyze/index.ts` (`https://api.anthropic.com/v1/messages`). İstemci tarafı: `src/foodPhoto.ts`, `src/mini.ts`, `src/miniAnalyze.ts` (`readLabFile`).
- **Mevcut genel metin:** `site/gizlilik.html` (son güncelleme 6 Kasım 2026). Bu taslakla tutarlı olmalı. Sitede rıza ve yurt dışı aktarım bölümü yok, eklenmesi gerekir.
- **Model:** `claude-haiku-5-5` (food-photo ve mini varsayılanı), `claude-sonnet-5-5` (mini-analyze varsayılanı). Ortam değişkeniyle değişebilir. Metne yazılmadı.

Kodda doğrulanmayan, taslakta da iddia edilmeyen konular: Supabase bölgesi, Anthropic API saklama ayarları, analitik veya hata izleme araçlarının olmaması, profil alanlarının tam listesi.

## Ek B: Açık kalan alanlar

1. Veri sorumlusu adı, adres, VERBİS kayıt yükümlülüğü.
2. Başvuru kanalı (e-posta yeterli mi, KEP veya posta adresi gerekir mi).
3. Supabase sunucu bölgesi. Yurt dışıysa Bölüm 1 madde 7 ve rıza (i) metni değişir.
4. Anthropic aktarım güvencesi: ABD için yeterlilik kararı, Kurul standart sözleşmesi veya Anthropic veri işleme sözleşmesi.
5. Anthropic tarafında saklama süresi ve API verilerinin model eğitiminde kullanılmadığına dair koşullar.
6. Uygulamanın, Anthropic'e giden verileri sunucu loglarında saklayıp saklamadığı. Site metni "saklamaz" diyor, bu kodda doğrulanmadı.
7. Adım verisinin `app_data` yedeğine girip girmediği, ve adım gösteriminin hangi rıza kapsamında olduğu.
8. Yemek fotoğraflarının buluta yüklenip yüklenmediği.
9. Laboratuvar dosyasının uygulama içinden tek tek silinip silinemediği (şu an yalnızca hesap silme ile siliniyor gibi görünüyor).
10. Rızanın geri alınma yolu (uygulama içi düğme mi, e-posta mı) ve geri alınca bulut verisinin silinip silinmeyeceği.
11. Hedef hesabında kullanılan profil alanlarının tam listesi (boy, yaş, cinsiyet vb.).
12. Yaş sınırı. Çocuk verisi işlenip işlenmediği.
13. Hareketsiz hesap ve log saklama süreleri.
14. Sözleşmenin onay yöntemi, uygulanacak hukuk, yetkili merci.
15. Hitap biçimi: taslak "siz" kullanıyor. Uygulamanın sesi "sen" ise metinler buna göre çevrilmeli.
16. Onay kaydının teknik olarak nasıl tutulacağı (tarih, metin sürümü).
17. Adım verisi için ayrı açık rıza gerekip gerekmediği.
18. Sitedeki `gizlilik.html` ile bu metnin tek sürüme getirilmesi ve rıza bölümünün siteye eklenmesi.

---

*Bu metin hukuki tavsiye değildir. Yayımlanmadan önce KVKK uzmanı bir avukat tarafından incelenmelidir.*

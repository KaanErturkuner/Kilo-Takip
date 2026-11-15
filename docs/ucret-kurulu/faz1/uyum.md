# Ücret Kurulu - Faz 1: Ödeme ve Reklam Uyum Denetimi

> **Hukuki tavsiye değildir.** Bu belge teknik-uyum ön incelemesidir. Bağlayıcı hukuki görüş için avukat ve KVKK/GDPR uzmanıyla çalışılmalıdır.

Kaynak erişimi: 2026-11-06. Kaynaklar: Apple App Review Guidelines (developer.apple.com/app-store/review/guidelines), Apple subscriptions sayfası, Apple App Store Small Business Program, Google Play abonelik politikası (support.google.com/googleplay/android-developer/answer/9900533). "Doğrulanmadı" ifadesi, kaynakta bulunamayan veya yalnızca ikincil kaynakta geçen bilgiyi gösterir.

## 1. Apple maddeleri

| Madde | Durum | Bulgu |
|---|---|---|
| 2.3 Metadata | Doğrulandı | 2.3.1 özellik ve ürün değişikliklerinin açıkça tanımlanması; 2.3.2 ek satın alma gerektiğinin belirtilmesi; 2.3.1(a) "yanlış fiyat" tanıtımının yasağı. |
| 3.1.1 IAP | Doğrulandı | Abonelik, "in-game currencies" ve içerik kilidi açma için IAP zorunlu. Kendi mekanizmanla kilit açma yasak. "IAP ile satın alınan kredi veya oyun içi para süresi dolmayabilir." Metinde "token" veya "coin" kelimesi yok. |
| 3.1.2 Abonelik | Doğrulandı | 3.1.2(a) abonelik süresi en az 7 gün. 3.1.2(b) aynı şeyin çoklu aboneliğine yanlışlıkla girilmemeli. 3.1.2(c) abone olmadan önce ne alınacağı açıkça anlatılmalı. |
| 3.1.3 Diğer satın alma | Doğrulandı | Uygulama içinde IAP dışı satın almaya yönlendirme yasak; ABD storefront istisnası var. |
| 3.2.2 Yanıltıcı fiyat | **Doğrulanamadı, madde içermiyor** | 3.2.2 fiyat veya aciliyet konusunda kural yok. Kurul raporundaki atıf düzeltilmeli; ilgili kurallar 2.3.1(a) ve 3.1.2(c). |

Apple abonelik sayfasına göre: faturalanacak tutar en belirgin fiyat öğesi olmalı; aylık eşdeğer ve tasarruf ibareleri ikincil konumda kalmalı; yenileme fiyatı yerelleştirilmiş para biriminde gösterilmeli; iptal, sistem arayüzünden yapılabilmeli.

## 2. Model bazlı çatışma tablosu

| Model | Apple çatışması | Google çatışması | Risk |
|---|---|---|---|
| Abonelik | 3.1.2(a), (c); deneme sonrası ücret ve yenileme fiyatı açık olmalı | Deneme süresi, otomatik kayıt ve iptal yolu açıkça belirtilmeli | Yüksek |
| Token/coin | 3.1.1: IAP zorunlu; satın alınan kredi süresiz kalmalı | Toplu kredi abonelik olarak satılamaz, in-app ürün olmalı | Orta-yüksek |
| Reklam | 5.1.2 ATT (önceki kurul raporunda doğrulandı); izni reddeden kullanıcının özellik kaybetmemesi gerekir | Reklam kimliği ve UMP onayı; Data safety beyanı (bilinen politika, bu oturumda doğrulanmadı) | Yüksek (GDPR) |
| Bileşim (abonelik + token + reklam) | Toplam fiyat ve kapsam tek ekranda; her bileşen IAP ile satılmalı | Aynı; ek olarak manipülatif satın alma akışı yasağı | Orta |

## 3. "Ücretsiz deneme" ve "sahte aciliyet"

- **Ücretsiz deneme yasak değildir.** Koşul: süre, deneme sonrası ücret ve iptal yolu açıkça gösterilmeli. Apple sayfası ücretsiz denemenin süresini ve sonraki faturayı sign-up ekranında belirtmeyi şart koşar. Google, deneme süresi, otomatik kayıt ve deneme sonunda iptal yolunu ihlal kapsamında sayar.
- **Sahte aciliyet için Apple'da açık yasak yoktur.** Google "aldatıcı veya manipülatif satın alma deneyimlerine" izin vermez. Gerçek olmayan geri sayım sayaçları, sahte "son fırsat" ifadeleri bu kapsamda değerlendirilebilir.
- AB'de Haksız Ticari Uygulamalar Direktifi (UCPD), Ek I madde 7 (sınırlı süre yanıltması) bilinen bir kuraldır; bu oturumda doğrulanmadı.

## 4. Komisyon ve fiyat hesabı

**Apple** (doğrulandı):
- Standart: abonelikte ilk yıl %30, 1 yıl sonra %15. IAP (token dahil) %30.
- Small Business Program: önceki takvim yılı ve cari yıl toplam geliri en fazla 1 milyon USD (bağlı hesaplar dahil). Oran %15 (IAP ve abonelik). Eşik aşılırsa sonraki satışlarda standart oran.

**Google** (çelişkili, teyit gerekli):
- Abonelik: %15 (yıllık gelirden bağımsız, sayfada doğrulandı).
- Uygulama içi ürün: %15 ilk 1 milyon USD, sonrası %30 (ilk kaynak).
- İkinci kaynak farklı bir yapı (10%+5% faturalama ücreti, 20/25%) gösterdi. Bu iki yapı aynı anda doğru olamaz; Play Console komisyon tablosu kontrol edilmeli.

**Fiyat etkisi** (örnek, net hedef 85 birim):
- Apple standart, abonelik ilk yıl: 85 / 0,70 = brüt 121,43.
- Apple standart, 1 yıl sonrası ve Small Business: 85 / 0,85 = brüt 100.
- Token paketi (IAP, standart): aynı oranlar, ancak yıllık gelir eşiği aşılırsa ayrıca hesaplanır.

## 5. Google Play'de farklar

- Abonelik komisyonu yıl ayrımı yapmaz; Apple'da ilk yıl %30 vs. Google %15 belirgin fark yaratır.
- Deneme ve tanıtım teklifi: Google, sonunda ücretli aboneliğe geçişin ve iptal yolunun açıkça belirtilmesini ister.
- Yıllık planda aylık fiyatın en belirgin fiyat olmasına izin verilmez. Apple'da da aynı ilke geçerlidir.
- Lump-sum kredi, abonelik olarak satılamaz (Google politikası).
- İptal yolu çevrim içi olarak sunulmalı.

## 6. ATT ve GDPR rızası

- **ATT (Apple):** Başka şirketlerin uygulama ve web sitelerinde izleme için ATT izni gerekir (5.1.2(i), önceki kurul raporu). İzni reddedene özellik kapatmak (feature gating) ihlal olarak raporlanmıştır (ikincil kaynak).
- **GDPR/ePrivacy:** ATT tek başına GDPR rızası yerine geçmez. İzlemeden önce açık, özgür, bilgilendirilmiş onay gerekir (GDPR m.4(11), m.7; ePrivacy m.5(3)). Rıza yönetimi (UMP/CMP) ATT'den önce gösterilmeli; sıralama sorunu geliştiricilerce bildirilmiştir (ikincil kaynak).
- **KVKK:** Açık rıza ve aydınlatma yükümlülüğü, bu oturumda doğrulanmadı.
- Sonuç: AB kullanıcısı için reklam SDK'sı, rıza vermeden kişisel izleme yapmamalı; rıza vermeyene kişiselleştirilmemiş reklam sunulmalıdır.

## 7. Bölgesel fiyat gösterimi ve vergi

- **AB KDV:** Apple ve Google, AB/İngiltere satışlarında KDV'yi merchant of record olarak toplar (ikincil kaynaklar, Google'ın yardım sayfasıyla kısmen uyumlu).
- **ABD eyalet satış vergisi:** Eyalete ve içerik türüne göre değişir; geliştirici veya platform satıcı olabilir. Kaynaklar çelişkilidir; vergi danışmanı doğrulaması gerekir.
- **Apple kapsamı:** Vergi toplama kapsamı, geliştirici sözleşmesi Schedule 2 Exhibit B listesine göre belirlenir; bu liste doğrudan kontrol edilmeli.
- **Fiyat gösterimi:** Mağaza fiyatı ile uygulama içi fiyat tutarlı olmalı; vergi dahil/hariç durumu bölge bazında belirtilmeli.

## 8. Açık noktalar

1. Google komisyon tablosu çelişkili; Play Console'dan teyit edilmeli.
2. Kurul raporundaki Apple 3.2.2 atfı düzeltilmeli.
3. 5.1.2 güncel metni ana kaynaktan bu oturumda doğrulanmadı.
4. Apple vergi kapsamı (Schedule 2 Exhibit B) doğrudan kontrol edilmeli.
5. KVKK, UCPD ve Google "in-app product" kuralı bu oturumda web'den doğrulanmadı.

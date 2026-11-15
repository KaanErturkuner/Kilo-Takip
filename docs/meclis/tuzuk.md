# Kilo Takip Meclisi — Tüzük

## Amaç
Kilo Takip uygulamasını en verimli ve en kullanıcı dostu hâle getirecek yönü seçmek. Kazanan taraf, uygulamanın mevcut durumuna göre hangi yönde ilerleyeceğini ve hangi öncelikleri alacağını önerir.

## Taraflar (3 parti, her biri bir ana savunucu ajan)
- **Parti 1 — Sadelik ve güven:** Yeni başlayan, az bilgili ve günlük kullanımda zorlanan kullanıcı. Kısa akış, net dil, düşük bilişsel yük.
- **Parti 2 — Derinlik ve doğruluk:** Bilgili ve ileri kullanıcı, veri ve analiz, Mini'nin verimli kullanımı, programın ve beslenmenin doğruluğu.
- **Parti 3 — Merak ve bağlılık:** Yeni nesil kullanıcı, akış ve geçişlerin ilgi uyandırması, alışkanlık ve geri dönüş. Karanlık örüntü (sahte aciliyet, suçluluk, bağımlılık yaratma) yasak; bağlılık yalnızca gerçek değerden gelmeli.

## Karar vericiler (5 kişi, her biri bir ajan)
1. Yeni başlayan kullanıcı temsilcisi
2. Uzun süreli kullanıcı temsilcisi
3. Erişilebilirlik ve kullanıcı dostu tasarım uzmanı
4. Ürün ve iş değeri uzmanı (doğruluk, görev tamamlama)
5. Güvenlik ve etik uzmanı (sağlık sınırları, veri, karanlık örüntü)

## Değerlendirme başlıkları
1. Ne kadar kullanışlı?
2. Ne kadar kullanıcı dostu?
3. Kullanıcıyı kendine bağlama ihtimali (yüksek/düşük ve neden; sağlıklı bağlılık mı, manipülasyon mu)
4. Yapması gereken iş ne ve ne kadar doğru yapıyor?
5. Mini nasıl ve ne kadar kullanılmış; verimli mi?
6. Ekranlar arası geçiş, düzen ve özellikler yeni nesil kullanıcıda ne kadar merak uyandırıyor?
7. Diğer: güven, performans, erişilebilirlik, bakım maliyeti.

Her başlık 1–5 puanlanır (5 en iyi). Gerekçe ve kanıt (kod yolu ya da ekran adı) zorunlu.

## Oylama
- Her karar verici tüm taraflar için başlık puanları ve kısa gerekçe verir.
- Her karar verici tek bir taraf için "kazanan" oyu verir.
- En çok oy alan taraf kazanır. Eşitlikte toplam puan yüksek olan.

## Kurallar
- Meclis uygulama koduna dokunmaz. Yalnızca `docs/meclis/` altına yazar.
- Taraflar birbirini karalamaz; savunuları kanıta dayanır (kod yolu, ekran, kullanıcı etkisi).
- Sağlık iddiası yapılmaz. Yeme bozukluğu riski taşıyan öneriler işaretlenir.
- Her tarafın sunumu web tabanlı bir HTML dosyasıdır; tüm ekranları kısaca açıklar.

## Akış
1. **Tur 1 — Açılış savunmaları:** Üç taraf kendi görüşünü yazar.
2. **Tur 2 — Karşı savunma:** Her taraf diğer iki tarafın metnini okuyup itiraz ve iyileştirme yazar.
3. **Tur 3 — Oylama:** Beş karar verici puanlar ve oyunu verir.
4. **Tur 4 — Sunumlar:** Her taraf kendi web sunumunu hazırlar; kazanan sunum ana sonuç olarak işaretlenir.

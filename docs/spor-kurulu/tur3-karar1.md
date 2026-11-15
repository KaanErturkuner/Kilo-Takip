# Tur 3 - Karar Verici 1: Yeni başlayan temsilcisi (spor)

Önceki oylar (tur2-karar1/4/5) esas alındı. Sağlık iddiası yok, sayı uydurulmadı.

## Oylar
A1, B3, C1, D1, E1, F1, G1, H1, I1

## Gerekçeler
**A1** - Yalnızca eklemeli enum genişletmesi mevcut davranışı bozmaz; istemci ile sunucu listesi ayrışırsa Mini yeni türleri sessizce düşürür (tur2: madde 11, 17).
Geri alması kolay, riski düşük.

**B3** - Yeni başlayan için en kötü sonuç, kaydettiği antrenmanın başka cihazda ezilip kaybolması; spor kayıtları id'ye göre birleşince bu kapanır.
Tombstone'lu tam birleştirme (B2) şema değişikliği ister; silmeleri yerelde tutmak daha küçük ve güvenli adım.

**C1** - Eşiksiz, puansız, nötr bir soru ve "bırakabilirsin, gerekirse uzmana danış" metni, tur2'de en önemli bulunan "ağrıda bırak yolu yok" boşluğunu kapatır.
Tanı veya trafik ışığı yok; metin uzman onayından geçene dek bu kadar yalın kalmalı.

**D1** - antrenman.md bölüm 7: kısıtın sızması kabul edilemez; aykırı hareketlerin listede görünmesi yeni başlayanı yanlış hareketle karşılaştırır.
Gizleme engelleme değil, listeyi sadeleştirmedir; el bileği gibi tanımsız hareketler uzman onayını beklemeli.

**E1** - Kurulumda kullanıcının vermediği 2000 kcal varsayılanı ve "yağ yakımı" dili yeme bozukluğu riski taşıyor (tur2-karar5, madde 5).
Spor kalorisi yalnızca "tahmin" etiketiyle gösterilmeli; kullanıcıya hedef dayatılmamalı.

**F1** - Çıkışta bekleyen veri sessizce silinirse kullanıcı çalışmasını kaybeder; "bulutta duruyor" metni yanlış olabilir.
Senkron tamamlansın, olmazsa açık uyarı verilsin.

**G1** - Tanınmayan türde sessiz kalmak, kullanıcıya kaydın yapıldığı izlenimi verir (tur2: madde 8, sessiz atlama).
Nötr "Bu türü tanımıyorum" cümlesi güveni korur; kayıt açılmaz, yanlış veri oluşmaz.

**H1** - Ekran kullanıcının verdiği görsel yapıdır; katlanabilir bölümler büyük yerleşim değişikliği ve bakım yükü getirir (tur2-karar4 de ertelenmesini önerdi).
Yoğunluk sorunu sonra, yalnızca "Başla" düğmesi gibi küçük adımlarla ele alınabilir.

**I1** - Preview kanalı yalnızca test içindir; üretimi etkilemeden gerçek cihazda doğrulamaya izin verir.
Üretim yayını bu kararın dışında; ayrı onay ister.

## Notlar
- Uygulama koduna dokunulmadı.
- B3 ve C1 metinleri, antrenör/uzman onayı gelene dek eşik ve sayı içermemeli.

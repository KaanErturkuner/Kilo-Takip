# Spor Kurulu - Tur 3 - Karar Verici 5: Güvenlik ve etik

Bakış: sağlık sınırları, veri bütünlüğü, karanlık örüntü, yeme bozukluğu riski, sakatlık. Sağlık iddiası yok, sayı uydurulmadı. Uygulama koduna dokunulmadı.

## Oylar: A1, B3, C1, D1, E1, F1, G1, H1, I1

## A. A1 - Sunucu Mini tür listesi deploy edilsin
Yalnızca eklemeli enum genişletmesi geri uyumludur; istemci tanıyıp sunucu reddederse kayıt sessiz düşer, güven bozulur.
Sıra: önce sunucu, sonra OTA (eski istemci yeni türü görmez, zarar yok).

## B. B3 - Yalnızca workouts ve gymSessions id'ye göre birleştirilsin
Son yazan kazanır, çevrimdışı seansı kalıcı siliyor; en değerli veri spor kaydı, onu korumak en küçük riskli değişiklik.
B2 tüm veride tombstone ister (geniş yüzey, yeni kayıp riski); silmeler yerelde kalırsa silinen kaydın geri gelme riski kabul edilir ve kullanıcıya not düşülmeli.

## C. C1 - Eşiksiz, nötr ağrı sorusu
Ağrıda devam etme yönlendirmesi güvenlik gereği (psikoloji 3.2 S5); puan ve eşik koymamak teşhis izlenimini ve uydurma sayıyı önler.
Metin "uzmana danış" çıkışını korusun, tedavi ya da yorum içermesin; kullanıcı kaydı olarak sunulsun, "dayan" varsayılanı olmasın.

## D. D1 - Aykırı hareketler spor ekranı listelerinde gizlensin
antrenman.md bölüm 7: filtrenin sızması kabul edilemez; üretimde var, listelerde (GymMode, serbest ekleme) kapsam doğrulanmadı.
Uyarı: bölüm 7 hâlâ imza bekliyor ve el bileği tanımı belirsiz; gizleme yalnızca tanımlı kısıtlarla, ağrıyı yorumlamadan çalışsın.

## E. E1 - 2000 kcal varsayılanı ve "yağ yakımı" dili kalksın
Sahte hedef (knowledge'da karşılığı yok) ve yağ yakımı dili yeme bozukluğu riski taşır; spor kalorisi telafi aracına dönmemeli.
Spor kalorisi yalnızca "tahmin" etiketiyle, kapatılabilir ve yemeğe "geri yeme" bağı kurulmadan gösterilsin.

## F. F1 - Çıkıştan önce bekleyen senkron tamamlansın
signOut yerel kopyayı siliyor, push gecikmeli ve tek deneme; çevrimdışı çıkış kalıcı veri kaybıdır.
Başarısızsa açık uyarı ve kullanıcı onayı olmadan silme yapılmasın; "bulutta duruyor" metni doğruluğa bağlansın.

## G. G1 - Mini tanımadığını nötr bilgi olarak söylesin, kayıt açmadan
Sessiz atlama kullanıcıya "kaydedildi" izlenimi verir; yanlış kayıt açmak da veri bütünlüğünü bozar.
Dil yargısız olsun ("Bu türü tanımadım, kaydetmedim"), öneri baskısı olmasın.

## H. H1 - Kullanıcının verdiği görsel yapı olduğu gibi kalsın
Güvenlik ve etik açıdan katlanabilirlik zorunlu değil; kullanıcı yapıyı açıkça belirlemiş, değişiklik onun kararı.
Ağrı sorusu ve uyarılar mevcut yapıda katlanmış bölüme gömülmesin, görünür kalsın.

## I. I1 - Preview kanalına OTA ile yayınlansın
Yalnızca .ts/.tsx değişikliği varsa OTA yeter; preview kanalı canlı kullanıcıyı korur. package.json, app.json ya da eklenti değiştiyse yeni native build şart, OTA gönderilmesin.
Önce A1 sunucu deploy, sonra OTA; C1, D1, E1, F1 gerçek cihazda denenmeden üretime alınmasın.

## Açık kalan insan kararları
Ağrı metninin son hâli, el bileği kısıtı ve HIIT kuralı antrenör/uzman onayı bekliyor (antrenman.md bölüm 7-8). Kalori gösteriminin varsayılanı (açık/kapalı) ürün sahibinin kararı.

# Tur 3 - Karar Verici 3: Erişilebilirlik ve kullanıcı dostu tasarım

Bakış: kullanım kolaylığı, anlaşılırlık, bilişsel yük, dil netliği, erişilebilirlik. Kod bu turda açılmadı; tur2 belgelerine dayanır.

## Oylar
A1, B3, C1, D1, E1, F1, G1, H2, I1

## Gerekçeler
A: A1
- Kullanıcı "yürüdüm" dediğinde sunucu türü tanımazsa komut sessizce boşa gider; eklemeli enum eski istemciyi bozmaz.
- Eksik tür, Mini'nin güvenini en çok zedeleyen sessiz hatadır.

B: B3
- Spor kaydı kaybolursa kullanıcı emeğinin boşa gittiğini görür; id'ye göre birleştirme bunu önler. Şema kararı gerektiren geniş B2'den küçük ve güvenli.
- Silmeler yerelde kalırsa başka cihazdan "silinen kayıt geri geldi" şaşkınlığı olabilir; kullanıcıya bu açık söylenmeli.

C: C1
- Ağrıda bırakma yolu yok (tur2 madde 8). Tek, nötr evet/hayır sorusu bilişsel yükü artırmaz.
- Puan ve eşik olmaması tanı izlenimi vermez; metin yönlendirir, iddia etmez.

D: D1
- Kullanıcı kısıtını kendisi bildirdiyse aykırı hareketi göstermek güven kırar; gizlemek karar yükünü azaltır.
- Liste neden kısaldı bilinmeli: "Kısıtına göre gizlendi" gibi görünür bir not ve geri açma yolu ekranda kalsın.

E: E1
- Kullanıcının girmediği 2000 kcal ve "yağ yakımı" dili yanlış beklenti kurar; sade dil daha anlaşılır.
- Spor kalorisi "tahmin" etiketiyle kesin sayı gibi okunmasın; etiket ekran okuyucuya da okunmalı.

F: F1
- Çıkışta sessizce veri kaybı, kullanıcının fark etmeyeceği en kötü hatadır.
- Uyarı açık ve iki seçenekli olsun ("Yine de çık" / "Bekle"); düğmeler rol ve etiket taşısın.

G: G1
- Sessizlik kullanıcıya "kaydedildi mi?" belirsizliği bırakır. Nötr bilgi ("Bu türü tanımadım, kaydetmedim") açık ve suçlayıcı değil.
- Kayıt açmamak yanlış veri riskini sıfırlar; elle ekleme yolu da gösterilebilir.

H: H2
- Yedi bölümlü yoğun ekran bilişsel yük ve uzun odak sırası yaratıyor (tur2 madde 7). Bugün ve Bu hafta açık kalırsa asıl akış korunur.
- Katlanır başlıklar "button" rolü ve açık/kapalı durumu taşımalı; son durum hatırlanırsa her seferinde yeniden açmak gerekmez.

I: I1
- Preview kanalı gerçek kullanıcıya gitmeden cihazda denemeye izin verir; yalnızca .ts/.tsx değişiklikleri için OTA yeter.
- package.json veya app.json değiştiyse yayınlanmamalı (native build gerekir). Cihazda ekran okuyucu denemesi yapılmadan ana kanala geçilmesin.

## Not (erişilebilirlik koşulları, karar dışı)
- Dokunma hedefi alt sınırı ve kontrast ölçümü hâlâ cihazda doğrulanmalı; sayı uydurulmadı.
- Yeni metinler ve uyarılar kısa, nötr ve sağlık iddiası içermemeli.

# Spor Kurulu - Tur 3 - Karar Verici 4 (ürün ve iş değeri)

Ölçüt: görev tamamlama, maliyet, risk, bakım, teslim hızı. Sağlık iddiası ve antrenman sayısı yok. Kod okunmadı, yalnızca tur2 belgeleri.

## A. Sunucu Mini tür listesi: A1
Yalnızca eklemeli enum genişletmesi; istemci ile sunucu listesi ayrışınca Mini sessizce yanlış davranıyor.
Maliyet çok düşük, geri dönüş kolay, kullanıcıya hemen yarar.

## B. Senkron çakışması: B3
Spor kayıtları (workouts, gymSessions) id'ye göre birleşince cihazlar arası veri kaybı en çok orada önleniyor; kapsam dar, risk düşük.
Tam tombstone (B2) daha büyük şema ve test yükü; ayrı bir iş olarak sonraya.

## C. Ağrı sorusu: C1
Eşiksiz, nötr tek soru; ağrıda bırakma yolu güveni artırır. Puan, teşhis ya da iddia yok, küçük kod değişikliği.

## D. Sakatlık kısıtı: D1
Kullanıcının kendi verdiği kısıta aykırı hareketi göstermemek, söylediğini dinlemek demek. Yalnızca gizleme, yeni içerik yok.

## E. Kalori: E1
Kurulumdaki 2000 kcal varsayılanı kullanıcı verisi gibi görünen uydurma bir değer; "yağ yakımı" dili kapsam dışı iddia.
Spor kalorisi "tahmin" etiketiyle kalmalı.

## F. Çıkışta bekleyen veri: F1
Çıkış sonrası kayıp, güven kaybının en pahalısı. Bekleme + uyarı küçük iş; veri kaybı riskini doğrudan kapatır.

## G. Mini tanımadığı tür: G1
Sessiz atlama görev tamamlanmadı hissi verir; nötr bilgi ve kayıt açmama hem dürüst hem güvenli.

## H. Ana spor ekranı: H1
Kullanıcı yapıyı kendisi verdi; değiştirmek onsuz yeniden tasarım riski ve ek test yükü. Gerekirse veriyle sonra bakılır.

## I. Yayın: I1
Preview kanalı kullanıcıya dokunmadan doğrulama sağlar, OTA hızlı ve geri alınabilir. Yayın, değişiklikler tamamlanıp test edildikten sonra.

## Oy listesi
A1, B3, C1, D1, E1, F1, G1, H1, I1

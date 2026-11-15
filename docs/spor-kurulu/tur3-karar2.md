# Tur 3 - Karar Verici 2: Uzun süreli kullanıcı temsilcisi (spor)

Bakış: aylarca düzenli kullanan; veri kaybolmasın, geçmiş doğru kalsın, sürüm değişikliği kaydı bozmasın. Sağlık iddiası ve antrenman sayısı yok.

A. Seçim: A1
 - Yalnızca eklemeli enum genişletmesi eski kayıtları bozmaz; istemci yeni tür yazarsa sunucu sessizce atlamamalı.
 - Eski sürümler yeni listeyle de çalışmaya devam eder.

B. Seçim: B3
 - Son yazan kazanır (sync.ts:78-82) iki cihazda spor geçmişini sessizce siler; spor kayıtları id'ye göre birleşmeli.
 - Tombstone tüm şemayı etkiler (B2) ve riskli; silmeler yerelde kalırsa şema ve diğer veri değişmez.

C. Seçim: C1
 - Nötr, puansız soru ve "uzmana danış" çıkışı güvenlik boşluğunu kapatır; yeni alan eklemeli olduğu için eski kayıt bozulmaz.
 - Eşik ya da tanı iddiası yok.

D. Seçim: D1
 - Kısıtın sızması (knowledge/antrenman.md bölüm 7) kullanıcının kendi belirttiği sınırı çiğner; gizleme veriyi silmez.
 - Gizlenen hareketin eski kayıtları geçmişte aynen görünmeli.

E. Seçim: E1
 - Kullanıcının girmediği 2000 kcal varsayılanı zamanla yanlış hedefe dönüşür; spor kalorisi "tahmin" olarak etiketlenmeli.
 - Mevcut kayıtlı değerler silinmesin, yalnızca varsayılan ve dil değişsin.

F. Seçim: F1
 - Çıkış yerel kopyayı siliyor (auth.tsx wipe) ve push tek denemeli; bekleyen seanslar kalıcı kaybolabilir.
 - En çok veri kaybettiren açık budur; uyarı çevrimdışı çıkışı da güvenli kılar.

G. Seçim: G1
 - Sessiz atlama kullanıcıya kaydedildi izlenimi verir ve geçmişte boşluk bırakır.
 - Nötr bilgi, kayıt açmadan, geçmişi bozmaz.

H. Seçim: H1
 - Kullanıcının verdiği yapı öngörülebilir kalmalı; aylarca alışılmış düzen sürüm değişince bozulmasın.
 - Katlanabilir bölümler ek durum (kalıcı açık/kapalı) gerektirir; şimdilik gerek yok.

I. Seçim: I2
 - Yukarıdaki değişiklikler (B3, F1 dahil) doğrulanmadan OTA ile yayımlamak kayıt bozma riski taşır.
 - Önce test, sonra preview kanalı ayrı bir kararla.

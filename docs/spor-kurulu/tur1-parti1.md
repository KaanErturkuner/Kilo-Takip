# Spor Kurulu - Tur 1 - Parti 1: Sadelik ve güven

Bakış: yeni başlayan, az bilgili, günlük kullanımda zorlanan kullanıcı.
Kapsam: SportScreen, SportDayDetail, GymModeScreen, SportSetupScreen, WorkoutSheet, Mini.
Yöntem: kod okuma. Cihazda çalıştırma yapılmadı; "doğrulanmadı" olanlar işaretli.
Antrenman sayısı önerilmedi; sayı gerektiren yerler "karar gerekir".

## Akış izi (özet)
1. İlk açılış: Bugün kartı "Henüz programın yok" + Kur düğmesi. Altında konum sekmeleri, bölge daireleri, hızlı kayıt hâlâ görünür (SportScreen.tsx:150-167, 170-276).
2. Program kurma: 4 adım (hedef, gün, seviye, yer) + özet; serbest yolda 2 adım (SportSetupScreen.tsx:84-85, 427-608).
3. Bugünü başlatma: Bugün kartı > "Ayrıntı" > "Başlangıç" > GymMode > mod sorusu > set girişi > Çık > onay.
4. Hızlı kayıt: tür çipi > süre > Kaydet (tek dokunuş + süre).
5. Kayıt düzeltme: bugünkü satıra dokun > WorkoutSheet; eski günlere dönüş yolu yok (SportScreen.tsx:303-335).
6. Mini: "dün 40 dk yürüdüm" > workout.add (Mini.tsx:1209).

## Eksikler

### 1. GymMode seansı Workout kaydına dönüşmüyor (kritik)
- Kanıt: store.tsx:419-427 `finishGymSession` yalnızca gymSessions'a yazar. `upsertWorkouts` yalnızca Mini.tsx:1214, WorkoutSheet.tsx:155-161, SportScreen.tsx:136 içinde çağrılır. SportScreen "bu hafta", "sıradaki gün" ve "bugünkü kayıtlar" yalnızca `workouts` okur (SportScreen.tsx:95, 99-108, 90).
- Etki: kullanıcı antrenmanı bitirir, ana ekranda "0/4" ve aynı "Sıradaki gün" kalır. "Kaydetti mi?" şüphesi, çift kayıt (hızlı kaydı bir de elle girer), güven kaybı.
- Öncelik: kritik.
- Çözüm: `finishGymSession` sonrası aynı gün/programDay için `done:true` Workout oluştur veya güncelle (süre = startedAt-endedAt). Tek doğru kaynak olsun. Başka yerde birleştirme var mı: doğrulanmadı (grep'te görünmüyor).

### 2. Dokunulan gün GymMode'a taşınmıyor (yüksek)
- Kanıt: SportDayDetail onStart parametresiz (SportDayDetail.tsx:22-30, SportScreen.tsx:346-349); GymModeScreen yalnızca `onClose` alır ve taslak yoksa her zaman `programDays[0]` ile başlar (GymModeScreen.tsx:179, 187-193).
- Etki: kullanıcı "Bacak günü"ne bakıp Başlangıç'a basar, "Push" açılır. Şeritten düzeltmesi gerekir; fark etmezse yanlış gün kaydedilir.
- Öncelik: yüksek.
- Çözüm: `onStart(day)` ile gün anahtarını GymMode'a `initialDay` olarak ver; taslak yoksa onunla başlat.

### 3. Mini "yürüdüm" deyince "yapılmadı" kaydı açıyor (yüksek)
- Kanıt: Mini.tsx:1214-1223 `done:false`; ekrandaki ipucu "dün 40 dk yürüdüm yeterli" (sport.ts:484). Sunucu aracı yalnızca "plan ekler" der (mini/index.ts:92). workout_done ayrı çağrı ve `toggle` (Mini.tsx:1233).
- Etki: kullanıcı geçmiş fiil kullanır, kayıt "yapılmadı" görünür; hafta sayacı artmaz. İkinci "yaptım" demesi `toggle` ile geri de alabilir (çift mesaj = geri alma).
- Öncelik: yüksek.
- Çözüm: workout_add'e `done` alanı ekle; geçmiş zaman/geçmiş tarih = true, gelecek = false. workout_done toggle yerine açık "yapıldı yap" olsun (yalnızca done:true yazsın).

### 4. Mini ile arayüz arasında süre kuralı tutarsız (orta)
- Kanıt: arayüz 1-600 dk (SportScreen.tsx:42, 132); Mini 5-300 dk, aralık dışı sessizce süresiz kaydediyor (Mini.tsx:1219; mini/index.ts:100).
- Etki: "10 saat bisiklet" veya "3 dk" söylenince süre sessizce düşer, kullanıcı bilmez; hafta özeti eksik kalır.
- Öncelik: orta.
- Çözüm: tek sabit paylaş; aralık dışında Mini "süreyi anlayamadım, kaç dakika?" desin. Sınır değeri karar gerekir (antrenör/ürün).

### 5. Ana ekran fazla bölüm, tek ana eylem boğuluyor (yüksek)
- Kanıt: SportScreen.tsx:150-337 tek kaydırmada 7 bölüm: Bugün, 3 sekme, bölge daireleri, hareket listesi, günler, hızlı kayıt, bu hafta, bugünkü kayıtlar, ipucu. "Bugün" kartında "Ayrıntı" var ama doğrudan "Başla" yok (SportScreen.tsx:159); "Bu hafta" sayısı iki yerde tekrar (158, 281).
- Etki: yeni başlayan neye basacağını bilemez; başlatmak için 3 dokunuş (Ayrıntı, Başlangıç, mod seçimi).
- Öncelik: yüksek.
- Çözüm: Bugün kartına "Başla" ekle; bölge daireleri ve hareket kütüphanesini "Hareketlere bak" altına katla; tekrar eden hafta sayısını kaldır.

### 6. Konum sekmesi iki ayrı işi karıştırıyor (orta)
- Kanıt: aynı sekme hem hareket filtresi hem hızlı kayıt türü filtresi (SportScreen.tsx:52-56, 114, 119). Ayrıca 'cardio' bölgesi daireden çıkarılıyor (190); dış mekânda kalistenik ve kardiyo var ama bölge listesi yine tüm kas daireleriyle geliyor.
- Etki: kullanıcı "Evde"ye bakıp sonra spor salonu türünü kaydetmek istediğinde çip görünmez, kaydı bulamaz. Varsayılan `home` herkese uygun değil (SportScreen.tsx:79).
- Öncelik: orta.
- Çözüm: varsayılan konumu kurulumda seçilen yerden al (plan'daki place alanı: doğrulanmadı); hızlı kayıtta "Tüm türler" son çipi ekle.

### 7. Antrenman sırasında ağrı için dur/bırak yolu yok (yüksek, güven)
- Kanıt: GymModeScreen.tsx içinde "ağrı" geçen metin yok (arama sonucu boş). Ağrı bilgisi yalnızca kurulumda ve hareket notlarında (sport.ts:116-129, 264, 267). Psikoloji ana belgesi bölüm 3.2: ağrıda dur/bırak (belge içeriği bu turda tekrar okunmadı, görevden alındı).
- Etki: sette ağrı olan kullanıcı "hareketi atla / bu seti bırak" için tek yol silmek (GymModeScreen.tsx:405) veya bitirmek; bırakmak "başarısızlık" gibi hissettirebilir.
- Öncelik: yüksek.
- Çözüm: her hareketin menüsüne nötr "Bu hareketi bırak, ağrı var" ekle; seansı o hareketsiz kaydeder, sonra program önerilerinde uyarı çıkar. Yeni sayı yok.

### 8. Çıkış onayı boş seansı ve yarım seansı ayırmıyor, kaydetme anlamı belirsiz (orta)
- Kanıt: GymModeScreen.tsx:415-457. Kaydet-çık için tek Alert; "Çık" ve "Vazgeç" (discard, 459) iki ayrı yol. Üstte ayrıca `onClose` (485) doğrudan çıkıyor; taslak olarak saklandığı notu alt kısımda (sport.ts:559).
- Etki: yeni başlayan "Çık"a basınca kaydedildi mi, taslak mı, silindi mi bilemez. Üç çıkış, üç farklı sonuç.
- Öncelik: orta.
- Çözüm: tek "Bitir" (kaydeder) + tek "Sonra devam ederim" (taslak); "Sil" ikincil ve gizli menüde.

### 9. Mod sorusu ilk ekranda zorunlu (orta)
- Kanıt: `mode: undefined`, ilk ekranda "detaylı / hızlı" sorulur (GymModeScreen.tsx:196-197, 477-500).
- Etki: yeni başlayan farkı bilmez; her seansta bir karar. Kalistenik/pilates/yürüyüş yapan C kitlesi için "detay" kavramı (set/kg) anlamsız olabilir.
- Öncelik: orta.
- Çözüm: son seçilen modu hatırla; ilk kez "Hızlı" öner, sonradan değiştirilebilir.

### 10. Eski gün düzeltme yolu yok (orta)
- Kanıt: "Bugünkü kayıtlar" yalnızca today (SportScreen.tsx:90, 303). Dünün yanlış kaydı için ekranda yol yok; yalnızca Mini ile "dün" eklenebilir, silmek/değiştirmek için `workout.remove` kimlik ister, yalnızca bağlam listesindekiler (Mini.tsx:1327-1336 bugünkü liste).
- Etki: dünkü hatayı düzeltemez; hafta sayısı yanlış kalır.
- Öncelik: orta.
- Çözüm: "Bu hafta" günlerini dokunulur yap; gün seçilince o günün kayıtları açılsın (WorkoutSheet date alır, zaten hazır: WorkoutSheet.tsx:61-63). Mini bağlamına son 7 gün ekle.

### 11. WorkoutSheet iki yönü karışık, "plan" ile "kayıt" aynı şey değil (orta)
- Kanıt: aynı sayfa "plan ekleme/düzenleme" (WorkoutSheet.tsx:47-54), `done:false` kaydediyor (151), 4/8 hafta tekrar seçeneği (28, 158). Hızlı kayıt ise `done:true`. SportScreen'de yeni plan eklemek için düğme yok (WorkoutSheet yalnızca düzenleme için açılıyor: SportScreen.tsx:318, `editing` hep dolu): doğrulanmadı, başka giriş olabilir.
- Etki: "plan" mı "kayıt" mı belirsiz; tekrar seçeneği 8 hafta kayıt üretir ve geri toplu silme yok.
- Öncelik: orta.
- Çözüm: ya sayfayı "Kaydı düzenle" yap ya da plan akışını sade bir "Haftama ekle" olarak ayır; tekrar için toplu silme ekle.

### 12. Kurulumda sakatlık sorusu tek yerde, atlanabilirliği belirsiz (düşük)
- Kanıt: SportSetupScreen.tsx:176-200 (`useInjury`, Mini ile metin okuma). Akış adımlarında (427-608) sakatlık adımı görünmüyor; yerini bu turda bulamadım: doğrulanmadı.
- Etki: güvenlik filtresi kullanıcı bilgi girmezse çalışmaz; yeni başlayan bunu bilmez.
- Öncelik: düşük (doğrulanmadı).
- Çözüm: özet adımında "Ağrın veya sakatlığın var mı? (atlayabilirsin)" tek satır.

## Mini'nin spor kullanımı ve verimliliği
- Araçlar: workout_add, workout_done, workout_remove (mini/index.ts:90-200). Tür listesi hem istemci hem sunucuda elle yazılı; istemci WORKOUT_TYPES'tan doğruluyor (Mini.tsx:1212), sunucu enum'u ayrı (mini/index.ts:97). Yeni tür eklenirse sunucu güncellenmezse Mini bilmez; sunucu dağıtımı ayrı adım. Şu an iki liste aynı (13 tür): kontrol edildi.
- Eksik: Mini program gününü (programDay) bilmiyor, bu yüzden "bugün bacak yaptım" kaydı programa bağlanmaz ve "Sıradaki gün" ilerlemez (nextDay programDay'e bağlı: SportScreen.tsx:103-106). Çözüm: workout_add'e `programDay` (bağlamdaki adlardan biri) ekle.
- Eksik: Mini seans/set okumaz ve yazmaz (gymSessions yok). "Dün ne kadar kaldırdım?" soruları cevapsız kalır. Çözüm: bağlama son seansın özeti.
- Eksik: workout_remove ve workout_done yalnızca bugünün listesini görür (Mini.tsx:1327-1336). Düzeltme isteği geçmişte çalışmaz.
- Verimlilik: spor niyet sözcük listesi geniş (Mini.tsx:135-153) ve 'program' hem add hem remove'da; "programımı değiştir" isteği yanlış niyete düşebilir (doğrulanmadı). Çözüm: 'program' sözcüğünü remove listesinden çıkar.
- Güven: işlem sonrası yalnızca "eklendi/yapıldı" yazıyor (mini.done.workoutAdd); hangi tür/süre eklendiği gösterilmiyor. Çözüm: "Yürüyüş, 40 dk, dün eklendi" tek satır ve "Geri al".

## Karar gerekir (yeni sayı önerilmedi)
- Süre alt/üst sınırı: arayüz 1-600, Mini 5-300 (antrenör/ürün).
- Hafta hedefi varsayılanı 4 (store.tsx:41): yeni başlayan için uygun mu (antrenör).
- workouts.ts varsayılan süreler (push 75, leg 70 vb.: workouts.ts:16-19) antrenman.md'de karşılığı doğrulanmadı.

## En önemli 5 (sıralı)
1. GymMode seansı Workout'a yazılmıyor (store.tsx:419; SportScreen.tsx:95-108)
2. Seçilen gün GymMode'a gitmiyor (SportDayDetail.tsx:29; GymModeScreen.tsx:187)
3. Mini geçmiş fiilde done:false kaydediyor (Mini.tsx:1221; mini/index.ts:92)
4. Ana ekran yoğun, "Başla" 3 dokunuş (SportScreen.tsx:150-337)
5. Seansta ağrıda hareketi bırakma yolu yok (GymModeScreen.tsx)

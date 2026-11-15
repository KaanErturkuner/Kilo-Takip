# Tur 2 - Karar Verici 1: Yeni başlayan temsilcisi (spor)

Yöntem: yalnızca tur1-parti1/2/3.md okundu. Kod doğrudan açılmadı; kanıt yolları partilerin verdiği yollardır, bu turda yeniden doğrulanmadı.

## Puanlar (1-5)
| Başlık | P1 Sadelik/güven | P2 Derinlik/doğruluk | P3 Merak/bağlılık |
|---|---|---|---|
| 1 Kullanışlı | 3 | 3 | 3 |
| 2 Kullanıcı dostu | 4 | 2 | 3 |
| 3 Bağlama (sağlıklı mı) | 3 | 2 | 4 |
| 4 İş ve doğruluk | 3 | 5 | 2 |
| 5 Mini kullanımı | 3 | 4 | 2 |
| 6 Geçiş ve merak | 3 | 2 | 4 |
| 7 Diğer (güven, perf., bakım) | 4 | 4 | 3 |

Gerekçeler (başlık: P1 / P2 / P3):
- 1: GymMode kaydı sayılmıyor (store.tsx:419; SportScreen.tsx:95-108) / doğruluk bulguları dolaylı etkili / Son yaptığın ve özet gerçek fayda (SportDayDetail.tsx:59-62).
- 2: sade çözümler ama 3 dokunuş (SportScreen.tsx:150-337) / yeni başlayan ekranına neredeyse bakmamış / nötr dil, orta kod incelemesi (SportScreen.tsx:163).
- 3: ağrı ve kayıt güveni var, dönüş nedeni yok / bölüm yok / seri-rozet-aciliyet yok, gerçek veriyle dönüş (SportScreen.tsx:9).
- 4: kritik ve yanlış günü buluyor, UTC/senkron yok (GymModeScreen.tsx:187) / en derin: UTC, sıra, toggle, senkron (GymModeScreen.tsx:191; sync.ts:78-82) / K1 atlandı.
- 5: done:false ve toggle yakalandı, sessiz atlama kaçtı (Mini.tsx:1214-1233) / sessiz atlama, programDay, enum (Mini.tsx:1212; mini/index.ts:97) / yalnızca ipucu yeri (sport.ts:484).
- 6: modal zinciri, eski gün yolu (SportScreen.tsx:303) / girmemiş / animasyon ve bağlam kopukluğu (SportScreen.tsx:341-401; SetupRail.tsx:113-128).
- 7: güven ve sınırlar iyi (mini/index.ts:97-100) / bakım ve performans iyi, "okunmadı" çok (store.tsx:334-356) / OTA kısıtına uyuyor, performans yok.

## Kazanan oyu
Parti 1: yeni başlayanın hem gördüğü (Başla yolu, yanlış gün, "yürüdüm") hem göremediği (kayıt sayılmıyor) kritik hataları aynı akış izinde, sade çözümlerle veriyor. Parti 2 doğrulukta en derin, ama yeni başlayanın ekranına neredeyse hiç bakmıyor.

## Birleşik eksik listesi (tekrarlar çıkarıldı)
Kaynak: P1=parti1, P2=parti2, P3=parti3 ve madde no. [Y5] = yeni başlayanın en önemli 5'i.

### Kritik
1. [Y5] GymMode seansı Workout'a yazılmıyor: hafta sayacı, sıradaki gün, seriler, widget ilerlemiyor (P1#1, P2#2; store.tsx:419-427; SportScreen.tsx:95-108; achievements.ts:86; widgetSync.ts:77).

### Yüksek
2. [Y5] Dokunulan/sıradaki gün GymMode'a gitmiyor, hep programDays[0] (P1#2, P2#3; SportDayDetail.tsx:29; GymModeScreen.tsx:187-193).
3. [Y5] Ana ekran yoğun, "Başla" 3 dokunuş, hafta sayısı tekrar (P1#5, P3#4; SportScreen.tsx:150-337, 156, 281).
4. [Y5] Mini "yürüdüm" deyince done:false kaydediyor (P1#3; Mini.tsx:1214-1223; mini/index.ts:92).
5. [Y5] Kayıt sonrası nötr geri bildirim ve "Geri al" yok (P3#1; SportScreen.tsx:130-138; GymModeScreen.tsx:449-452). P3 "kritik" demişti, "yüksek"e indirdim (aşağıda).
6. GymMode tarihi UTC: 00:00-03:00 arası önceki güne yazar (P2#1; GymModeScreen.tsx:191; utils.ts:25).
7. Seansta ağrıda hareketi bırakma yolu yok (P1#7; GymModeScreen.tsx).
8. Mini başarısız komutu sessiz atlıyor, işlem sonrası ne eklendiği yazmıyor, workout_done/remove yalnızca bugünü görüyor (P2#5, P1 Mini; Mini.tsx:1212, 1232, 1294, 1327-1336).
9. Senkron tek blob, son yazan kazanır (P2#8; sync.ts:78-82; doğrulanmadı: çevrimdışı kuyruk).
10. Gün ayrıntısında "Son: 40 kg x 8" yok (P3#3; SportDayDetail.tsx:59-62).

### Orta
11. Mini programDay bilmiyor, tekrar koruması yok; sunucu enum'u elle kopya (P1 Mini, P2#6; Mini.tsx:1214-1222; mini/index.ts:97).
12. workout.done toggle, idempotent değil; setWorkoutDone(id,true) gerek (P1#3, P2#7; Mini.tsx:1233; store.tsx:353).
13. Süre kuralı tutarsız: arayüz 1-600, Mini 5-300; aralık dışı sessiz düşer (P1#4; sınır değeri karar gerekir).
14. nextDay belirsiz: aynı tarih, silinen/adı değişen gün başa sarar; gün kimliği yok (P2#4; SportScreen.tsx:103-106).
15. Eski gün düzeltme yolu yok, bugünkü liste (P1#10; SportScreen.tsx:303; WorkoutSheet.tsx:61-63).
16. Bitiş özeti: geçen sefer/bu sefer yok (P3#2; GymModeScreen.tsx:440-452).
17. Program ilerlemesi ("Program günü 2 / 4") görünmüyor (P3#4; SportScreen.tsx:155-158). 28 gün/kademeli yoğunluk antrenör onaylı olana dek yok.
18. Konum sekmesi iki işi karıştırıyor, varsayılan home (P1#6; SportScreen.tsx:52-56, 79).
19. Çıkış: üç yol, üç sonuç; mod sorusu zorunlu (P1#8, P1#9; GymModeScreen.tsx:415-500).
20. WorkoutSheet plan/kayıt karışık, 8 hafta tekrar toplu silme yok (P1#11; WorkoutSheet.tsx:28, 151-158).
21. 'today' gece yarısı bayatlaması (P2#9; SportScreen.tsx:90; doğrulanmadı).
22. Boş durumda değer cümlesi yok, "0 / goal" görünüyor (P3#5; SportScreen.tsx:163-164, 279-300).
23. Modal zinciri ve animasyon tutarsızlığı (P3#6; SportScreen.tsx:341-401).
24. Bölge listesi hep aynı, "son çalıştırıldı" gibi gerçek veri yok (P3#7; SportScreen.tsx:112-117).
25. Sakatlık sorusu kurulumda nerede belli değil, atlanabilirliği belirsiz (P1#12; SportSetupScreen.tsx:176-200; doğrulanmadı). P1 "düşük" demişti, "orta"ya çıkardım (aşağıda).

### Düşük
26. Mini spor ipucu en altta, ilk 3 açılışta hızlı kayıt başlığı altına (P3#8; sport.ts:484; SportScreen.tsx:337).
27. Haftalık görünüm günde tek nokta, geçmiş hafta yok (P3#9; SportScreen.tsx:284).
28. Mini 'program' sözcüğü remove niyetinde (P1 Mini; Mini.tsx:135-153; doğrulanmadı).
29. Performans: weekDone/nextDay useMemo yok (P2#10; SportScreen.tsx:95-108). Önce ölçülsün.

## Katılmadıklarım
- P3#1 "kritik": kayıt sonrası geri bildirim yok, ama asıl kritik kayıt sayılmaması (madde 1). Sessiz onay "yüksek"; düzeltmeden geri bildirimi sayı olarak yanlış gösterir (yanlış sayı ekranda).
- P3#4 "yüksek" program ilerlemesi: haftalık çubuk zaten var; "Program günü 2/4" ucuz ama yeni başlayanı bloke etmiyor, "orta".
- P3#2 "yüksek" bitiş özeti: Son yaptığın (madde 10) daha erken ve daha ucuz; özet orta.
- P1#12 "düşük" sakatlık: güvenlik filtresi, "orta" (yerini kimse bulamadı).
- P2#10 performans "düşük" doğru; ancak ölçüm yok, madde eklenmedi.
- P1#4 ve P2#8: sınır ve senkron şeması karar gerektiriyor, kod önerisine geçmeden insan/antrenör onayı lazım.

## Karar gerekenler (sayı üretilmedi)
Süre alt/üst sınırı; "yapıldı" için en az set eşiği; gymSession-Workout bağı ve gün kimliği şema değişikliği; varsayılan hafta hedefi 4 (antrenman.md karşılığı doğrulanmadı).

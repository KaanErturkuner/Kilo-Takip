# Spor Kurulu - Tur 2 - Karar Verici 4 (ürün ve iş değeri: doğruluk, görev tamamlama)

Yalnızca tur1 belgeleri okundu; kod bu turda tekrar açılmadı. Kanıt yolları parti belgelerinden alındı, "doğrulanmadı" işaretleri korundu.
Başlıklar: 1 kullanışlı, 2 kullanıcı dostu, 3 bağlama (sağlıklı mı), 4 işi doğru yapma, 5 Mini, 6 geçiş/merak, 7 diğer.

## Puanlar (1-5)
### Parti 1 (sadelik ve güven)
- 1: 4 - Kayıt akışındaki asıl kopukluğu bulur (store.tsx:419-427 finishGymSession yalnız gymSessions'a yazar).
- 2: 4 - Başlatma 3 dokunuş, mod sorusu, 3 çıkış yolu somut işaretli (SportScreen.tsx:159, GymModeScreen.tsx:415-500).
- 3: 3 - Bağlama konusu az; ağrıda bırak yolu güven için iyi (GymModeScreen.tsx, ağrı metni yok).
- 4: 4 - Gün taşınmaması ve yanlış gün kaydı doğru yakalanmış (SportDayDetail.tsx:29, GymModeScreen.tsx:187).
- 5: 5 - Mini'yi en iyi çözümleyen parti: done:false, süre aralığı, programDay yok (Mini.tsx:1214-1223, mini/index.ts:92-100).
- 6: 3 - Konum sekmesi karışıklığı var, geçiş akışı çok az (SportScreen.tsx:52-56, 114).
- 7: 4 - Sunucu/istemci tür listesi kopyası ve eski gün düzeltme boşluğu (mini/index.ts:97, SportScreen.tsx:303).
### Parti 2 (derinlik ve doğruluk)
- 1: 4 - Seans-Workout kopukluğunun etkisini serilere ve widget'a kadar izler (achievements.ts:86, widgetSync.ts:77).
- 2: 2 - Kullanıcı deneyimine neredeyse hiç bakmaz.
- 3: 2 - Bağlama yok; "sıra sıfırlandı" dil notu doğrulanmadı.
- 4: 5 - Tek UTC hatası (GymModeScreen.tsx:191 / utils.ts:25), nextDay belirsizliği, toggle idempotent değil (store.tsx:353).
- 5: 4 - Sessiz atlama, programDay yok, enum kayması iyi; done:false ve süre kuralı eksik (Mini.tsx:1212, 1232, 1294).
- 6: 2 - Geçiş ve merak kapsam dışı.
- 7: 4 - Senkron son yazan kazanır (sync.ts:78-82) ve today bayatlaması; kısmen doğrulanmadı, perf iddiası ölçümsüz.
### Parti 3 (merak ve bağlılık)
- 1: 3 - Kayıt sonrası geri bildirim yararlı ama kayıt doğruluğuna katkısı dolaylı (SportScreen.tsx:130-138).
- 2: 4 - Boş durum, haftalık nokta, tekrar eden sayı sadeleştirmesi (SportScreen.tsx:163, 281, 284).
- 3: 5 - Seri, rozet, sayaç yok; yalnız gerçek kullanıcı verisi, karanlık örüntü kontrolü var.
- 4: 2 - Seans-Workout kopukluğunu bilmeden "geçen sefer" önerir; gymSessions şekli doğrulanmadı (GymModeScreen.tsx:206).
- 5: 2 - Mini'yi yalnız bir ipucu satırı olarak ele alır (sport.ts:484), araç davranışına girmez.
- 6: 5 - Animasyon, modal zinciri, "son çalıştırıldı" fikirleri (SportScreen.tsx:341-401).
- 7: 3 - OTA kısıtına uyar; bakım maliyeti ve kodu tekrarına bakmaz.

## Kazanan oyu: Parti 1
Başlatma, kayıt, düzeltme ve Mini yolunun tamamını izleyip hem ürün sorununu hem kod kanıtını bir arada veren tek parti; Parti 2'nin ek bulguları (UTC, toggle, senkron) onun üstüne eklenmeli.

## Birleşik eksik listesi (tekrarlar çıkarıldı)
Kısaltma: [K] tek kod değişikliği; [V] veri/şema kararı; [S] sunucu (edge function) dağıtımı; [A] antrenör/ürün onayı.
Kritik
1. GymMode seansı Workout "yapıldı" kaydına dönüşmüyor; hafta, sıradaki gün, seri, widget yanlış (P1-1, P2-2). [K] + süre/set eşiği [A], gymSession bağı (sessionId) [V]. EN ÖNEMLİ 1
2. Mini "yürüdüm" deyince done:false kaydı açar; workout.done toggle olduğu için çift mesaj geri alır (P1-3, P2-7). [K] istemci + [S] araç şeması (done alanı, setWorkoutDone). EN ÖNEMLİ 2
Yüksek
3. Dokunulan/sıradaki gün GymMode'a taşınmıyor, hep programDays[0] (P1-2, P2-3). [K] ortak nextDay yardımcısı. EN ÖNEMLİ 3
4. GymMode tarihi UTC, 00:00-03:00 arası önceki güne yazar (P2-1). [K] tek satır todayKey(). EN ÖNEMLİ 4
5. Kayıt sonrası nötr onay + Geri al; Mini işlem sonrası tür/süre/tarih yazsın (P3-1, P1 Mini güven). [K]. EN ÖNEMLİ 5
6. Mini başarısız/atlanan komutu sessiz geçer (P2-5). [K].
7. Mini programDay ve tekrar koruması yok, nextDay ilerlemez (P1, P2-6). [K] + [S] şema.
8. Ana ekranda "Başla" doğrudan yok, 7 bölüm (P1-5). [K].
9. Ağrıda hareketi bırakma yolu yok (P1-7). [K] bırak düğmesi; sonraki uyarı metni [A].
10. Senkron tek blob, son yazan kazanır (P2-8, kısmen doğrulanmadı). [V]+sunucu; tek kod değişikliği değil.
Orta
11. Eski gün düzeltme yolu yok, Mini yalnız bugünü görür (P1-10). [K].
12. Program gün kimliği yok, silinen/ad değişen gün sırayı başa sarar (P2-4). [V] geçiş kararı.
13. Süre kuralı arayüz 1-600, Mini 5-300 ve sessiz düşer (P1-4). [K]+[S]; sınır [A].
14. Bitişte "geçen sefer" ve gün detayında "Son: 40 kg × 8" (P3-2, P3-3). [K]; ancak 1. madde bitince anlamlı.
15. Çıkış yolları ve mod sorusu, konum sekmesi, WorkoutSheet plan/kayıt karışıklığı (P1-6, 8, 9, 11). [K].
16. today bayatlaması (P2-9, doğrulanmadı). [K] AppState ile.
17. Mini enum listesi iki yerde elle kopya (P1, P2-6). [S]; dağıtım listesine madde, ya da tek kaynak.
Düşük
18. Program günü "2 / 4" sayacı, boş durum cümlesi, animasyon, "son çalıştırıldı", çoklu nokta, Mini ipucu yeri (P3-4..9). [K].
19. Performans useMemo (P2-10), kurulumda sakatlık sorusu (P1-12, doğrulanmadı). [K]; önce ölçüm.

Bakım ve tekrar: nextDay mantığı iki ekranda ayrışmış, tür listesi istemci+sunucuda, süre sınırı üç yerde, hafta sayısı iki yerde. Madde 1, 3, 17 tek ortak yardımcıyla birlikte çözülmeli.

## Katılmadığım noktalar
- P3-1 "kritik": geri bildirim yüksek; yanlış/eksik kaydı düzeltmek (madde 1, 2) önce gelir.
- P1-3 "yüksek": Mini ile kayıt ana görev ve yanlış sonuç veriyor; kritik saydım.
- P3-2/3 "geçen sefer": seans kaydı Workout'a bağlanmadan eklenirse yarım veri gösterir; gymSessions yapısı doğrulanmadı.
- P3-6 modal içerik değişimi ve animasyon: bakım maliyeti yüksek, görev tamamlamaya katkısı düşük; ertelensin.
- P1-5 bölge dairelerini katlamak: büyük yerleşim değişikliği; önce yalnız "Başla" düğmesi yeterli.
- P2-10 performans: ölçüm yok, şimdi iş değeri düşük.
- P3-7 "popüler/öneri" sezgisi ve P3-4 zorluk ilerlemesi: knowledge/antrenman.md onayı yok, uydurma sayı açılmasın.

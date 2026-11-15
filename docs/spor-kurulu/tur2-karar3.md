# Tur 2 - Karar Verici 3: Erişilebilirlik ve kullanıcı dostu tasarım

Yöntem: üç parti raporu + kod okuma (SportScreen, GymModeScreen, SportDayDetail, ui.tsx). Cihazda/ekran okuyucuyla denenmedi; sayılar yalnızca stil dosyasından.
Puan sırası: P1 / P2 / P3. Hepsi spor ekranları içindir.

## Puanlar
| Başlık | P1 sadelik | P2 derinlik | P3 merak | Gerekçe (kanıt) |
|---|---|---|---|---|
| 1 Kullanışlılık | 4 | 3 | 3 | P1 tek asıl akışı (başla, kaydet) izliyor; P2 kayıt tutarlılığı sorunlarını bulmuş ama kullanıcı yolunu anlatmıyor; P3 ek özellik ağırlıklı (SportScreen.tsx:150-337) |
| 2 Kullanıcı dostu | 5 | 2 | 3 | P1 dokunuş sayısı, yanlış gün, mod sorusu (GymModeScreen.tsx:187, 477-500) ele alınmış; P2 bu konuya girmedi; P3 geri bildirim/animasyon var, erişilebilirlik yok |
| 3 Bağlama (sağlıklı mı) | 3 | 1 | 5 | P3 seri/rozet/sahte aciliyet yasağını açıkça koyuyor (tur1-parti3 "Karanlık örüntü kontrolü"); P1 ağrıda bırakma yolu (güven); P2 konuya değinmedi |
| 4 İş doğruluğu | 4 | 5 | 2 | P2 UTC tarih (GymModeScreen.tsx:191), nextDay, toggle, senkron; P1 aynı kritik hatayı buldu (store.tsx:419); P3 doğruluk dışı |
| 5 Mini verimliliği | 4 | 5 | 2 | P2 sessiz atlama + enum kayması (Mini.tsx:1212, mini/index.ts:97); P1 done:false ve süre tutarsızlığı; P3 yalnızca ipucu yeri |
| 6 Geçiş ve merak | 3 | 1 | 5 | P3 modal zinciri ve "Son: 40 kg x 8" önerisi; P1 "Başla" 3 dokunuş; P2 ilgilenmedi |
| 7 Diğer (erişilebilirlik, güven, bakım) | 3 | 4 | 2 | P2 performans/senkron/bakım; P1 çıkış onayı; hiçbiri erişilebilirlik raporu vermedi (aşağıda kodla doğrulanan boşluklar) |

## Kazanan oyu
Parti 1 (sadelik ve güven): sıfır erişilebilirlik bulgusu olsa da ana sorunları (yanlış gün, kayıt dönüşmemesi, ağrı yolu, yoğun ekran) kullanıcı yolu üzerinden bulmuş. Sadelik aynı zamanda bilişsel erişilebilirliktir.
Not: doğruluk bulguları için P2 vazgeçilmez; birleştirme sırasında P1 çerçevesi + P2 düzeltmeleri alınmalı.

## Birleşik eksik listesi (tekrarlar çıkarıldı; * = erişilebilirlik en önemli 5)
### Kritik
1. GymMode seansı Workout'a yazılmıyor, hafta/sıradaki gün/seri/widget ilerlemiyor (P1-1, P2-2; store.tsx:419, SportScreen.tsx:95-108).
2. GymMode UTC tarihle açılıyor, 00:00-03:00 arası önceki güne yazar (P2-1; GymModeScreen.tsx:191). P2 "yüksek" demiş; veri yanlışı olduğu için kritik sayıyorum.
3. Kayıt sonrası geri bildirim ve geri al yok (P3-1; SportScreen.tsx:130-138). * Ekran okuyucu/az gören için "kaydoldu mu" duyurusu da yok (accessibilityLiveRegion/announce kullanımı SportScreen'de yok).

### Yüksek
4. Dokunulan/sıradaki gün GymMode'a taşınmıyor (P1-2, P2-3; GymModeScreen.tsx:187-188, SportDayDetail.tsx).
5. Mini geçmiş fiilde done:false kaydediyor; workout_done toggle (P1-3, P2-7; Mini.tsx:1214, 1233, store.tsx:353).
6. Mini başarısız/atlanan komutu bildirmiyor (P2-5; Mini.tsx:1212, 1232, 1294).
7. Ana ekran yoğun, "Başla" 3 dokunuş; hafta sayısı iki kez (P1-5, P3-4; SportScreen.tsx:150-337). * Tek elle ve ekran okuyucu için uzun odak sırası.
8. Seansta ağrıda hareketi bırakma yolu yok (P1-7; GymModeScreen.tsx).
9. Senkron: tüm veri tek blob, son yazan kazanır (P2-8; sync.ts:78-82).
10. Bitişte "geçen sefer/bu sefer" ve gün ayrıntısında "Son:" satırı yok (P3-2, P3-3).
11. Program içi ilerleme ("2 / 4") yok (P3-4).

### Orta
12. Mini süre sınırı tutarsız (1-600 / 5-300), sessiz düşüyor (P1-4).
13. Konum sekmesi iki işi karıştırıyor, varsayılan `home` (P1-6; SportScreen.tsx:79).
14. Çıkış yolları belirsiz (üç sonuç) (P1-8; GymModeScreen.tsx:415-485).
15. Mod sorusu her seansta (P1-9).
16. Eski gün düzeltme yolu yok (P1-10).
17. WorkoutSheet plan/kayıt karışık (P1-11).
18. nextDay belirsiz: aynı tarih, silinen/adı değişen gün (P2-4).
19. Mini workout.add programDay/tekrar koruması yok; sunucu enum kopyası (P1-Mini, P2-6).
20. 'today' bayatlaması (P2-9, doğrulanmadı).
21. Boş durum ilk izlenim, geçişler, dinamik içerik (P3-5, 6, 7).

### Düşük
22. Sakatlık sorusu (P1-12), performans useMemo (P2-10), Mini ipucu yeri (P3-8), günde tek nokta/önceki hafta (P3-9).

## Katılmadıklarım
- P2-10 (performans): kanıt yok, doğrulanmadı; düşük kalsın, dokunma.
- P3-6 "ikinci modal yerine aynı modalda içerik değişimi": ekran okuyucu odak yönetimini bozabilir; önce rol/odak ele alınmadan yapılmamalı.
- P3-8 "ipucu ilk 3 açılışta": sayaç saklama yeni durum; azıcık kazanç, ipucunu başlığın altına koymak yeter.
- P1-8 "Sil gizli menüde": silmeyi gizlemek ekran okuyucu ve az gören için bulunmaz yapar; ikincil ama görünür kalsın.
- P3-7 "popüler/son çalıştırıldı daire altı yazı": 56px dairede ek metin büyük yazıda taşar; satır eklenirse yatay listeyi dikeyleştirmek gerekir.

## Partilerin kaçırdığı erişilebilirlik eksikleri (kodla doğrulandı)
A. * Haftalık noktalar yalnızca renk taşıyor, etiketsiz: `dayDot` 22px, dolu/boş renk, `typeOf(done.type).color` (SportScreen.tsx:287-296, 504). Ekran okuyucu "Pzt, yapıldı, Yürüyüş" duymaz.
B. * `Chip` ve `Button` (ui.tsx:61-122) `accessibilityRole`/`accessibilityState` taşımıyor; seçili/pasif durum yalnızca renk. Sistem genelinde SportScreen/GymMode'daki Chip'lerde (GymModeScreen.tsx:545) etkili. Chip dikey dolgu 7 (ui.tsx:328): ~34px, 44'ün altında olabilir (doğrulanmadı: font ölçeği).
C. * GymMode set tablosunda hedefler küçük: seti sil `width: 26` + hitSlop 8 (GymModeScreen.tsx:811, ~42px); tamam kutusu 24x24 + hitSlop 6 (:1029, ~36px); ikisi yan yana, yanlış dokunma riski. Ter/tek elle zor.
D. * Çıkış butonları etiketsiz: "İptal" (GymModeScreen.tsx:485) ve SportDayDetail kapat (SportDayDetail.tsx:37) role/label yok; hitSlop var ama "button" rolü yok. Düzenleyici (SportScreen.tsx:241) ve sil (:328) aynı.
E. * Kırmızı "Çık" düğmesi ham renk `#2A0A0A` (GymModeScreen.tsx:913), `colors.bad` zemin üstünde. Tasarım sistemi kuralı ihlali (ham renk) ve koyu/açık temada kontrast ölçülmedi (doğrulanmadı). `s.exitBtn` ayrıca rol/etiket taşımıyor (:528). Seansı bitirmek en sık eylem, ekranın tepesinde: tek elle zor.
F. Çok küçük yazı: bölüm etiketi 10.5, set başlığı 9.5, hedef 11.5 (GymModeScreen.tsx:916, 984, 938). Sabit boyut; büyük yazıda satır kayması ve Almanca/Arapça uzun metinde kırpılma riski (areaLabel numberOfLines=1: SportScreen.tsx:205). Bölge daireleri 56px, ad tek satır.
G. Yatay kaydırma keşfedilebilirliği: bölge daireleri ve tür çipleri `showsHorizontalScrollIndicator={false}` (SportScreen.tsx:189, 263); kenar kırpması/ok yok. Ekran okuyucuda ve fare/klavye kullanıcısında gizli seçenekler.
H. GymMode giriş alanları ham `TextInput` (GymModeScreen.tsx:731-790), `Field` değil (kural ihlali). Etiketleri iyi (A11y metinleri var, olumlu); ama klavye kapatma yolu `doneBar` ile mi karşılandı, GymModeScreen dosyasında eşleşme var, ayrıntı doğrulanmadı. Hareket başına 3 giriş + 2 düğme dar ekranda yan yana.
Olumlu (kanıtlı): konum sekmesi `tab` rolü (SportScreen.tsx:179), bölge `selected` (:199), kayıt `checkbox` (:311), set tamam kutusu (GymModeScreen.tsx:801), giriş etiketleri (:740-788), RTL desteği (i18n/index.ts:33, 155).

## Erişilebilirlik açısından en önemli 5 eksik
1. D+E: Seansı bitirme/kapatma düğmeleri etiket ve rolsüz, ham renk (GymModeScreen.tsx:485, 528, 913).
2. C: Set sil ve tamam hedefleri 44px altı, yan yana (GymModeScreen.tsx:811, 1029).
3. A: Hafta noktaları renk-tek-başına, etiketsiz (SportScreen.tsx:287-296).
4. B: Chip/Button rol ve durum bilgisi yok (ui.tsx:61-122).
5. Kayıt sonrası duyuru/geri bildirim yok (P3-1; SportScreen.tsx:130-138).
(F ve G beşinciye yakın; ölçü cihazda doğrulanmalı.)

## Karar gerekir
- Dokunma hedefi alt sınırı (44 mi): tasarım kararı, sayı uydurulmadı.
- Kontrast eşiği ölçümü: cihaz/araçla yapılmalı.

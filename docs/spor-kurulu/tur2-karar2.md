# Tur 2 - Karar Verici 2: Uzun süreli kullanıcı temsilcisi (spor)

Bakış: haftalarca/aylarca düzenli kullanan. Kaynak: yalnızca tur1-parti1/2/3.md (kod okunmadı, kanıt yolları partilerin kendi bulgularından). Uydurma yok; sayı önerilmedi.
Başlıklar: 1 Kullanışlı, 2 Kullanıcı dostu, 3 Bağlama (sağlıklı mı), 4 İş doğruluğu, 5 Mini, 6 Geçiş/merak, 7 Diğer.

## Puanlar (1-5)

### Parti 1 - Sadelik ve güven
1. Kullanışlı 4 - 12 eksik, akış izi tam; ana eksik (GymMode kaydı) yakalanmış (store.tsx:419, SportScreen.tsx:95-108).
2. Dost 5 - Başla 3 dokunuş, 3 çıkış yolu, zorunlu mod sorusu en ince ayrıntıya kadar (SportScreen.tsx:150-337, GymModeScreen.tsx:415-500).
3. Bağlama 2 - kapsam dışı sayılmış; yalnızca "güven kaybı" dolaylı; geçmişe dönüş yolu (madde 10) var ama bağ olarak çerçevelenmemiş.
4. Doğruluk 3 - done:false, gün kayması, süre uyuşmazlığı var; UTC tarih ve senkron hiç yok (Mini.tsx:1214-1223, mini/index.ts:100).
5. Mini 4 - en ayrıntılı Mini bölümü: done:false, programDay, geçmiş görmeme, geri al (Mini.tsx:1209-1336, mini/index.ts:92-97).
6. Geçiş 3 - üç dokunuş ve ayrıntı->başlangıç kopukluğu görülmüş; merak yönü yok (SportDayDetail.tsx:22-30).
7. Diğer 3 - ağrıda bırakma güvenliği iyi (GymModeScreen.tsx); performans, senkron, erişilebilirlik yok.

### Parti 2 - Derinlik ve doğruluk
1. Kullanışlı 4 - seans->Workout kopukluğunu etkileriyle (seri, widget, hedef) kanıtlamış (achievements.ts:86, widgetSync.ts:77).
2. Dost 2 - kullanıcı deneyimine neredeyse hiç bakmamış; yalnızca "sıra sıfırlandı" ipucu notu.
3. Bağlama 2 - yalnızca psikoloji notu; bağlılık konusu işlenmemiş (belge okunmamış, kendisi yazmış).
4. Doğruluk 5 - UTC tarih, nextDay -1 sarma, toggle, tek blob senkron: uzun vadeli veri bozulmasını tek başına bulan parti (GymModeScreen.tsx:191, utils.ts:25, sync.ts:78-82).
5. Mini 4 - sessiz atlama, tekrar koruması, enum kayması, toggle (Mini.tsx:1212,1232,1294; index.ts:97).
6. Geçiş 2 - yalnızca Başlangıç ile Bugün kartı günü uyuşmuyor (GymModeScreen.tsx:188).
7. Diğer 5 - senkron, bayat `today`, performans, şema doğrulaması; "doğrulanmadı" dürüstçe işaretli (store.tsx:720-754, SportScreen.tsx:90).

### Parti 3 - Merak ve bağlılık
1. Kullanışlı 3 - "Son: 40 kg x 8", önceki karşılaştırma gerçek fayda; ama seans->Workout kopukluğunu görmemiş (SportDayDetail.tsx:59-62).
2. Dost 4 - boş durum, tek cümle değer, nötr onay dili (SportScreen.tsx:163-164, 279-300, 303).
3. Bağlama 5 - seri/rozet/baskı yok kuralı, karanlık örüntü kontrolü, "kalan gün" tuzağı uyarısı; geri dönüş nedeni = kendi verisi.
4. Doğruluk 2 - doğruluk sorunlarını kaçırmış; "Program günü 2/4" kırılgan nextDay'e yaslanıyor (SportScreen.tsx:99-108).
5. Mini 3 - tek ipucu satırı ve proaktif olmama ilkesi doğru ama keşfedilebilirlik dışında az (sport.ts:484, Mini.tsx:279).
6. Geçiş 5 - modal zinciri, Animated, nötr animasyon, bölge "son çalıştırıldı" (SportScreen.tsx:341-401, SetupRail.tsx:113-128).
7. Diğer 3 - OTA kısıtına dikkat; erişilebilirlik, senkron, performans yok (CLAUDE.md OTA kısıtı).

## Kazanan oyu: Parti 2
Gerekçe: aylar sonra kullanıcıyı kaybettiren şey sıkıcılık değil yanlış/kaybolan veridir; UTC günü, sessiz sıra sıfırlanması ve son-yazan-kazanır senkronu yalnızca bu partide var, diğerlerinin önerileri ("Son: 40 kg", "2/4") ancak veri doğruysa anlamlı.

## Birleşik eksik listesi (tekrarsız, öncelikli)
[P1/P2/P3 = kaynak parti ve madde]

### Kritik
K1. GymMode seansı Workout "yapıldı" olmuyor: hafta sayısı, sıradaki gün, seri, widget güncellenmez; çift kayıt. (P1#1, P2#2; store.tsx:419-427, SportScreen.tsx:95-108)
K2. Senkron tek blob, son yazan kazanır; çevrimdışı/iki cihazda yapıldı işaretleri ve seanslar kaybolabilir; kuyruk/yeniden deneme doğrulanmadı. (P2#8; sync.ts:78-82). Partinin "yüksek"i, benim "kritik"im; sessiz veri kaybı olduğu için.
K3. GymMode tarihi UTC (toISOString): TR'de 00:00-03:00 arası seans önceki güne, pazartesi sınırında yanlış haftaya yazılır. (P2#1; GymModeScreen.tsx:191, utils.ts:25) Parti "yüksek"; sessiz ve tekrarlayan olduğu için kritik sayıyorum.

### Yüksek
Y1. Program günü ad metniyle tutuluyor; gün silinince/adı değişince sıra başa sarar, eski kayıtlar bağsız kalır (programDay kimliği). (P2#4; SportScreen.tsx:103-106)
Y2. Dokunulan/sıradaki gün GymMode'a taşınmıyor, hep programDays[0]. (P1#2, P2#3; SportDayDetail.tsx:22-30, GymModeScreen.tsx:187-193)
Y3. Mini: geçmiş fiil done:false, workout_done toggle, başarısızlık sessiz, programDay yok, "ne eklendi/geri al" yok. (P1#3,#Mini, P2#5,#6,#7; Mini.tsx:1212-1233)
Y4. Eski günü görme/düzeltme yolu yok; geçmiş haftalar görülmüyor; günde iki kayıt tek nokta. (P1#10, P3#9; SportScreen.tsx:90,284,303) Parti 1 orta, Parti 3 düşük demiş; uzun süreli için yüksek.
Y5. Gün ayrıntısında/bitişte "son yaptığın" ve "geçen sefer/bu sefer" yok (yalnızca kullanıcının kendi verisinden). (P3#2,#3; SportDayDetail.tsx:59-62)
Y6. Kayıt sonrası nötr onay ve "Geri al" yok. (P3#1; SportScreen.tsx:130-138, GymModeScreen.tsx:449-452) Parti "kritik"; ben yüksek (bkz. katılmadıklarım).
Y7. Antrenmanda ağrı için "bu hareketi bırak" yolu yok. (P1#7; GymModeScreen.tsx)
Y8. Ana ekran yoğun, Başla düğmesi yok (3 dokunuş), hafta sayısı iki kez. (P1#5; SportScreen.tsx:150-337)

### Orta
O1. Program ilerlemesi ("Program günü n/m") yok; yalnızca Y1 çözülünce güvenilir. (P3#4)
O2. Bayat `today` (gece yarısı/ön plana gelme). (P2#9; SportScreen.tsx:90)
O3. Süre kuralı arayüz 1-600, Mini 5-300; sınır karar gerektirir. (P1#4)
O4. Mini enum'u elle kopya; dağıtım kontrol listesi veya tek kaynak. (P2#6; index.ts:97)
O5. Çıkış üç yol/üç sonuç; "Bitir" ve "Sonra devam" ayrımı. (P1#8)
O6. WorkoutSheet plan-kayıt karışıklığı, 8 haftalık tekrarın toplu silmesi yok. (P1#11)
O7. Boş durum değer cümlesi, programsızken "0/4" gizlenmeli. (P3#5)
O8. Mod sorusu hatırlanmalı. (P1#9)
O9. Restore'da şema doğrulaması yok. (P2#8; store.tsx:720)

### Düşük
D1. Konum sekmesi iki iş + varsayılan `home`. (P1#6)
D2. Performans (useMemo, tam yazma); önce ölçülmeli. (P2#10)
D3. Animasyon/geçiş cilası. (P3#6)
D4. Bölge dairesinde "son çalıştırıldı", dinamik öneri. (P3#7)
D5. Mini ipucu konumu, kurulumda sakatlık sorusu (doğrulanmadı). (P3#8, P1#12)

## Uzun süreli kullanıcı için en önemli 5
1. K1 GymMode seansı -> Workout (tek doğru kaynak)
2. K2 Senkron çakışma/veri kaybı
3. K3 UTC tarih kayması
4. Y1 programDay kimliği (kayıtlar zamanla bozulmasın)
5. Y4 Geçmişi görme ve düzeltme (ilerleme görme, Y5 ile birlikte)

## Katılmadıklarım
- P3#1 "kritik": kayıt sessizliği can sıkıcı ama veri kaybı değil; yüksek.
- P3#4 "yüksek": program sayacı Y1 çözülmeden yanlış gösterir; orta, Y1'e bağlı.
- P1#10 "orta": geçmiş düzeltmesiz bir günlük hata aylarca haftalık özeti bozar; yüksek.
- P3#6, #7 (animasyon, dinamik öneri): bağlılık için değil cilâ; düşük. Düzenli kullanıcıyı tutan şey doğru ve görülebilir geçmiştir.
- P1#6 (konum sekmesi) tek başına orta değil; düşük.
- P2#10 performans düşük: katılıyorum, ölçüm yok; önceliklendirme yapılmamalı.
- P3 "Popüler seçimler" ve 28 gün/kademeli yoğunluk: katılıyorum, uydurma olur; antrenör onayı olmadan eklenmesin.
- Hiçbir partinin "doğrulanmadı" dediği maddeyi (P1#12, P2#8 kuyruk, P2#9 today kaynağı) kanıtlanmış saymadım.

## Karar gerekenler (ürün/antrenör)
Süre sınırları, haftalık hedef varsayılanı, seansın "yapıldı" sayılma eşiği, gymSession-Workout bağı ve gün kimliği için şema değişikliği (sync etkisi).

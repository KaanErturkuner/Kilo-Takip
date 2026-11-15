# Tur 1 - Parti 2: Derinlik ve doğruluk (spor sistemi)

Kapsam: kayıt/program tutarlılığı, tarih sınırları, senkron, Mini, performans. Yalnızca okundu; kod değişmedi. Sayı önerilmedi. Okunmayan yerler "doğrulanmadı".

## 1. GymModeScreen UTC tarihiyle kayıt açıyor (YÜKSEK)
- Kanıt: src/screens/GymModeScreen.tsx:191 `new Date().toISOString().slice(0, 10)`. src/utils.ts:25 yorumu toISOString'in UTC'ye kaydırdığını belirtip kaçınıyor; SportScreen ve Mini yerel `todayKey()` kullanıyor.
- Etki: TR (UTC+3) 00:00-03:00 arası başlayan seans önceki güne yazılır. Gün/hafta sayımı, "bu hafta" ve pazartesi sınırındaki seans yanlış haftaya düşer.
- Çözüm: `todayKey()` kullan. Taslak (gymDraft) eski tarihle devam ediyorsa tarih değişimini kullanıcıya göster (doğrulanmadı: taslak yaşam süresi).

## 2. Antrenman seansı bitince Workout "yapıldı" olmuyor, sıradaki gün ilerlemiyor (KRİTİK)
- Kanıt: GymModeScreen.tsx:451 yalnızca `finishGymSession` çağırıyor; `upsertWorkouts`/`toggleWorkoutDone` yok (grep: bu ikisi yalnızca SportScreen, WorkoutSheet, HomeScreen, Mini'de). SportScreen.tsx:99-108 `nextDay` yalnızca `Workout.done && programDay` bakıyor, gymSessions'a bakmıyor.
- Etki: Gym modunda tamamlanan antrenman haftalık hedefe (SportScreen.tsx:95 `weekDone`), serilere (achievements.ts:86) ve widget'a (widgetSync.ts:77) yansımaz; "Bugün" kartı aynı günü önermeye devam eder. Kullanıcı aynı işi iki kez kaydetmek zorunda kalır.
- Çözüm: Seans bitince aynı tarih+programDay için tek Workout upsert (done:true, duration=bitiş-başlangıç, gymSession ile bağ için `Workout.sessionId` alanı - tip ve senkron etkisi için karar gerekir). Bugün zaten planlı kayıt varsa onu done yap, yenisini ekleme.

## 3. "Başlangıç" ile Bugün kartı farklı günü açıyor (YÜKSEK)
- Kanıt: GymModeScreen.tsx:188 `programDays[0]` (hep ilk gün). SportScreen.tsx:99 `nextDay` döngüsel sıradaki günü hesaplıyor. Bu sıra GymModeScreen'e parametre olarak verilmiyor (doğrulanmadı: çağıran yerde prop var mı; GymModeScreen imzası yalnızca `onClose`).
- Etki: Ana ekran "Pull" diyor, Gym modu "Push" ile açılıyor; kullanıcı fark etmezse yanlış gün kaydolur.
- Çözüm: `nextDay`/bugünkü planlı kayıt mantığını ortak bir fonksiyona (ör. src/programGen.ts veya yeni yardımcı) al; hem SportScreen hem GymModeScreen aynısını çağırsın. Bugün planlı kaydın programDay'i önceliklidir.

## 4. nextDay belirsizlikleri: aynı tarih, silinen/yeniden adlandırılan gün (ORTA)
- Kanıt: SportScreen.tsx:103 `w.date > last.date` - aynı tarihte iki yapılmış kayıtta ilki kazanır (sıra byDateAsc, kararsız). :106 `findIndex` bulamazsa -1 -> `program[0]`.
- Etki: Program düzenlenip gün silinince/adı değişince sıra sessizce başa sarar; eski kayıtlardaki `programDay` metni artık hiçbir güne bağlanmaz (kayıtlar `dayTitle(programDay)` ile adı serbest metin gösteriyor: SportScreen.tsx:59, HomeScreen.tsx:366).
- Çözüm: Programa kalıcı gün kimliği (id) ekle, `programDay` ad yerine id tutsun (geçiş için eski adı eşleştir; veri taşıma karar gerektirir). Kısa vadede: eşleşme yoksa son yapılan kaydın gün sırasını `date` sonra `id` ile deterministik yap ve kullanıcıya "sıra sıfırlandı" ipucu göster.

## 5. Mini: tanınmayan/başarısız komut sessizce atlanıyor, geri bildirim yok (YÜKSEK)
- Kanıt: Mini.tsx:1212 geçersiz tür `break`; :1232 hedef yoksa `break`; :1294 id yoksa `break`. `done.push` yalnızca başarıda. Başarısızlık için kullanıcıya ayrı mesaj olduğu doğrulanmadı (üstteki döngü okunmadı).
- Etki: "Dün koşu yaptım" geçersiz tarih/tür yüzünden düşerse Mini yine başarıyı ima edebilir ya da hiçbir şey demez; kullanıcı kaydın var sandığı için veri kaybı hissi.
- Çözüm: Atlanan her eylemi `skipped` listesine yaz ve yanıtta "X eklenemedi" göster. workout.done'da hedef yoksa "o gün yapılmamış antrenman yok" de.

## 6. Mini workout.add: programDay yok, tekrar koruması yok, sunucu enum'u elle kopya (ORTA)
- Kanıt: Mini.tsx:1214-1222 kayıt `programDay` içermiyor; aynı gün/aynı tür kontrolü yok. Sunucu enum'u supabase/functions/mini/index.ts:97 elle yazılmış 13 tür; istemci kabul listesi WORKOUT_TYPES'tan (Mini.tsx:1211). Şu an ikisi aynı 13 anahtar (src/workouts.ts:16-39). Yorum "yeni tür eklenince Mini öğrenir" yalnızca istemci için doğru: yeni tür eklenip fonksiyon yeniden dağıtılmazsa model türü enum dışı görür.
- Etki: Mini ile eklenen "push" kaydı programdaki Push gününe bağlanmaz -> nextDay ilerlemez; çift mesaj çift kayıt üretir. Enum kayması dağıtım ayrı olduğu için (OTA vs edge function) olası.
- Çözüm: workout.add'e isteğe bağlı program günü eşleştirme (tür == typeFromDayName) ve aynı gün aynı tür yapılmamış kayıt varsa yeniden kullan. Enum için: edge function dağıtım kontrol listesine "WORKOUT_TYPES değişince index.ts güncelle" maddesi, ya da tür listesini tek dosyadan üret (Deno ile paylaşım doğrulanmadı).

## 7. workout.done bir geçiş (toggle), idempotent değil (ORTA)
- Kanıt: Mini.tsx:1233 `toggleWorkoutDone`; store.tsx:353 `done: !x.done`. `which` ile kimlik verilirse :1231 yapılmış kaydı da bulur ve geri alır.
- Etki: Aynı komutun tekrarı veya kimlikle çağrı yapılmış bir kaydı yapılmamışa çevirir.
- Çözüm: `setWorkoutDone(id, true)` ekle (store'a tek satır) ve Mini onu kullansın.

## 8. Senkron: tüm veri tek blob, son yazan kazanır (YÜKSEK, kısmen doğrulanmadı)
- Kanıt: src/sync.ts:78-82 tüm snapshot'ı `upsert` ediyor; çakışma birleştirmesi yok. Çekme yalnız `updated_at` döndürüyor (:71). Workouts snapshot'ta var (sync.ts:32, store.tsx:694). Restore tarafı store.tsx:720-754 yalnızca sıralayıp yazıyor.
- Etki: İki cihazda veya çevrimdışı düzenlemede eski cihaz bulutu ezebilir; spor kayıtları (yapıldı işaretleri, gym seansları) sessizce kaybolur. Çevrimdışı kuyruk/yeniden deneme olduğu doğrulanmadı (store.tsx:827-881 okunmadı).
- Çözüm: Kayıtlara `updatedAt` ekleyip id bazlı birleştirme (workouts, gymSessions); silinenler için tombstone. Alan eklenmesi tür/sync değişikliği gerektirir; karar gerekir. Yeni alanlar (programDay vb.) snapshot'ta serbest JSON olduğu için kendiliğinden taşınır, ancak restore'da şema doğrulaması yok (store.tsx:720).

## 9. Saat dilimi/gün sınırı: 'today' bayatlaması (ORTA, doğrulanmadı)
- Kanıt: SportScreen.tsx:90 `useMemo(..., [workouts, today])`; `today` kaynağı okunmadı. Gece yarısını geçen açık uygulamada `today` yenilenmiyorsa "Bugün", hızlı kayıt ve hafta bayat kalır (SportScreen.tsx:136 `date: today`).
- Çözüm: Uygulama ön plana gelince (AppState) ve gece yarısında `today`'i güncelle.
- Hafta başlangıcı pazartesi ve tutarlı (utils.ts:198-202; SportScreen, HomeScreen, water, reportBuild aynı fonksiyon). Sorun yok.

## 10. Performans (DÜŞÜK)
- Kanıt: SportScreen.tsx:95 `weekDone` her render'da tüm workouts'ı tarıyor (useMemo yok); :99-108 nextDay tüm listeyi tarıyor; store.tsx:334-356 her değişiklikte tüm diziyi sıralayıp tam yazıyor (`save`). Bir dizi bölünmüş render ve büyük liste ölçümü yapılmadı (doğrulanmadı).
- Etki: Yıllar sonra binlerce kayıtta ölçülebilir; şu an gözle görünür sorun kanıtlanmadı.
- Çözüm: weekDone/nextDay'i `useMemo`; tarih -> kayıt haritası (todays, hafta) tek kez; upsert'te sıralamayı yalnızca tarih değiştiyse yap. Önce ölçün.

## Karar gerekenler (sayı önerilmedi)
- Seans süresinin Workout.duration'a nasıl yazılacağı; "yapıldı" sayılması için en az set eşiği (knowledge/antrenman.md'de karşılığı doğrulanmadı -> antrenör kararı).
- Program gün kimliği geçişi ve gymSession-Workout bağı için şema değişikliği.

## Psikoloji notu
docs/inovasyon/psikoloji-spor-diyet-ana-2026-11-05.md bölüm 3.2 okunmadı (zaman sınırı); "sıra sıfırlandı" ve Mini hata iletilerinin dili yargılayıcı olmamalı - doğrulanmadı.

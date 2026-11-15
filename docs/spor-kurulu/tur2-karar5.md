# Spor Kurulu - Tur 2 - Karar Verici 5: Güvenlik ve etik

Bakış: sağlık sınırları, veri, karanlık örüntü, yeme bozukluğu riski. Sağlık iddiası yok. Kaynak: 3 parti dosyası, knowledge/antrenman.md bölüm 7 (onay bekliyor), psikoloji belgesi 3.2 (S4, S5: ağrı check-in, "dur/bırak" dili), kod okuma. Çalıştırma yok; okunmayanlar "doğrulanmadı".

## 1. Puanlar (1-5)
| Başlık | P1 Sadelik/güven | P2 Derinlik/doğruluk | P3 Merak/bağlılık |
|---|---|---|---|
| 1 Kullanışlı | 4: kayıt-seans kopukluğunu buldu (store.tsx:419) | 4: aynı bulgu + UTC, nextDay | 3: geri bildirim, "son yaptığın" fikirleri |
| 2 Kullanıcı dostu | 5: 3 dokunuş, mod sorusu, çıkış belirsizliği | 2: arayüz ele alınmadı | 3: boş durum, geçiş |
| 3 Bağlama (sağlıklı mı) | 3: bağlanma ele alınmadı | 2: ele alınmadı; "sıra sıfırlandı" dili yargılayıcı olmasın notu var | 5: seri/rozet/sayaç yasağı, SportScreen.tsx:9 nötr dil teyidi |
| 4 İş ve doğruluk | 4: Mini done:false, ağrı yolu yok | 5: senkron, tarih, toggle (sync.ts:78) | 3: "popüler" yasağı doğru, işlevsel kapsam dar |
| 5 Mini | 4: workout araçları, geri al gerekliliği | 4: sessiz atlama, enum kayması | 2: tek ipucu satırı |
| 6 Geçiş/merak | 3: Ayrıntı>Başlangıç>mod zinciri | 1: kapsam dışı | 4: Animated, aynı modalda içerik |
| 7 Güven/perf/erişim/bakım | 4: ağrı, sakatlık adımı sorusu (#7, #12) | 4: performans, saat dilimi, ama psikoloji 3.2 okunmadı | 3: proaktif olmama ilkesi iyi, ağrı hiç yok |

## 2. Kazanan oyu
**Parti 1**: tek ağrıda-bırakma boşluğunu (#7) ve sakatlık adımının atlanabilirliğini (#12) yakalayan parti; güvenlik açısından en yakın olan. Parti 2'nin senkron bulgusu da güçlü ama ilişkili kod bakışım onu tamamlıyor (aşağıda).

## 3. Birleşik eksik listesi (tekrarlar çıkarıldı). Uzman = antrenör/uzman onayı gerekir mi
(G5) = güvenlik/etik açısından en önemli 5.

### Kritik
1. (G5) **Ağrıda dur/bırak yolu yok, ağrı check-in yok.** Kaynak P1#7; GymModeScreen.tsx'te "ağrı" metni yok; psikoloji 3.2 S4/S5 aynı şeyi ister. Çözüm: hareket menüsünde nötr "Bırak, ağrı var" + seans sonu check-in, "uzmana danış" çıkışı. Uzman: EVET (eşik/metin; trafik ışığı knowledge'a bağlanmalı, şu an karşılığı yok).
2. (G5) **Sakatlık kısıtı GymMode ve serbest metin programda uygulanıyor mu: doğrulanmadı, sızıntı olası.** `cautionAllowed` yalnız programGen.ts:224,627, ExercisePicker.tsx:55, ProgramEditorScreen.tsx:205'te; GymModeScreen.tsx ve `parseProgramText` yolu (SportSetupScreen.tsx:290) kısıt aramasında görünmüyor. antrenman.md bölüm 7: "filtrenin sızması kabul edilemez". Çözüm: serbest/elle eklenen hareket kısıtlı bölgeyi zorluyorsa uyarı (engelleme değil, kullanıcıya bilgi). Uzman: EVET (bölüm 7 hâlâ onay bekliyor; el bileği hareketleri tanımsız).
3. (G5) **Çıkış (signOut) bekleyen veriyi kaydetmeden yerel kopyayı siliyor.** SettingsScreen.tsx:201 doğrudan `signOut()`; auth.tsx:86-88 `wipe()`; push 2,5 sn gecikmeli, tek deneme, yeniden deneme yok (store.tsx:838-853). Çevrimdışıyken çıkan kullanıcının seansları kalıcı kaybolur; ekrandaki metin "bulutta duruyor" diyor, yanlış olabilir. Çözüm: çıkıştan önce `syncNow`, başarısızsa uyarı ve çıkışı engelle/onaylat. Uzman: HAYIR.
4. **GymMode seansı Workout'a yazılmıyor** (P1#1, P2#2). Veri bütünlüğü ve yanlış "yapılmadı" sinyali. Uzman: HAYIR (eşik set sayısı için EVET, P2 karar bölümü).

### Yüksek
5. (G5) **Sporda kalori baskısı ve uydurma hedef.** `commit` plan yoksa `targets: { kcal: 2000, protein: 120, carbs: 200, fat: 60 }` yazıyor (SportSetupScreen.tsx:302); knowledge'da karşılığı yok. Sporda kurulum tahmini "kcal" gösteriyor (SportSetupScreen.tsx:258-261, 785); set başına kcal alanı ve otomatik kcal (GymModeScreen.tsx:386, 422). Dil: "Yağ yakımı için 25-35 dk" (sport.ts:205), "yağ yakma seçeneği" (exercises.ts:346). Yakılan kalorinin yemeğe "geri yeme" ile bağlandığı bulunmadı (grep boş), diyet tarafı doğrulanmadı. Çözüm: sahte 2000 hedefi kaldır; kcal gösterimini tahmin olarak etiketle, kapatılabilir yap, "yağ yakımı" dilini nötr hareket diline çevir. Yeme bozukluğu riski: İŞARETLİ. Uzman: EVET.
6. **Mini yanlış kayıt: geçmiş fiilde done:false, sessiz atlama, toggle ile geri alma** (P1#3, P2#5,#7). Sağlık olmayan ama güveni bozan; geri al/özet satırı eksik. Uzman: HAYIR.
7. **Senkron: tek blob, son yazan kazanır, birleştirme yok** (P2#8). Sync.ts:78-82. Uzman: HAYIR.
8. **Sakatlık adımı atlanabilirliği belirsiz** (P1#12); güvenlik filtresi boş girişte çalışmaz. Çözüm: özet adımında tek satır "Ağrın var mı? (atlayabilirsin)". Uzman: EVET (metin).
9. **HIIT/yoğun kardiyo yeni başlayana ve sakatlık işaretliye verilmesi tanımsız** (antrenman.md bölüm 8). Kod: sprint/burpee beginner:false, advanced; koşu `stress: knee` (exercises.ts:347-348). Uzman: EVET.
10. **Seans başı gün tutarsızlığı, UTC tarih** (P1#2, P2#1,#3): yanlış gün/hafta kaydı; güvenliği dolaylı etkiler (yanlış gün programı). Uzman: HAYIR.

### Orta
11. Sakatlık metni Mini'ye (LLM) gidiyor (SportSetupScreen.tsx:271-276, miniAnalyze.ts:49); sağlık verisi. Edge function `verify_jwt` açık (mini/index.ts:14). Kullanıcıya bilgi/rıza metni var mı: doğrulanmadı. Uzman: HAYIR (hukuk/gizlilik metni için insan).
12. Oturum belirteci AsyncStorage'da (supabase.ts:16). Uzman: HAYIR. Yerel şifreleme yok; SecureStore yeni native paket demek (CLAUDE.md kısıtı), karar gerekir.
13. Eski gün düzeltme yolu yok (P1#10), kayıt sonrası geri al yok (P3#1). Uzman: HAYIR.
14. Çıkış/vazgeç/sil üç yol, mod sorusu, Mini süre kuralı farkı (P1#4,#8,#9). Uzman: süre sınırı EVET.
15. Dil: seri/rozet/sayaç eklenmesine karşı koruma. Şimdilik temiz (P3). Program günü sayacı, süreye bağlanırsa sahte aciliyet: yapma. Uzman: HAYIR.
16. nextDay ad bazlı, gün silinince sıra başa sarar; mesaj yargılayıcı olmamalı (P2#4). Uzman: HAYIR.

### Düşük
17. Ana ekran yoğunluğu, konum sekmesi karışıklığı, boş durum, haftalık nokta, animasyon (P1#5,#6; P3#5,#6,#9). Uzman: HAYIR.
18. Performans (P2#10), Mini ipucu yeri (P3#8), WorkoutSheet plan/kayıt ayrımı (P1#11). Uzman: HAYIR.

## 4. Güvenlik ve etik: en önemli 5
1. Ağrıda dur/bırak ve check-in yok (#1)
2. Sakatlık kısıtı yalnız üretimde; GymMode/serbest metin yolu doğrulanmadı (#2)
3. signOut bekleyen veriyi kaydetmeden siliyor (#3)
4. Sporda uydurma 2000 kcal hedefi, kcal ve "yağ yakımı" dili: yeme bozukluğu riski işaretli (#5)
5. Sakatlık metni LLM'e giderken bilgilendirme ve gizlilik, token saklama (#11, #12)

## 5. Partilerin kaçırdığı (kodla eklenen)
#3 (signOut), #5 (SportSetupScreen.tsx:302 sahte hedef, kcal gösterimi, yağ yakımı dili), #2 (kısıt kapsamı), #9, #11, #12. Üç parti de sakatlık filtresini ve kalori baskısını değerlendirmedi; P2 psikoloji belgesini okumadı, P1 geri çağırdı ama tekrar okumadı.

## 6. Karar gerekir (sayı önerilmedi)
Ağrı eşikleri ve metni, HIIT kuralı, kcal gösteriminin varsayılanı, set eşiği: antrenör/uzman. Yeni native paket gerektirenler (SecureStore): rapor.

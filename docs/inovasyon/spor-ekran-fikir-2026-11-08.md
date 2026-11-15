# Spor ekranı: üç tasarım yönü (2026-11-08)

Rol: inovasyon-fikir-uretici. Kod yazılmadı, uygulama dosyası değiştirilmedi.
Girdiler: `spor-arastirma-2026-11-08.md` (rakip + 5 görsel kalıbı), psikoloji raporu §3.2 (S1–S7),
`knowledge/antrenman.md` (çoğu bölüm onay bekliyor), `Mini.tsx` (INTENT 142–150, `workout.add` 1206–1222),
`SportScreen.tsx` yapısı, `programGen.ts`, `exercises.ts` PLACES, `types.ts` Workout, `workouts.ts` WORKOUT_TYPES.

## 0. Mevcut durum (kısa)

- `SportScreen.tsx`: başlıkta "Salondayım / Gym modu" (`setGymOpen`), devam kartı (resume), haftalık hedef
  `GoalRing`, seri (takvim günü bazlı, 185–199; psikoloji S1'e göre riskli), ay özeti, takvim, gün listesi,
  en altta `ProgramCard` → `SportSetupScreen` (içinde `SetupRail` çizgi animasyonu). `StepsCard` ayrı bileşen.
- Korunacak tek parça: `SetupRail` (program kurulum çubuğu animasyonu). Geri kalan bilgi mimarisi silinecek.
- Veri: `Workout = { id, date, type: string, programDay?, time?, duration?, note?, done }`. `type` serbest
  string; `typeOf()` bilinmeyen anahtarı "Diğer"e düşürüyor. Mesafe, yoğunluk, ağrı alanı yok.
- Mini: `workout.add` yalnızca push/pull/leg/pushpull/cardio/other kabul ediyor, diğerini sessizce atlıyor
  (`break`, kullanıcıya hata dönmüyor). `workout.done` var. Plan kurma eylemi yok.
- Program üretici yalnızca kuvvet split'leri üretiyor; konum `gym | home | bodyweight`. Pilates, koşu,
  tenis için üretim mantığı ve `knowledge` kuralı yok.

## Ortak veri kararı (üç yönü de etkiler) — KARAR GEREKİR

Kalistenik, pilates, koşu, yüzme, tenis, yürüyüş, bisiklet için yeni `type` anahtarları.
- **Seçenek V1 (önerilen):** `WORKOUT_TYPES`'a yeni anahtarlar + `Workout`'a isteğe bağlı alanlar
  (`distanceKm?`, `effort?: 'hafif'|'orta'|'zor'`, `pain?: 0–10`). `type` zaten string olduğu için şema
  göçü yok; Mini'deki kabul listesi `WORKOUT_TYPES` anahtarlarından türetilir. Yalnız .ts/.tsx → **OTA uygun.**
- Uyumluluk riski: sahadaki eski sürüm yeni anahtarı "Diğer" gösterir (çökmez, `typeOf` yedeği var).
  Yeni alanlar eski sürümde senkronda düşer mi, korunur mu: `sync.ts` / Supabase sütun yapısı
  **doğrulanmadı** — data-sync ajanı kontrol etmeli. Sütunlu tabloysa sunucu tarafı göç gerekir (OTA dışı iş).
- Yeni türlerin varsayılan süreleri (`duration`) bir antrenman kararıdır → `knowledge/antrenman.md`'ye
  insan eklemeli; ajan uydurmaz.

---

## Yön 1 — "Bugün tek düğme" (Koç akışı)

**İş:** A'nın "bugün ne yapacağım" sorusunu tek bakışta cevaplamak; B'nin "kaldığım yerden devam".
Görsel 2 ve 5 kalıbı: tek büyük eylem, program içindeki ilerleme.

**Bölümler (üstten alta):**
1. **Bugün kartı** (ekranın yarısı): bugünün program günü adı, hareket sayısı, tahmini süre, tek düğme
   "Başla" → `GymModeScreen`. Dinlenme günüyse "Bugün dinlenme" + küçük "Yine de bir şey yaptım" bağlantısı.
2. **Program şeridi:** `SetupRail` çizgisi ilerleme göstergesi olarak yeniden kullanılır (Hafta 2 · Gün 3/3).
   Dokunuş → program ayrıntısı.
3. **Hafta X / Y halkası** (S1, S2): seri yok. Dokunuş → haftanın günleri, yapılmayanlar nötr "yapılmadı" (S3).
4. **Son seans tekrarı:** "Geçen salıyı tekrarla" (Strava "seans kopyala" kalıbı). Tek dokunuş → aynı hareketler.
5. Program yoksa 1–4 yerine tek kart: "Programın yok. Mini'yle 3 soruda kuralım" + "Kendim kurarım"
   (`SportSetupScreen`).

**Mini:** "Bana kur" → üç soru (nerede? haftada kaç gün? ne kadar süre?) → `generateOptions` sonucunu
iki seçenek olarak sohbette gösterir, kullanıcı birini seçer. Yeni Mini eylemi gerekir (`program.create`
benzeri); sayılar `programGen`'den gelir, Mini üretmez.

**Veri:** Kuvvet için yok. C kitlesi bu yönde yalnızca "Diğer" olarak kalır. OTA uygun.

**Risk / onay:** Seviye ve süre→hareket sayısı tabloları onay bekliyor; tek düğme bunları daha görünür
kılar → **uzman onayı gerekir** (knowledge §1, §5). Mini'nin seviye sorusunu atlaması yeni başlayana
ileri hareket riskine yol açmamalı: seviye varsayılanı "Yeni başlıyorum" olmalı (karar gerekir).
C kitlesine hizmeti zayıf.

**Büyüklük:** Orta.

---

## Yön 2 — "Her sporu kaydet" (Günlük akışı)

**İş:** C'nin "salon dışı sporumu da takip et"; B'nin "hızlı kayıt". Strava'nın çok spor kaydı + görsel 3
konum sekmeleri kalıbı.

**Bölümler:**
1. **Hızlı kayıt ızgarası:** 8 kutucuk (Salon, Kalistenik, Pilates, Koşu, Yürüyüş, Yüzme, Tenis, Diğer).
   Tek dokunuş → alt sayfa: süre (son değer önceden dolu), varsa mesafe, zorluk üçlüsü, "Kaydet".
   Sık kullanılan iki tür başa gelir.
2. **Bu hafta:** tür renkleriyle yığılmış dakika çubuğu + "Hafta X / Y gün". Dokunuş → hafta ayrıntısı.
3. **Geçmiş akışı:** gün gün kayıtlar, satıra dokununca düzenle/sil (silme onayı korunur, S7).
4. **Adımlar** (`StepsCard` olduğu gibi).
5. Program bu ekranda ikinci planda: en altta "Program kur" kartı.

**Mini:** "Bugün 40 dk tenis oynadım", "5 km koştum" → `workout.add` (yeni türler + mesafe). Belirsizse
tek soru sorar ("Ne kadar sürdü?"). Bilinmeyen türde sessiz `break` yerine "bunu Diğer olarak kaydedeyim
mi?" diye sorar.

**Veri:** Ortak karar V1 zorunlu (yeni türler + `distanceKm`, `effort`). OTA uygun; senkron doğrulanmalı.

**Risk / onay:** Kalori tahmini eklenmemeli (tür×süre→kcal tablosu yok, uydurulmaz → karar gerekir).
A'ya "ne yapacağım" cevabı vermez; yeni başlayan boş ızgarada kalabilir. Tür listesi uzarsa ekran dağılır.

**Büyüklük:** Orta.

---

## Yön 3 — "Bugün + her şey kaydedilir" (Hibrit, Mini merkezli)

**İş:** Üç kitlenin ana işini tek ekranda, ama her birine ayrı bölüm: A için "ne yapacağım", B için
"devam et ve ilerlemeyi gör", C için "sporumu tek dokunuşla kaydet".

**Bölümler (üstten alta):**
1. **Bugün kartı** — duruma göre üç biçim, hep tek ana düğme:
   - Program varsa: gün adı + süre + "Başla" (→ `GymModeScreen`) **[A, B]**
   - Program yoksa: "Ne yapacağını birlikte seçelim" → Mini "Bana kur" **[A]**
   - Bugün kayıt varsa: "Bugün yapıldı ✓" + kısa özet (S6: konfeti yok) **[A, B, C]**
2. **Hızlı kayıt şeridi:** yatay 4–5 çip (kişinin son kullandığı türler + "Diğer…"). Tek dokunuş → süre
   önceden dolu alt sayfa, "Kaydet". İlk kurulumda "Hangi sporları yapıyorsun?" tek ekranlık çoklu seçim. **[C, B]**
3. **Hafta X / Y halkası + 7 gün noktası:** seri yok; yapılmayan günler nötr gri. Tür rengiyle nokta.
   Dokunuş → hafta ayrıntısı. **[B, A]**
4. **Program şeridi:** `SetupRail` çizgisi + "Hafta 2 · 3 günden 1'i". Dokunuş → program ayrıntısı ve
   "Programı değiştir" (`SportSetupScreen`). **[A, B]**
5. **İlerleme kartı (katlanır):** son 4 hafta toplam dakika + seçili hareketin en iyi seti (Gym modu
   kayıtlarından). Kilo trendiyle yan yana küçük çizgi (araştırma B-2). **[B]**
6. **Adımlar** (`StepsCard`). **[C, A]**
7. **Seans sonu ağrı check-in'i** (Gym modu ve hızlı kayıt sonunda, ekranın kendisinde değil): "ağrı yok /
   hafif / dikkat / dur", "dur"da "bu hareketi bırak, gerekirse uzmana danış" (S4, S5). **[hepsi]**

**Mini (bu yönün çekirdeği):**
- **"Bana kur":** 3 soru (yer, gün sayısı, süre) + seviye sorusu atlanırsa varsayılan "Yeni başlıyorum".
  Cevaplar `generateOptions`'a gider, iki seçenek kart olarak döner; seçilen kayda geçer ve `SetupRail`
  animasyonu oynar. Mini sayı üretmez.
- **Sohbetten kayıt:** "Dün 45 dk pilates", "5 km koştum" → yeni türlerle `workout.add`; eksik tek bilgiyi sorar.
- **"Bugün ne yapayım?":** programdaki bugünün gününü okur ve "Başla" düğmesi gösterir; program yoksa
  "Bana kur"a yönlendirir.
- **"Bugün yapamadım":** kaydı nötr bırakır, suçluluk dili yok; "bu haftaya bir gün kaydırayım mı?" sorar
  (kaydırma kuralı = antrenman kararı → karar gerekir).

**Veri:** V1 (yeni türler + `distanceKm?`, `effort?`, `pain?`) + ayar alanı `settings.favSports?: string[]`.
Mini'ye `program.create` eylemi. Hepsi .ts/.tsx → **OTA uygun**, senkron doğrulaması şartıyla.

**Risk / onay:**
- Seviye, set/tekrar, süre→hareket sayısı, sakatlık filtresi onaysız; "Bana kur" bunları kullanıcıya daha
  sık ulaştırır → **uzman onayı gerekir** (knowledge §1, §4, §5, §7). Onay gelene kadar "Bana kur"
  kurulum ekranıyla aynı üreticiyi kullanmalı, ayrı mantık yazılmamalı.
- Ağrı check-in'i eşikleri ve "dur" yönlendirmesi → **uzman onayı gerekir** (S4).
- Pilates/kalistenik için *program üretimi* bu yönde yok; yalnızca kayıt. Üretim istenirse knowledge'a
  yeni bölüm gerekir → karar gerekir.
- En çok bölüm bu yönde; ekran kalabalıklaşabilir. Kural: ilk ekranda yalnız 1–3 görünür, 4–6 kaydırınca.

**Büyüklük:** Büyük (iki aşamaya bölünebilir: Aşama 1 = bölüm 1–4 + Mini kayıt; Aşama 2 = "Bana kur",
ilerleme kartı, ağrı check-in'i).

---

## Karşılaştırma

| | Yön 1 Tek düğme | Yön 2 Her sporu kaydet | Yön 3 Hibrit |
|---|---|---|---|
| A (yeni başlayan) | Güçlü | Zayıf | Güçlü |
| B (düzenli) | Orta | Orta | Güçlü |
| C (salon dışı) | Zayıf | Güçlü | Güçlü (kayıt), üretim yok |
| Mini rolü | Plan kurar | Kayıt alır | Kurar + kaydeder + yönlendirir |
| Veri değişikliği | Yok | V1 | V1 + ayar + Mini eylemi |
| OTA | Evet | Evet* | Evet* |
| Büyüklük | Orta | Orta | Büyük (2 aşama) |

\* Senkron şeması doğrulanırsa.

## Öneri: Yön 3 (Hibrit), iki aşamada

**Gerekçe:**
- Üç kitleyi aynı anda karşılayan tek yön; araştırma §4 "konum seçimi + kayıt + plan tek uygulamada
  hiçbir incelenen rakipte yok" boşluğunu doğrudan hedefliyor.
- "İşleri kolaylaştırmak" isteğine uyuyor: her bölümün tek ana dokunuşu var, Mini hem kurulumu hem kaydı
  form doldurmadan yapıyor.
- Psikoloji S1–S6 ile uyumlu: seri yok, hafta X/Y birincil, nötr "yapılmadı", ağrı check-in'i, konfeti yok.
- Aşama 1 tek başına Yön 1 + Yön 2'nin çekirdeğini verir; Aşama 2 onaylara bağlı kısımları sonraya bırakır.

**Kitle dağılımı (önerilen yön):**
| Bölüm | A | B | C |
|---|---|---|---|
| 1 Bugün kartı / Bana kur | ● | ● | ○ (kayıt varsa özet) |
| 2 Hızlı kayıt şeridi | | ● | ● |
| 3 Hafta X/Y halkası | ● | ● | ● |
| 4 Program şeridi (SetupRail) | ● | ● | |
| 5 İlerleme kartı | | ● | ○ (dakika) |
| 6 Adımlar | ● | | ● |
| 7 Ağrı check-in'i | ● | ● | ● |
| Mini sohbetten kayıt | ○ | ● | ● |

**Ölçüt:** haftalık kayıt sayısı (kişi başı), programı olan kullanıcı oranı, salon dışı tür kayıtlarının
payı, 30 gün tutma; Mini'den gelen kayıt oranı.

## İnsan kararı gerekenler

1. **Yeni antrenman türleri listesi** ve varsayılan süreleri (knowledge'a eklenmeli).
2. **Senkron şeması:** yeni alanlar (`distanceKm`, `effort`, `pain`) Supabase'de sorunsuz taşınıyor mu
   (data-sync doğrulaması); değilse sunucu göçü.
3. **Seviye, set/tekrar, süre→hareket, sakatlık kuralları** onaylanmadan "Bana kur" yayına çıkmalı mı?
4. **Ağrı check-in'i** eşikleri ve "dur" yönlendirme metni (uzman onayı, S4/S5).
5. **Kaçan günü kaydırma** ("bu haftaya kaydırayım mı?") kuralı ve ardışık gün dinlenme süresi (knowledge §9).
6. **Kalori tahmini** salon dışı sporlar için gösterilecek mi (tablo yok; gösterilmeyecekse karar net olmalı).
7. **Pilates/kalistenik program üretimi** ileride istenecek mi (knowledge'a yeni bölüm gerekir).
8. Seri tamamen kalkıyor mu, yoksa S1'deki "dinlenme paylı" biçimde mi kalıyor.

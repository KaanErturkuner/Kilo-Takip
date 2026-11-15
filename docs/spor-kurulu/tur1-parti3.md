# Tur 1 / Parti 3: Merak ve bağlılık (spor)

Kapsam: yalnızca okuma. Kod değişmedi. Kanıt satırları SportScreen.tsx, GymModeScreen.tsx, SportDayDetail.tsx, sport.ts, SetupRail.tsx üzerinden. Okunmayanlar "doğrulanmadı".
İlke: seri yok, sahte aciliyet yok, suçluluk yok, rozet/puan yok. Geri dönüş nedeni yalnızca kullanıcının kendi verisinden gelen gerçek bilgi olur.

## 1. Kayıt sonrası geri bildirim yok (kritik)
- Kanıt: SportScreen.tsx:130-138 `saveQuick` kaydedip modalı kapatıyor; başka çıktı yok. GymModeScreen.tsx:449-452 `finishGymSession` sonrası yalnızca `onClose()`. Haptic/toast araması SportScreen'de sonuç vermedi (doğrulanmadı: ortak ui.tsx'te toast var mı).
- Etki: kullanıcı "kaydoldu mu?" bilmiyor; ilk kayıt anı sessiz geçiyor. Alışkanlığın en önemli anı boşa gidiyor.
- Çözüm: nötr, kısa onay satırı (ör. "Kaydedildi: Yürüyüş, 40 dk. Bu hafta 3 / 4."). Kutlama, konfeti, "harika" yok. Kayıt hemen geri alınabilir ("Geri al") olsun; silme için ayrı Alert'e gerek kalmaz. Yeni sayı üretmez, mevcut weekCount kullanılır.

## 2. Antrenman bitişinde özet ve kişisel kayıt yok (yüksek)
- Kanıt: GymModeScreen.tsx:440-452 yalnızca "N hareket, tür" özeti Alert içinde; kayıt sonrası sonuç ekranı yok. `gymSessions` yalnızca öneri listesi için kullanılıyor (GymModeScreen.tsx:206).
- Etki: kullanıcı geçen seferle karşılaştırmayı hiç görmüyor; ilerlemenin görünmesi bağlılığın gerçek kaynağı.
- Çözüm: bitişte "Geçen sefer / Bu sefer" nötr satırı (aynı hareket, kullanıcının kendi önceki ağırlığı/tekrarı). Önceki kaydı yoksa hiçbir şey gösterme (uydurma yok). Kişisel en iyi yalnızca olgu olarak: "Bu hareketteki en yüksek kayıt: X kg". Artış hedefi veya öneri sayısı üretme (antrenman.md onaylı değil).

## 3. Gün ayrıntısında "son yaptığın" bilgisi yok (yüksek)
- Kanıt: SportDayDetail.tsx:59-62 yalnızca hareket adı ve program setleri (`ex.sets`); geçmiş kayıt bağlanmamış (`gymSessions` kullanılmıyor, grep sonucu).
- Etki: antrenmana başlamadan önce "geçen sefer ne yaptım" cevabı yok; bu en güçlü gerçek geri dönüş nedeni.
- Çözüm: her hareketin altında soluk tek satır "Son: 40 kg × 8" (varsa). Yoksa satır yok. Karanlık örüntü riski yok.

## 4. Program ilerlemesi görünmüyor (yüksek)
- Kanıt: SportScreen.tsx:155-158 çubuk haftalık hedefi gösteriyor (`weekDone/goal`), program ilerlemesi değil. Referans görsellerdeki "Zorlu Görev 28 gün" ve "Kademeli artan yoğunluk" yapısının karşılığı yok. Program günü sırası var (nextDay, :99-108) ama kaçıncı gün olduğu gösterilmiyor.
- Etki: kullanıcı "programın neresindeyim" sorusunu cevaplayamıyor; haftalık çubuk da aynı bilgiyi iki kez veriyor (:156 ve :281).
- Çözüm: Bugün kartında "Program günü 2 / 4" (programdaki sıra, gerçek veri). 28 gün veya kademeli yoğunluk YALNIZCA antrenör onaylı bir şablon olursa eklensin; şimdi uydurma. Tekrarlanan haftalık sayıyı kaldır ya da birini kaldırıp yerine son antrenman tarihi koy.
- Karanlık örüntü riski: "kalan gün" sayacı veya "zinciri bozma" dili ekleme.

## 5. Boş durum ve ilk izlenim (orta)
- Kanıt: programsız hâl tek satır + buton (SportScreen.tsx:163-164, metin sport.ts:470). Aşağıdaki "Bu hafta" kartı (:279-300) sıfır kayıtta boş noktalar + "0 / goal" gösteriyor. "Bugünkü kayıtlar" boşsa bölüm tamamen gizli (:303), sebep söylenmiyor. Yapı: ilk ekranda hızlı kayıt ve kurulum yarışıyor.
- Etki: yeni kullanıcı için ilk ekran değer göstermiyor; kurulum (SportSetupScreen) ne vaat ediyor ekranda yok.
- Çözüm: boş durumda tek cümle değer: "Programı kurunca bugünkü günün ve hareketler burada olur." İkinci eylem olarak "Önce bir şey kaydet" bağlantısı. "0 / 4" yerine program yokken hafta kartını gizle. Hedef eksik uyarısı yok.

## 6. Ekranlar arası geçiş ve animasyon (orta)
- Kanıt: tüm geçişler `Modal animationType="slide"` (SportScreen.tsx:341,386,397,401); hızlı kayıt "fade" (:355). SetupRail çizgi animasyonu yalnızca kurulumda (SetupRail.tsx:113-128). Ana ekranda Animated yok (grep: SportScreen'de eşleşme yok). Konum sekmesi ve bölge seçimi anlık değişiyor (:174-177, :196).
- Etki: gün kartı -> detay -> antrenman modu üç ayrı tam ekran modal; bağlam kopuyor. Kurulumdaki güzel çizgi dili ana ekrana taşınmamış, görsel dil tutarsız.
- Çözüm: yeni paket olmadan (CLAUDE.md OTA kısıtı) mevcut `Animated` ile kısa (150-200 ms) fade/kayma: bölge hareket listesi açılışı, çubuk dolumu, kayıt sonrası noktanın dolması. Detaydan antrenmana geçerken ikinci modal yerine aynı modalda içerik değişimi. Kutlama animasyonu yok; animasyon yalnızca durum değişimini anlatır.

## 7. Dinamik içerik: öneri ve zorluk görünmüyor (orta)
- Kanıt: bölge listesi her zaman aynı sırada (SportScreen.tsx:112-117, bileşik hareket önce); kullanıcının geçmişine, ekipmanına veya son çalıştırılan bölgeye göre değişmiyor. "Popüler seçimler" referansının karşılığı yok. Dairelerde yalnızca baş harf var (:203).
- Etki: ekran her gün aynı görünüyor; gezinmek için sebep yok.
- Çözüm: bölge dairesinde "son çalıştırıldı: 3 gün önce" gibi gerçek, soluk bilgi (kayıttan türetilir; yoksa boş). "Popüler" etiketi YASAK (kaynak yok, uydurma); onun yerine "Senin son seçtiklerin" kullanıcının kendi geçmişinden. Zorluk ilerlemesi sayısı üretme; antrenör onayı bekleniyor, "doğrulanmadı".

## 8. Mini'nin spor kullanımı yalnızca bir ipucu satırında (düşük)
- Kanıt: tek ipucu metni sport.ts:484 ("dün 40 dk yürüdüm" yeterli), SportScreen.tsx:337 sayfa altında, en az görünen yerde. Mini'de spor akışı: APP_TABS listesinde 'sport' var (Mini.tsx:279); spor kaydı alma yeteneği kodda ayrıca doğrulanmadı.
- Etki: en düşük sürtünmeli kayıt yolu keşfedilmiyor.
- Çözüm: ipucunu hızlı kayıt başlığının hemen altına taşı (:262 civarı), her seferinde değil ilk 3 açılışta. Mini kendiliğinden bildirim/öneri göndermesin (proaktif olmama ilkesi). Kullanıcı sorarsa: "Geçen hafta ne yaptım?" cevabı yalnızca kayıttan.

## 9. Haftalık görünüm tek gün tek nokta (düşük)
- Kanıt: SportScreen.tsx:284 `workouts.find` ilk kaydı alıyor; aynı günde iki antrenman tek nokta. Geçmiş haftalar görülemiyor (yalnızca bu hafta, :92-95).
- Etki: kayıt kaybolmuş gibi görünür; geçmişe dönüp bakma nedeni yok.
- Çözüm: günde birden fazla kayıtta nokta içinde küçük sayı. "Önceki hafta" okla geçiş (nötr, boş haftalar boş kalır, kırmızı/uyarı yok).

## Karanlık örüntü kontrolü
Mevcut dil nötr; seri yok (SportScreen.tsx:9). Öneriler de seri, kalan gün sayacı, "kaçırdın", rozet, puan, bildirim baskısı içermiyor. Dikkat noktası: madde 4'teki program sayacı, süreye bağlanırsa sahte aciliyete döner; yapma.

## Öncelik özeti
Kritik: 1. Yüksek: 2, 3, 4. Orta: 5, 6, 7. Düşük: 8, 9.

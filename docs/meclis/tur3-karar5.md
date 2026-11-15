# Tur 3 — Karar Verici 5: Güvenlik ve etik uzmanı (puanlama ve oy)

Tarih: 2026-11-05. Kapsam: yalnızca okuma. Uygulama koduna dokunulmadı; yalnızca bu dosya yazıldı.

## Kanıt sınırı

- Okunan: `tuzuk.md`, `tur1-parti1.md`, `tur1-parti2.md`, `tur1-parti3.md`, `tur2-parti1.md`, `tur2-parti2.md`, `tur2-parti3.md`.
- Kod üzerinde bağımsız doğrulama (grep, `src/`): `DietSetupScreen.tsx:58` ve `:348` (1000 kcal uyarı eşiği), `onboarding.ts:351` (`kcalOverride` ile hedef tabanının atlanması), `exercises.ts:532` (`cautionAllowed`, stres etiketi yoksa geçirme). `isReduceMotion` aramasında `src/` içinde sonuç yok. Diğer bulgular taraf dosyalarına dayanır.
- Cihaz testi, kullanım verisi ve Mini sunucu dağıtım durumu doğrulanamadı.
- Bu puanlar sağlık iddiası değildir. Kalori ve kas hacmi eşikleri `knowledge/` dosyalarında onaysızdır; karar insan uzmanındadır.

## Değerlendirme ölçütü

Puan, ilgili tarafın Tur 2 sonunda savunduğu tasarımın güvenlik açısından net etkisini gösterir (5 en iyi). Ölçütler: sağlık sınırları, yeme bozukluğu riski, sakatlık güvenliği, veri gizliliği, karanlık örüntü, onaysız veri değişikliği. Güvenlik açısından zayıf kalan bir taraf, kullanışlılık ya da merak açısından güçlü görünse de yüksek puan almaz.

## Puan tablosu

| Başlık | P1 | P2 | P3 | Gerekçe |
|---|---|---|---|---|
| 1. Ne kadar kullanışlı? | 3 | 3 | 3 | P1: günlük kayıt sadeleşiyor, üzerine yazma onayı eklenirse değer güvenli kalır. P2: derinlik gerçek değer, ama bugünkü sayılar (1200 tabanı bypass, sıfır set kaslar, kas hacmi) güvenli kullanım için yetersiz. P3: halka, hafta şeridi ve komutlar işe yarıyor; bildirim yükü ve toplu işaret kullanışlılığı azaltıyor. |
| 2. Ne kadar kullanıcı dostu? | 4 | 3 | 3 | P1: tek karar, açık varsayılan, onay. Tur 2'de sakatlık kartının açık olması kabul edildi. P2: yoğun ekranlar; belirsizlik sorma akışı iyi. P3: suçlayıcı bildirim metni ("saattir girmedin") ve kırmızı kalori dili kullanıcıyı zorlar. |
| 3. Kullanıcıyı kendine bağlama | 4 | 4 | 2 | P1: bağlılık bilerek düşük, manipülasyon öğesi yok; güveni az hata ve açık sınır üzerinden kuruyor. P2: bağlılık değer ve açıklamadan geliyor (neden bu sayı, geri alma). Bağlılık, değer doğruysa sağlıklı. P3: seri, alev ve "sonraki hedef" kayıp hissi ve oyunlaştırma içeriyor. Tur 2'de bunların bir kısmı kabul edildi, ama birikim ve rozet mekaniği ile günlük bildirim ana yapı olarak kalıyor. Karanlık örüntü riski en yüksek taraf budur. |
| 4. İş ne ve ne kadar doğru? | 2 | 2 | 2 | Kanıtlı kusurlar üç tarafta da var. P1: 1000 kcal uyarı eşiği korunuyor, sakatlık eşiği tanımlı değil; onay önerisi doğru ama uygulanmamış. P2: kendi alanında en ciddi bulguları çıkardı (1200 tabanı bypass, sakatlık sızıntısı, sıfır set), ama bu, bugünkü durumun güvensiz olduğunu gösteriyor. P3: "Yaptım" toplu işareti onaysız kayıt üretiyor (`SportScreen.tsx:211–213`). |
| 5. Mini: kullanım ve verim | 3 | 2 | 2 | Veri gizliliği açısından en zayıf başlık. Mini metni ve tahlil dosyası üçüncü taraf AI servisine gidiyor; saklama politikası kodda tanımlı değil (P2 R8). Hiçbir taraf veri minimizasyonunu önermedi. P2: `food.add`/`meal.set` onaysız yazıyor ve geri alma yok. Önizleme ve kota önerisi var, ama uygulanmadı. P1: sınırlarını açıkça söyleme ve örnek cümle önerisi uydurma riskini azaltıyor. P3: Mini'nin merak ve komut kanalı onaysız yazımla birleşiyor. |
| 6. Geçiş ve merak | 3 | 3 | 2 | P1: sade geçiş dark pattern içermiyor; merak düşük ama zararsız. P2: merak öğesi sınırlı, dark pattern yok. P3: merak kayıp mekaniği (seri, alev, "hepsi yapıldı") ve suçlayıcı bildirimle kuruluyor. Sallama jesti kapatılamıyor; bu, kullanıcının rızası dışında dikkat çekme niteliği taşıyor. |
| 7. Diğer (güven, erişilebilirlik, bakım) | 3 | 2 | 2 | P1: erişilebilirlik etiketleri ve klavye çubuğu iyi, ama 1000 eşik ve Mini sınırı güven açısından eksik. P2: sakatlık sızıntısı ve imzasız `knowledge/` güveni düşürüyor; belge sürüklenmesi ve ölü kod var. P3: hareketi azalt desteği yok, sonsuz döngüler (`StreakFlame.tsx:43, 60`), native widget bakımı ve kırmızı kalori. |

Toplam: P1 22/35, P2 19/35, P3 16/35.

## Güvenlik bulguları (istenen başlıklar)

- **Kalori tabanı (sağlık sınırı):** 1000 kcal altı yalnızca Diyet kurulumunda uyarı ile geçiliyor (`DietSetupScreen.tsx:348`). Hedef hesabında `kcalOverride` (`onboarding.ts:351`) tabanı atlıyor; `knowledge/beslenme.md` §3 ise 1200 tabanını söylüyor. Tek doğru eşik diyetisyen kararıdır. P2 bunu tespit etti ve bu tabanın uygulanmasını önerdi. P1 1000 eşiğini kabul ediyor; P3 konuya değinmiyor.
- **Yeme bozukluğu riski:** Kalori aşımında "aştın" dili ve kırmızı kalan kalori (`KiloWidget.swift:127`) riski işaretlidir. P3 bunu kaldırmayı önerdi; P2 ve P1 aynı yönde uzlaştı. P1'in ilk önerisi olan "rakamı ilk ekrandan kaldır", Tur 2'de "açıklama" olarak düzeltildi. Gizleme tek başına risk azaltmaz ve sapmayı görünmez kılar.
- **Sakatlık güvenliği:** `cautionAllowed` (`exercises.ts:532`) stres etiketi olmayan hareketleri geçiriyor (diz, bel, omuz, dirsek varyantları). P2 tespit etti; P1 sakatlık alanının açık görünmesini Tur 2'de kabul etti; P3 konuya girmedi. Üç taraf da etiketleme ve test önerisine uyuyor.
- **Veri gizliliği (Mini'ye giden metin):** Sohbet mesajları ve tahlil dosyası dış AI servisine gidiyor. Saklama süresi tanımlı değil. Hiçbir taraf giden metnin kapsamını daraltmayı ya da saklama politikası yazmayı önermedi. Bu bir boşluktur ve sonraki turda ele alınmalıdır.
- **Karanlık örüntü:** Sahte aciliyet bulunmadı (P3 grep). Suçluluk: "{h} saattir su girmedin" (`water.ts:115`) ve günlük tekrarlayan öğün bildirimi. Bağımlılık: spor serisi ve alev kayıp dili (`SportScreen.tsx:397–400`, `StreakFlame.tsx`). Tur 2'de üç taraf da bu öğelerin nötrleştirilmesine katıldı; uygulama henüz değişmedi.
- **Onaysız veri değişikliği:** Diyet kaydı haftalık menüyü onaysız üzerine yazıyor (`DietSetupScreen.tsx` `persist`). "Yaptım" toplu işareti onaysız. Mini `food.add`/`meal.set` geri alınamıyor. P1 onay, P2 önizleme ve geri alma, P3 toplu işaretin kaldırılması öneriyor. Üç taraf da bu noktada hemfikir.

## Oyum: Parti 1 — sadelik ve güven

P1, güvenlik açısından en az zarar veren yönü temsil ediyor. Onay zorunluluğunu (üzerine yazma), açık sınır dilini ve karanlık örüntü yokluğunu (sahte aciliyet, suçluluk, bağımlılık mekaniği yok) savunuyor. Veri yüzeyini ve bildirim yükünü azaltıyor; P3'ün bağlılık yapısına ya da P2'nin veri derinliğine göre daha az manipülasyon ve daha az veri gönderimi anlamına geliyor. P1'in zayıf noktaları (1000 kcal eşiği, sakatlık eşiğinin tanımlı olmaması, Mini'de veri minimizasyonunun yokluğu) P2'nin tespitleriyle kapanabilir. Oyum koşullu: P2'nin 1200 tabanı, sakatlık etiketleri ve Mini önizleme ile geri alma önerileri P1 çerçevesine eklenirse. Bu, P2'yi ayrı bir kazanan yapmaz; P2'nin güvenlik düzeltmeleri P1'in sadeliği içinde uygulanmalıdır.

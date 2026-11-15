# Tur 3 — Karar verici 4: Ürün ve iş değeri uzmanı

Tarih: 2026-11-05. Kapsam: yalnızca `docs/meclis/` okundu (tuzuk, tur 1 ve tur 2 üç parti). Uygulama kodu okunmadı, ölçüm yapılmadı. Kanıt, savunmaların verdiği dosya:satır referanslarından ve tur 2'de karşılıklı doğrulanan iddialardan alındı.

Puanlama ölçütü: ilgili partinin önerdiği yönün uygulanması hâlinde görev tamamlama, doğruluk, değer ve maliyet/risk. Mevcut uygulamanın ortak kusurları (kalori hedefi, sakatlık sızıntısı, onaysız yazım, toplu "Yaptım") üç partiye de ortak düşülür.

## Puanlar (1–5, 5 en iyi)

| Başlık | P1 | P2 | P3 | gerekçe |
|---|---|---|---|---|
| 1. Ne kadar kullanışlı? | 3 | 3 | 3 | P1: öğün, su ve kilo kaydı hızlı, ama hedef rakamı kanıtlı sapmalı ve üzerine yazma riski var. P2: rapor, XLSX ve vücut analizi gerçek değer; ancak kalori hedefi onaylı tablodan düşük (tur 1, 2.1; %12 fark) ve menü yağı hedefi %23–33 aşıyor. P3: halkalar, hafta şeridi ve Mini komutları iş görüyor; widget yok, günlük bildirim yükü var. |
| 2. Ne kadar kullanıcı dostu? | 3 | 3 | 3 | P1: tek giriş ve tek karar önerisi en güçlü sadeleşme; ama ana ekran yedi bölüm ve Diyet kurulumu tek sayfa. P2: derin ekranlar yoğun; Mini'nin belirsizlikte sorma akışı iyi. P3: "Yedim / Atladım" ve su düğmesi hızlı; geri tuşu ve hareket azaltma eksik. |
| 3. Kullanıcıyı kendine bağlama (sağlıklı mı?) | 3 | 3 | 2 | P1: anlaşılırlık ve az hata güveni artırır; kullanma sebebini derinleştirmez (kendi itirafı). P2: değer kaynağı (rapor, analiz) gerçek; ama yanlış sayı bağlılığı bitirir. P3: birikim ve "sonraki hedef" sağlıklı; ancak seri kaybı, tek dokunuşla "hepsi yapıldı", kırmızı kalori aşımı ve günlük öğün bildirimi riskli (işaretli, bkz. aşağıda). |
| 4. Yapması gereken iş ve ne kadar doğru? | 3 | 4 | 3 | Yön puanı. P2 doğruluğu doğrudan hedefliyor: sakatlık etiketleri eksik (`exercises.ts` 198, 213–218, 307, 323; `cautionAllowed` 532–535), kas grubu sıfır set (`programGen.ts` 383–398), kalori ve 1200 tabanı, besin verisi. Maliyet: düşük (etiket) ile orta (kalori ve kas hacmi için diyetisyen ve antrenör kararı). P1 üzerine yazma onayı ekliyor (`DietSetupScreen.tsx` 304–317, 416, 920) ama sayısal hatalara dokunmuyor. P3 toplu "Yaptım"ı kaldırıyor (`SportScreen.tsx` 211–213), veri bütünlüğü artar; ama kalori ve sakatlık hatalarını kapatmaz. |
| 5. Mini nasıl ve ne kadar kullanılmış; verimli mi? | 2 | 3 | 2 | Analitik yok; üç parti de kullanım verisinin olmadığını kabul ediyor, bu yüzden kullanım sorusu yanıtsız. P2 teknik verimi somut gösteriyor (Haiku, effort low, max_tokens 2000, 20 mesaj geçmişi; `supabase/functions/mini/index.ts`) ve belirsizlikte sormayı iyi buluyor; ama kota yok ve `food.add` / `meal.set` besin değerlerini onaysız yazıyor (`Mini.tsx` 1239–1260). P1 öneriler (örnek cümle, açık sınır) yerinde ama onaysız yazım ve kotayı ele almıyor. P3 gün özetini (deterministik, model yok) ve komutları övüyor; onaysız yazımı kabul ediyor ama önceliklendirmiyor. |
| 6. Ekranlar arası geçiş, düzen ve özellikler merak uyandırıyor mu? | 2 | 2 | 3 | P1 sadeliğin merakı azalttığını bilerek kabul ediyor. P2 bu başlık için az yön sunuyor; "neden bu sayı" açıklaması merak da üretir ama ana odağı değil. P3 en güçlü yön: rozetlerde "sonraki hedef" (`AchievementsScreen.tsx` 52), tanıtım turu (`App.tsx` 277–291), veriye bağlı kutlama (`ChartScreen.tsx` 339). Sert geçişler ve sınırlı keşif P3'ün de zayıf noktası. |
| 7. Diğer (güven, performans, erişilebilirlik, bakım) | 3 | 2 | 2 | P1: erişilebilirlik etiketleri ve klavye "bitti" çubuğu var; onaysız üzerine yazma güven sorunu. P2: knowledge belgeleri imzasız ve koddan sürüklenmiş; ölü `generateProgram`; 1000 ile 1200 eşik tutarsızlığı; bakım yükü yüksek. P3: hareket azaltma yok (`StreakFlame.tsx` 43, 60; `Mini.tsx` döngüleri); geri tuşu doğrulanmadı; widget native build gerektiriyor, OTA ile düzelmez (CLAUDE.md). |

Toplam: P1 19 / 35, P2 20 / 35, P3 18 / 35.

## İşaretli noktalar (sağlık ve yeme bozukluğu riski)

Bu öneriler sağlık iddiası yapmadan işaretlenir. Eşik kararları diyetisyene aittir.

- Manuel kalori girişinde 1000–1199 kcal kabul ediliyor (`OnboardingScreen.tsx` 326, 344 ile `DietSetupScreen.tsx` 58, 345–353 farklı eşik kullanıyor). knowledge §3 taban 1200 diyor; manuel girişte bu kural uygulanmıyor.
- Kalori aşımı dili ("aştın", "hedefin X kcal üzerinde") ve widget'taki kırmızı (`KiloWidget.swift` 127) yeme bozukluğu riski taşıyan geri bildirim olarak işaretli (psikoloji raporu K1).
- Spor serisi ve alev (`SportScreen.tsx` 397–400, `StreakFlame.tsx`) baskı dili taşıyor; psikoloji kararı ile kod arasındaki tutarsızlığın yönü ürün sahibinin kararı.

## Önerilen öncelik sırası (yön puanına göre)

1. Sakatlık etiketleri ve test (güvenlik; düşük maliyet, antrenör onayı).
2. Kalori hedefi, 1200 tabanı ve aktivite katsayısı: diyetisyen kararı; karar gelene kadar hedefin kaynağı ekranda görünür olsun.
3. Toplu "Yaptım" kaldırılsın; Mini besin yazımında önizleme ve geri alma; üzerine yazmada onay.
4. Sıfır set kasları ve kas hacmi kararı (antrenör).
5. Sadelik, birikim ve bildirim işleri (P1 ve P3 önerileri), 1–4 tamamlandıktan sonra.

## Oyum: Parti 2 — gerekçe

Ürün ve iş değeri açısından görev tamamlama ve doğruluk başlığında P2 en yüksek puanı (4) alıyor. Bir kalori ve beslenme uygulamasında hedef yanlışsa ve sakatlık filtresi sızıyorsa, kullanıcının asıl işi (doğru hedef, güvenli program) tamamlanmıyor; diğer başlıklardaki sadelik ve merak kazanımları bu temel üzerinde anlam kazanır. P2'nin bulguları kod okumasıyla izlenebilir ve tur 2'de iki diğer parti de bunları kabul etti (sakatlık, üzerine yazma, toplu işaret, Mini onaysız yazımı). Maliyet tarafında sakatlık etiketleri düşük maliyetli; kalori ve kas hacmi ise insan uzman kararı gerektiriyor. Bu bağımlılık bir risk olarak kayda geçmeli. Oy farkı küçük (20, 19, 18); kararım yön puanının ürün değerine dayanıyor, toplam puana değil.

Kanıt sınırı: Bu oy, kendi okumamla değil, tur 1 ve tur 2 dosyalarındaki satır referanslarıyla verildi. Cihaz testi ve kullanım verisi yok.

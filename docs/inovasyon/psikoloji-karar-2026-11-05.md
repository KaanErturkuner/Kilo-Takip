# Psikoloji karar raporu: diyet büyük sayısı, spor dinlenme sayacı, kilo girişi daveti

Tarih: 2026-11-05. Girdi: `docs/inovasyon/psikoloji-spor-diyet-ana-2026-11-05.md` (D, S, H önerileri ve E-numaraları), `docs/inovasyon/tasarim/README.md` ("Yeni ekran tasarımları" bölümü), `knowledge/antrenman.md` (dinlenme süresi yok), `knowledge/beslenme.md` (kalori tabanı "diyetisyen teyidi bekliyor"). Kaynak kod bu raporda yeniden okunmadı; ekran bulguları ana rapordan alındı.

**Kanıt sınırı:** Bu bir uzman görüşü ve literatür özetidir; uygulamanın kendi kullanıcı verisi yoktur. Bu oturumda kaynaklara bakılmadı. "Hatırlama" işaretli çalışmalar kullanılmadan önce kaynağından doğrulanmalıdır. Hiçbir öneri kilo, beslenme ya da ruh sağlığı üzerinde sonuç doğuracağını iddia etmez. Kesin sonuç için A/B testi ve klinik danışman görüşü gerekir.

## 1. Özet

Üç kararın ortak ilkesi yargısız dil ve kullanıcı kontrolüdür. Diyet ekranında büyük sayı "kalan kalori" kalmalı, ancak eksi işaret ve kırmızı kaldırılmalıdır; "alınan" büyük yapılması varsayılan olarak önerilmez. Dinlenme sayacı 90 sn başlangıçlı, +5/+10 sn adımlı ve kişisel olarak hatırlanan bir sayaç olmalı; bitişte titreşim ya da sessiz görsel uyarı sunulmalı, ses ve bildirim ise yeni native paket gerektirdiği için kapsam dışı kalmalı. Kilo daveti tek, nötr ve kullanıcının seçtiği sıklıkta olmalı; grafikte tek günlük nokta yerine haftalık trend öne çıkmalı.

## 2. Kanıt tablosu

| # | İddia | Kanıt düzeyi | Kaynak |
|---|---|---|---|
| K1 | Kalori rakamını kırmızı, eksi ya da "aştın" diliyle göstermek ceza hissi yaratabilir; yeme bozukluğu eğilimi olan bazı kullanıcılarda risk oluşturabilir | orta (klinik gözlem), kanıt karışık | psikoloji-2026-11-05 E14 |
| K2 | Ayrıntılı yemek kaydı kiloyla ilişkilidir | orta | psikoloji-2026-11-05 E9 (Burke ve ark. 2011, hatırlama) |
| K3 | "Kalan" ya da "alınan" çerçevesinin uygulama içinde davranışa etkisi | kanıt yok | Bu bağlamda çalışma bulunamadı; genel yiyecek etiketleme çalışmaları karışık (hatırlama) |
| K4 | Çok eklemli egzersizlerde 2–3 dakikalık set arası dinlenme, kısa dinlenmeye göre kuvvet ve kas büyümesinde avantaj gösterebilir; ideal süre kişiye ve harekete göre değişir | orta (sınırlı sayıda çalışma, çoğu genç erkek sporcu) | Schoenfeld ve ark. 2016, J Strength Cond Res (hatırlama, doğrulanmadı) |
| K5 | Dinlenme sayacının uygulama düzeyinde tutmaya etkisi | kanıt yok | Bu oturumda bulunmadı |
| K6 | Titreşim ve sessiz görsel uyarı, sayaç bitişini ses olmadan fark ettirir | kanıt yok; erişilebilirlik ilkesi | React Native çekirdek `Vibration` API; WCAG 1.4.1 (renk tek başına bilgi değil) |
| K7 | Sık kilo ölçümü kilo kaybıyla ilişkili olabilir; yeme bozukluğu eğilimiyle ilişkisi çalışmalarda karışık | karışık, orta | Steinberg ve ark. 2015 (hatırlama, doğrulanmadı); psikoloji-2026-11-05 E14 |
| K8 | Günlük kilo değeri su, glikojen ve tuz gibi kısa vadeli etkilerle dalgalanır; tek gün değeri trendi göstermez. Dalgalanmanın büyüklüğü kişiye göre değişir | güçlü (genel fizyoloji) | Genel fizyoloji bilgisi; bu oturumda kaynağa bakılmadı |
| K9 | Suçluluk, sahte aciliyet ve kayıp dili kullanıcı zararı ve güven kaybı yaratır | orta (derleme) | psikoloji-2026-11-05 E11, E12 |

## 3. Üç karar

### 3.1 Diyet ekranı: büyük sayı kalan mı, alınan mı

**Öneri: "Kalan kalori" büyük kalsın, şu üç kuralla:**
- Eksi işaret ve kırmızı kaldırılır. Kalan değer 0'da durur, negatife inmez.
- Hedef aşılınca sayı yerine nötr metin gösterilir ("hedefin 120 kcal üzerinde"), renk `textDim` olur.
- "Alınan / hedef" aynı kartta, yarı boyutta ikincil olarak görünür. Böylece bilgi kaybolmaz.

**"Alınan büyük, kalan küçük" düzeni varsayılan olarak önerilmez.** Gerekçe: bu düzende ekranın ilk sorusu "ne kadar yedim?" olur, her öğünle toplam büyür ve sayma dikkatini büyütür. Bu, K1 kapsamında yeme bozukluğu eğilimi olan kullanıcılar için daha yüksek risk taşır. Kalan büyük düzeninin de kendi riski vardır: sayı 0'a yaklaştıkça kısıtlama çerçevesi oluşabilir. Bu yüzden 0 durumunda "bu öğün için kalan bilgi" gibi nötr bir açıklama önerilir. İki düzenin de riski tamamen giderilmiş değildir.

**Kanıt düzeyi:** Hangi sayının büyük olması gerektiği üzerine doğrudan çalışma bulunamadı (K3, kanıt yok). Öneri, ceza hissi riskinin azaltılmasına ve K1 ile ana rapordaki D1 önerisine dayanır. "Kalan büyük daha kullanışlı" iddiası kanıtsızdır ve uygulama içinde ölçülmelidir.

**Risk:**
- Kalan büyük: 0'da kalma kısıtlama çerçevesi; aşımın gizlenmesi bilgi doğruluğunu azaltır.
- Alınan büyük: sayma odağı; aşım büyük sayıyla görünür hâle gelir; yeme bozukluğu riski (K1).
- Her iki düzende de bu bir sağlık ürünü değildir; bulgular risk işaretidir.

**Ölçüm yöntemi:** 4–6 hafta, üç kollu A/B.
- Kol 1: kalan büyük, nötr aşım dili (öneri).
- Kol 2: alınan büyük (karşılaştırma).
- Kol 3: sayı varsayılan olarak kapalı; yalnızca öğün işaretleri ve protein.
- Birincil metrik: D30 tutma. Koruyucu metrikler: "Atladım" oranı, uygulamayı silme oranı, sayı gizleme tercihi.
- Güvenlik izleme: yalnızca klinik danışman ve etik onayıyla, gönüllü alt örneklemde doğrulanmış kısa bir yeme bozukluğu ölçeği (ör. EDE-QS, hatırlama) öncesi ve sonrası uygulanır. Bir kolda belirgin artış görülürse o kol durdurulur. Uygulama içinde tanı konmaz.
- Nitel: 8–10 kişi, "Kalan rakam sana ne söylüyor?"

**Kanıt sınırı:** Bu öneri uzman görüşüdür. Kolların gerçek davranış etkisi A/B testi olmadan bilinmez.

### 3.2 Spor dinlenme sayacı

**Öneri:**
- **Varsayılan 90 sn**, ilk kullanımda. Sonraki açılışlarda son kullanılan süre başlangıç olur. Bu sayı uygulamanın başlangıç değeridir; `knowledge/antrenman.md` dinlenme süresi içermez. Bu yüzden değer spor alanı uzmanı tarafından onaylanmalıdır (insan kararı, bkz. 6.2). Tek sabit değer yerine kişisel hatırlama tercih edilir.
- **Ayar aralığı 30–300 sn.** Adımlar: +10 sn ve -10 sn ana düğmeler; +5 sn ve -5 sn ince ayar. Ayar kullanıcı bazında saklanır; egzersize özel süre bu sürümde gerekmez.
- **Bitiş uyarısı:** titreşim (varsayılan açık) ya da sessiz (yalnızca görsel ve metin). Ses seçeneği yoktur, çünkü ses çalmak için yeni paket gerekir. Titreşim React Native çekirdek `Vibration` API ile yapılır; yeni paket gerektirmez. iOS'ta titreşim deseni sabit olabilir; kabul edilebilir.
- **Bitişte dil:** "hazırsın" ya da "sıradaki set için hazır". Süre aşılınca sayaç saymaya devam etmez, kırmızı ya da "geç kaldın" yoktur.
- **Zamanlama:** bitiş anı `Date.now()` + süre olarak saklanır. Uygulama arka plandayken JS zamanlayıcısı durduğu için dönüşte kalan süre doğru hesaplanır.

**Kanıt düzeyi:**
- Süre için orta: uzun dinlenmenin çok eklemli hareketlerde avantaj gösterdiğine dair çalışmalar var (K4), ancak kesin ideal değer yoktur.
- Titreşim ve sessiz görsel seçeneği için kanıt yok; erişilebilirlik ilkesine dayanır (K6).
- Kişisel ayar: kanıt yok; kullanılabilirlik gerekçesi.

**Risk:**
- Sayaç baskısı: "süre doldu, neden hâlâ yapmadın" hissi ve dinlenmeyi kısaltma yönünde zorlama. Kısa dinlenme ise performansı düşürebilir (K4).
- Sayaç ağrı ya da yorgunluk kararı vermez; bu karar S4 check-in'indedir ve sayaç onun yerine geçmez.
- Arka plan bildirimi yapılamaz (native izin ve paket gerekir). Bitiş yalnızca uygulama açıkken hissedilir. Bu sınır kabul edilmelidir.

**Ölçüm yöntemi:**
- Kullanılabilirlik: 6 kişiyle görev testi (ör. "set bitti, sayacı 120 sn'ye çıkar, bitişte titreşimi kapat"). Görev başarısı ve süre ölçülür.
- Canlı (4 hafta): sayaç açılma oranı, +5/+10 adımlarının kullanımı, sayaç atlama oranı, titreşimi kapatma oranı.
- Tutma etkisi beklenmez; birincil hedef kullanılabilirliktir.
- Sayaç bitmeden set başlatma oranı izlenmez, çünkü bu baskı ölçümü olarak yorumlanabilir. Baskı sorusu nitel görüşmede sorulur: "Sayaç sana nasıl hissettirdi?"

**Kanıt sınırı:** Varsayılan süre uzman değerlendirmesi için bir başlangıç noktasıdır, bilimsel bir sabit değildir.

### 3.3 Ana ekranda kilo girişi daveti

**Öneri:**
- **Düğme:** kilo kartına dokununca açılan ekranda tartı simgeli tek düğme: "Kilo ekle". Düğme metninde "gir", "unutma", "tart" gibi zorlayıcı ifade olmaz.
- **Son kayıt bilgisi:** "Son kayıt: 3 gün önce" gibi nötr bir bilgi. Kırmızı ya da uyarı yoktur.
- **Davet sıklığı:** kullanıcı seçer: kapalı / haftalık / günlük. Varsayılan haftalık. Davet ekranda bir kez gösterilir; reddedilirse aynı dönem içinde tekrar gösterilmez (uygulanabilirlik kod incelemesi gerektirir).
- **Grafik:** yeni günlük nokta tek başına öne çıkmaz; haftalık trend çizgisi ana görünümdür. Yeni nokta nötr renkte çizilir; artış ve azalış kırmızı-yeşil ile gösterilmez. "Günlük dalgalanma normaldir" notu bir kez gösterilir.
- **Hedefe kalan kilo:** varsayılan olarak gizli; ayardan açılır (H6 ile uyumlu).
- **Bildirim:** yok. Yeni native paket ve izin gerektirir.

**Dil önerisi:**

| Kullan | Kullanma |
|---|---|
| "Kilo ekle" | "Bugün tart", "Kaydı unutma" |
| "Son kayıt: 3 gün önce" | "Bu hafta kaydın yok", "Serin bozuldu" |
| "Trend: haftalık ortalama" | "Hedefe 2,4 kg kaldı" (varsayılan olarak) |

**Kanıt düzeyi:**
- Sık tartının etkisi karışık-orta (K7).
- Günlük dalgalanma fizyolojik olarak güçlü biçimde belgelidir; büyüklüğü kişiye göre değişir (K8).
- Davet dilinin etkisi ve tekrar eden davetin etkisi: kanıt yok. Suçluluk dilinin zarar verdiğine dair genel kanıt orta (K9).

**Risk:**
- Günlük davet ve tek nokta grafiği, dalgalanmaya duygusal tepki üretebilir.
- "Tarttın" ya da "tartmadın" ikiliği suçluluk üretebilir; kayıt sayısını bir hedefe çevirmek bu riski büyütür.
- Yeme bozukluğu eğilimi olan kullanıcılar için sık tartı bir risk işaretidir (K7). Bu nedenle sıklığın kullanıcı kontrolünde olması kritiktir.

**Ölçüm yöntemi:** 4 hafta, A/B.
- Kol 1: mevcut davet dili. Kol 2: nötr davet dili (öneri). Ayrıca tek nokta ve haftalık trend karşılaştırması.
- Birincil metrik: D30 tutma. Kayıt sıklığı: hafta başına kilo kaydı sayısı.
- Koruyucu metrikler: kilo ekranını kayıt yapmadan kapatma oranı (artmamalı), uygulamayı silme oranı.
- Nitel: 8–10 kişi, "Bu düğmeyi gördüğünde ne hissettin?", "Grafikte yeni nokta sana ne anlatıyor?"

**Kanıt sınırı:** Bu öneriler dil ve tasarım ilkelerine dayanır; davetin davranış etkisi ölçülmeden bilinmez.

## 4. Erişilebilirlik kontrolü

| Kontrol | Öneri | Kaynak |
|---|---|---|
| Diyet aşım durumu | Renk tek başına bilgi taşımaz; metin zorunlu | WCAG 1.4.1; psikoloji-2026-11-05 E2 |
| Sayaç bitiş uyarısı | Titreşim ve görsel metin birlikte; ses yok | K6 |
| Sayaç okunması | Ekran okuyucu bitişte bir kez duyurur; her saniyede okuma yapmaz | Erişilebilirlik ilkesi (kod incelemesi gerekli) |
| Hareket azaltma | Sayaç halkası animasyonu varsa hareket azaltma ayarına uyar. Ana raporda bu kontrol eksik | Ana rapor, bölüm 5 |
| Yazı boyutu | Sayaç rakamı en büyük yazı boyutunda taşmamalı | Test edilmeli |
| İkincil metin rengi | Sayaç ve kilo bilgisindeki ikincil metin `textFaint` yerine `textDim` kullanmalı (koyu temada `textFaint` 4,5:1'in altında) | Ana rapor, bölüm 5 |

## 5. Reddedilenler ve nedenleri

- **Alınan kaloriyi büyük, kalanı küçük gösteren varsayılan düzen:** sayma odağı ve yeme bozukluğu riski (K1, K3). Varsayılan olarak reddedildi.
- **Kalan kalorinin eksi değer ve kırmızı gösterimi:** ceza hissi (K1). Reddedildi.
- **Dinlenme bitince kırmızı, "geç kaldın" ya da sürekli uyarı:** baskı; ayrıca ses ve bildirim native paket gerektirir.
- **Sabit 10 sn dinlenme:** kişisel ayar tercih edildi.
- **Her gün kilo kaydı için bildirim:** native paket gerektirir ve baskı üretir (K9).
- **Kilo kaydını seri (streak) ile bağlamak:** kayıp odaklı baskı (K9). Ana raporda S1 ile tutarlı biçimde reddedildi.
- **"Bugün tart", "Kaydı unutma" dili:** suçluluk (K9).
- **Kilo artışına kırmızı, düşüşe yeşil:** yargı yüklemesi (ana rapor H1 ile aynı).
- **Konfeti ya da ödül animasyonu kilo kaydında:** kanıt zayıf ve değişken ödül riski.

## 6. İnsan kararı gerekenler

1. **Diyet büyük sayı (3.1):** ürün kararı, yeme bozukluğu konusunda klinik danışman görüşü. A/B sonucu gelmeden varsayılan değiştirilmemeli.
2. **Dinlenme varsayılanı ve adımları (3.2):** spor alanı uzmanı onayı. `knowledge/antrenman.md` dosyasına dinlenme süresi eklenmelidir. Bu dosya ajanlar tarafından yazılmaz.
3. **Titreşim varsayılanı (açık ya da kapalı):** ürün kararı.
4. **Kilo davet sıklığı ve tekrar kuralı (3.3):** ürün ve klinik danışman kararı; haftalık varsayılan önerilir.
5. **Yeme bozukluğu ölçeği kullanımı:** etik onay ve klinik sorumlu gerekir. Bu rapor bu ölçümün yapılmasını önermez; yapılacaksa koşulları yazar.
6. **Literatür doğrulaması:** K2, K4 ve K7 "hatırlama" işaretli kaynaklardır; kullanılmadan önce kaynağa bakılmalıdır.
7. **Native paket kapsamı:** ses ve bildirim yeni build gerektirir. OTA kısıtı nedeniyle bu rapor bunları önermez; kapsam değişirse karar ürün sahibine aittir.

## 7. Sağlık sınırı

Bu rapor kilo, beslenme ya da ruh sağlığı üzerinde sonuç doğuracağını söylemez. Yeme bozukluğu ile ilgili bulgular risk işaretidir ve tıbbi değerlendirme yerine geçmez. Dinlenme süresi bir antrenman tavsiyesi değildir; değerin onayı spor alanı uzmanına aittir.

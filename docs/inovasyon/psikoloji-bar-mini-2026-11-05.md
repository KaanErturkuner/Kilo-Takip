# Psikoloji ve tasarım değerlendirmesi: kalori barı, Mini metin girişi, üçüncü taraf aydınlatması

Tarih: 2026-11-05
Kapsam: `docs/inovasyon/tasarim/diyet-kurulum-v4.html`, `docs/inovasyon/tasarim/README.md` ("Kurulum v4"), `src/theme.ts`, `src/mini.ts`
Durum: yalnızca rapor. Kod, tasarım dosyası ve `knowledge/` değiştirilmedi.

---

## 1. Özet

Kalori barında tek renk ya da tek ton yerine, konumu ve etiketi taşıyan, kırmızıyı dışarıda bırakan üç bölgeli bir şema öneriyoruz (mavi, hedef için teal/mint, sarımsı ton). Bar ince (8 px), ortadaki çizgi ve gri ölçek kalkmalı; eksen etiketindeki "1000" yanlış konumda duruyor, bu bir hata. Mini'ye yazdırılan alerji ve "sağlık nedeni" bilgisi bir yapay zekâ servisine gitmemeli: alerji yapısal kalmalı, açık metin yalnızca beğenmediği yiyecekler için kullanılmalı. Mini onayında maddeler şu an önceden "Onaylı" görünüyor; bu, onay değil varsayılan izindir ve düzeltilmeli.

---

## 2. Kanıt tablosu

| İddia | Kanıt düzeyi | Kaynak / not |
|---|---|---|
| Kalori ya da diyet takip uygulaması kullanımı, yeme bozukluğu belirtileriyle ilişkili. | Orta. Kesitsel çalışmalarda tutarlı, deneysel çalışmalarda ilişki gösterilemedi; nedensellik yok. | [Moody ve ark. 2025 gözden geçirme, 27 çalışma, European Eating Disorders Review (özet, PubMed)](https://www.ncbi.nlm.nih.gov/pubmed/39671845); [Anderberg, Kemps, Prichard 2025, 38 çalışma, Body Image (ScienceDirect)](https://www.sciencedirect.com/science/article/pii/S174014452400158X); [Sistematik gözden geçirme, PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC12547374/); [Wallace ve ark., SAGE, 15 çalışma](https://journals.sagepub.com/doi/10.1177/13591053251351222). Kalori sayan kullanıcılar arasında kilo ya da şekil gerekçesiyle takip edenlerde belirti daha fazla bildirildi (tek anket çalışması). |
| Renk tek başına motivasyonu ya da kaçınmayı değiştirir. | Zayıf. Bu raporda belirli bir kaynak doğrulanmadı; "kırmızı = kötü" etkisine dair sonuçlar tutarsız ve çoğu laboratuvar ölçeğinde. | Kanıt olmadan kesin etki yazılmıyor. |
| Renk körlüğü yaygındır; kırmızı-yeşil ayrımı bir kısım kullanıcıda çalışmaz. | Güçlü (yaygın kabul). Kuzey Avrupa kökenli erkeklerde yaklaşık %8, kadınlarda yaklaşık %0,5. Bu rakam kaynakla doğrulanmadı; ölçek olarak kullanılmalı. | Tasarım gerekçesi olarak yeterli; ayrıca doğrulama önerisi için bkz. Bölüm 5. |
| Grafik ve bileşen sınırları, metin dışındaki görsel öğeler en az 3:1 kontrast taşımalı. | Güçlü (standart). | [WCAG 2.1 Understanding 1.4.11 Non-text Contrast (W3C)](https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast.html). Metin için 1.4.3 ayrıca 4,5:1 ister. |
| Suçluluk ya da aciliyet üreten tasarım kısa vadede tutmayı artırır, uzun vadede güveni düşürür. | Zayıf ve bu raporda doğrulanmadı. Ürün kendi verisiyle ölçülmeden iddia edilmemeli. | Reddedilenler listesinde yer alıyor (Bölüm 6). |
| Alerji açık metni yapay zekâ servisine gönderilirse kullanıcı için kabul edilemez risk oluşur. | Hukuki ve etik sınır; kanıt tablosu değil, karar. KVKK'da sağlık verisi özel nitelikli kişisel veridir; hukuki değerlendirme için bir hukukçu gerekir. | Bu rapor hukuki tavsiye değildir. |

**Kanıt sınırı:** Bu bir uzman görüşü ve literatür taramasıdır; Kilo Takip'in kendi verisi değildir. Tutma ya da davranış etkisi için A/B testi gerekir. Kalori barı ve Mini girişinin yeme bozukluğu riskini ne ölçüde değiştirdiği bu raporla kesinleşmez.

---

## 3. Öneriler

### A. Kalori barı

**A1. Renk şeması (tek renk ve tek ton yerine üç bölge).** Kırmızı ve yeşil "iyi/kötü" ayrımı kullanılmaz; "fazla" için sıcak kırmızı-turuncu kullanılmaz. Her bölge hem konumla hem metinle okunur. Mavi ↔ sarımsı ton ekseni renk körlüklerinin çoğunda ayrışabilir olduğu için seçildi.

Önerilen taslak (koyu tema, zemin `#13122A` çevresinde):

| Bölge | Koyu tema | Açık tema | Yaklaşık kontrast (hesap) | Metin etiketi |
|---|---|---|---|---|
| Hedefin altında (0–1400 kcal) | `#6F9FD8` (mavi) | `#4A7FC0` (mavi) | Koyu: ≈6,8:1 zemine karşı. Açık: ≈4,1:1 beyaz karta karşı | "Hedefin altında" |
| Hedef aralığı (1400–1800 kcal, örnek) | `#8FE3D6` (mint) | `#0E7490` (teal, `colors.accent` açık) | Koyu: ≈12,6:1. Açık: ≈5,0:1 beyaz karta karşı | "Hedef aralığında" |
| Hedefin üstünde (1800–3000 kcal) | `#C9A36A` (kumsal) | `#B7791F` (ocher) | Koyu: ≈8:1. Açık: ≈3,6:1 | "Hedefin üstünde" |

Notlar:
- Hedef bölgesi en yoğun ve dolu (solid), dış bölgeler daha sönük; vurgu hedefte olur, dışarıdakiler yargı taşımaz.
- Bölgeler arasına 2 px boşluk (kart rengiyle) konur; bitişik tonlar birbirine yakınsa boşluk ayırır. Bu boşluk "orta çizgi" değildir, bölge sınırıdır.
- Kumsal ve ocher sarıya yakın olduğu için uyarı gibi okunabilir. Doygunluk düşük tutulmalı; kırmızıya kaymamalı.
- Metin etiketleri "çok az / uygun / fazla" yerine "hedefin altında / aralığında / üstünde" olmalı (Bölüm 3-A4).
- Gri ölçek (`--scale`) kaldırılır; üç bölge bu işi görür. Açık temada gri zemin beyaz üstünde yaklaşık 2,9:1 kalıyor ve WCAG 1.4.11'in altında.

**A2. Ortadaki çizgi (tick, `left:33.33%`) kaldırılır.** Anlamı yok; "1000 kcal" eşiği zaten "Emin misin?" ekranında gösteriliyor. Hedef bölgesinin kenarlarındaki `border:2px` de kaldırılır; sınır rengiyle yapılır.

**A3. Kalınlık.** Mevcut bar 16 px, hedef bölge 22 px (üstten ve alttan 3 px taşıyor), toplam görsel yük yüksek.
- Bar (track ve bölgeler): 8 px. Kabul aralığı 8–10 px.
- Hedef bölgesi taşma olmadan aynı yükseklikte (`top:0; bottom:0`).
- Nokta: 14 px, 2 px halka (`--ring`). Nokta 18 px'den küçülür ama okunurluğu korunur.
- Bar kutusu: dokunma hedefi değildir (etkileşimsiz); yükseklik azaltımı sorun çıkarmaz.

**A4. Etiketleme ve "çok az / fazla" kelimesi.** "Çok az" ve "fazla" yargı taşıyabilir, özellikle kilo verme hedefinde. Öneri: "Hedefin altında / aralığında / üstünde". Bu cümle hem durumu söyler hem de iyi-kötü ayrımı yapmaz. Kelime seçimi diyetisyen ve psikolog onayına bırakılır (Bölüm 7).

**A5. Eksen etiketi hatası (kesin hata, düzeltilmeli).** `axis` `justify-content:space-between` ile üç etiket taşıyor: "0", "1000", "3000 kcal". "1000" etiketi ortada, yani %50'de duruyor; bu konum 1500 kcal'e denk gelir. Gerçek 1000 kcal %33,3'tedir. Ya "1000" etiketi kaldırılır ya da %33,3'e mutlak konumlanır. Önerilen: yalnızca "0" ve "3000 kcal" etiketleri ve hedef aralığının etiketi (1400–1800).

**A6. Sayıları gizleme seçeneği (güvenlik önlemi).** Kalori rakamı yeme bozukluğu geçmişi olan kişi için tetikleyici olabilir. Ayarlara "Kalori rakamlarını gizle" anahtarı eklenmesi önerilir; açıkken bar konumu ve bölge etiketi görünür, sayı görünmez. Varsayılan kapalı kalır, ama uygulama giriş ekranında bu seçeneği ilk kez sunar. Gizlemeyi engelleyen hiçbir tasarım yapılmaz.

**A7. Durum metinleri.** "Önerilen aralığın altında" hem 0–1000 hem 1000–1400 için aynı metin. Bu metin korunur, ama 1000 kcal altı yalnızca "Emin misin?" ekranında geçer; bar bu eşiği göstermez (A2).

### B. Mini ile "alerji ve sağlık nedeni" ile "beslenme tercihi" sorularının yanıtlanması

**B1. Alerji sorusu yapısal kalmalı; Mini'ye gönderilmemeli.** Mevcut tasarım (`Laktozsuz`, `Glutensiz`, `Kuruyemişsiz`) doğru yönde. Açık metin alerji için kullanılmaz. Gerekçe: alerji bilgisi sağlık verisidir; yapay zekâ servisine gitmesi hem mahremiyet riski taşır hem de model yanlış eşlerse yanlış güvence verir. Alerji için Mini'nin çözümü, kullanıcının yanlış eşleşmeyi göremeyeceği bir güvence oluşturur.

**B2. "Alerjin ya da sağlık nedenin var mı?" sorusu bölünmeli.** "Sağlık nedeni" çok geniştir: diyabet, ilaç, gebelik, geçmiş yeme sorunu gibi konular dahil olabilir. Bu soru, kullanıcının bir teşhisi açıklamasını bekler; psikolojik olarak yargılanma ve utanç yaratır.
- Alerji: yapısal seçim (mevcut), "Başka bir alerjim var" gibi bir alan **açık metin olmadan**, "Ayrıntıyı uygulama içinde kaydetmiyoruz; alerjin varsa ürün etiketini kontrol et" notuyla.
- Sağlık kısıtı: sorulmaz. Eğer ihtiyaç varsa, "Bir hekim ya da diyetisyen sana özel bir beslenme kısıtı verdi mi?" evet/hayır sorusu; "evet" ise "Ayrıntıyı paylaşmak zorunda değilsin, bunu bir diyetisyenle konuşman yeterli" yazılır.

**B3. "Boş = yok" varsayımı, güvenlik açısından ayrıştırılmalı.** Beslenme tercihi ve "istemediklerin" alanı boşsa, "yok" saymak uygundur. Ancak alerji için bu güvenli değildir: boş alan "alerji yok" anlamına gelmez, sadece "yazılmadı" demektir. Özet ekranında alerji satırı "Seçilmedi" yerine "Belirtilmedi (bu bir güvence değildir)" yazmalı. Mevcut kod (`Seçilmedi`, satır 312) bunu "yok" gibi okutur.

**B4. Mini onayında maddeler önceden "Onaylı" olarak işaretli (kesin sorun).** `data-approve aria-pressed="true"` (satır 295-296) ve "Onaylı" metni: maddeler kullanıcı işlem yapmadan kabul edilmiş sayılıyor. Bu, onay değil varsayılan izindir ve tasarım ilkesi olarak reddedilmeli. Öneri: her madde başlangıçta "Onaylamıyorum" olarak gelir ya da hiç işaretli gelmez; kullanıcı her maddeyi açıkça "Onayla" ile kabul eder.

**B5. Her maddenin kaynağı görünmeli.** Onay kartında yalnızca "Mantar" yazıyor. Kullanıcı, yazdığı metinden hangi kelimenin hangi maddeye çevrildiğini görebilmeli: "Metninde: 'mantar, ıspanak' → Mantar, Ispanak". Bu, Mini'nin yanlış anlamasının kullanıcı tarafından yakalanmasını sağlar.

**B6. "Düzelt" düğmesi devre dışı ve işlevsiz (satır 297).** Eşleşmeyen madde için kullanıcının düzeltme yolu yok; bu bir kontrol değil süs. Ya düzenlenebilir hale getirilir ya da "Yazdığın şu kayıt kullanılmadı" açıklamasıyla kaldırılır.

**B7. Mini çevrimdışıysa metin kaybolmamalı (`OfflineProvider`).** `OfflineProvider` eşleşme yapmaz; kullanıcı yazdığını görüp "kaydedildi" sanabilir. Mini "şu an çalışmıyor" durumunda: "Yazdığın metin eşleştirilmedi; sonra tekrar deneyebilirsin" mesajı ve metnin taslakta kalması gerekir. `rate_limited` ve `not_configured` durumları da ayrı metinle.

**B8. Psikolojik çerçeve (soru nasıl sorulmalı).**
- Soruyu neden sorduğunu söyle: "Menünü sana uygun kurmak için" (tek cümle).
- "Bu bilgiyi paylaşmak zorunda değilsin" açık yazılmalı.
- "Yok" birinci sınıf bir seçenek olmalı; "geç" gibi atlama yerine.
- Kısıtlı menü göstergesi: çok sayıda besin grubunun (ör. "ekmek, pirinç, makarna, şeker, yağ") ya da "hiç", "asla", "hiçbir" gibi kelimelerin birlikte yazılması, Mini tarafından otomatik kabul edilmemeli; kullanıcıya nötr bir not gösterilir: "Menün çok kısıtlı kalabilir. İstersen bir diyetisyenle birlikte gözden geçirebilirsin." Bu not teşhis koymaz, bir yönlendirme önerisidir.
- Mini'nin sistem talimatına (`miniSystemPrompt`) bu adımda kilo verme niyetine yorum yapmama, beden ve yemek üzerine yargı içermeyen dil kullanma kuralı eklenmeli. Mevcut talimat tıbbi teşhisi yasaklıyor ama yeme bozukluğu riskini hiç anmıyor.

**B9. Yeme bozukluğu riski için sınır.** Bu adımda Mini'nin yaptığı tek iş "besin adı → menüden çıkar" eşlemesi olmalı; kalori, makro ya da kilo hedefiyle ilgili hiçbir yeni öneri bu metin girişinden üretilmemeli.

### C. Üçüncü taraf aydınlatması

Öneri (dil ve algı açısından; hukuki tavsiye değildir):

> **Yazdığın metin bir yapay zekâ servisine gönderilir**
> Bu alana yazdığın metin, menünü düzenlemek için bir yapay zekâ servisine gönderilir. Servis bu metni yalnızca bu isteği yanıtlamak için kullanır. [Sağlayıcı adı ve saklama süresi: karar bekliyor.] Alerjin ya da sağlık durumun hakkında bu alana yazmak zorunda değilsin. Bu alanı boş bırakırsan hiçbir metin gönderilmez ve menü yine oluşturulur.
> [Metni gönder] [Yazmadan devam et]

Açıklama:
- Cümle kısa ve düz Türkçe; "işleniyor", "veri aktarımı" gibi hukuki kelimeler yerine "gönderilir" ve "kullanılır".
- Açıklama alanın hemen yanında görünür; ayrı bir bağlantının arkasında gizlenmez.
- Düğme metni eylemi açıkça söyler: "Metni gönder" ve "Yazmadan devam et". "Tamam" gibi belirsiz düğmeler kullanılmaz.
- Servis adı (ör. "Anthropic") açıkça yazılsın mı, karar bekliyor. Şeffaflık açısından açık yazılması önerilir; hukuki gereklilik ayrı değerlendirilmeli.
- Açık rıza onayı (kutucuk) gerekip gerekmediği hukukçuya bırakılmalı. Kutucuk gerekiyorsa varsayılan işaretsiz olmalı.

---

## 4. Ölçüm planı

| Metrik | Yöntem | Süre / örneklem | Hedef / karar |
|---|---|---|---|
| Bar okuma doğruluğu (hedefin altında / aralığında / üstünde) | Kullanıcıya 3 değer gösterilir, 5 saniyede cevap | Pilot 5 kişi, sonra en az 30 | %90 ve üzeri doğruluk |
| Renk körlüğü okunurluğu | Color Oracle benzeri simülasyon ile ekran görüntüsü + en az 3 renk körü kullanıcıyla kısa test | Tasarım aşaması | Üç bölge simülasyonda ayırt edilebilir; yalnızca renge bağlı okuma yok |
| "Bu ekran beni suçlu hissettirdi mi?" | 5'li ölçek, tek soru | Pilot 30 | "Evet" oranı %10'un altında |
| Tutma (30 gün) | A/B: yeni bar ve Mini girişi ile mevcut tasarım | Yaklaşık 1.400 kullanıcı/kol (p1 0,30, p2 0,35, α 0,05, güç 0,80); trafiğe göre süre | Anlamlı artış ya da zarar yok |
| Güvenlik sinyali: "Evet" (1000 kcal altı) oranı | Analitik olay sayımı | A/B süresince | Artış varsa uyarı metni gözden geçirilir |
| Kalori rakamı gizleme açılma oranı | Ayar olayı | A/B süresince | Yüksek açılma, rakam bağımlılığı ya da stres sinyali olarak incelenir; kendi başına başarısızlık sayılmaz |
| Mini onay tamamlama ve düzeltme oranı | Olay sayımı | A/B süresince | Düşük onay oranı = yanlış eşleme sinyali; "Onayla" düğmesinin fark yaratması ölçülür |
| Kayıt bırakma (overshoot sonrası) | Günlük kayıt devamı | 14 gün | Kayıt bırakma artarsa bar tasarımı geri çekilir |

Not: A/B testi için etik onay ve kullanıcı rızası gerekir; bu test, sağlık verisi toplamayan bir tasarım değişikliği olarak da yürütülebilir.

---

## 5. Erişilebilirlik kontrolü

| Kontrol | Sonuç (hesap, mevcut tasarım) | Öneri |
|---|---|---|
| Koyu tema: gri ölçek ve zemin | ≈5,1:1 (geçer) | Gri ölçek kaldırılır |
| Koyu tema: hedef bölgesi (`#1F6B4B`) ve gri ölçek | ≈1,8:1 (WCAG 1.4.11 altında) | Yeni bölge renkleri (Bölüm 3-A1) |
| Koyu tema: hedef bölgesi ve zemin | ≈2,9:1 (sınırda) | Yeni bölge renkleri |
| Açık tema: gri ölçek ve zemin | ≈2,9:1 (geçmez) | Gri ölçek kaldırılır; yeni tonlar 3:1 üstünde |
| Açık tema: hedef bölgesi ve gri ölçek | ≈2,1:1 (geçmez) | Yeni renkler |
| Beyaz nokta, koyu tema, gri zemin | ≈3,6:1 (geçer) | 14 px nokta ve 2 px halka korunur |
| Metin: `--dim` açık/koyu | 15:1 üstü (rapor kaynağında belirtildi) | Değişmez; uygulamada doğrulanmalı |
| Renk körlüğü: kırmızı-yeşil ayrımı | Mevcut tasarımda hedef yeşil, dış bölge gri; açık tonlarda ayrım zayıf | Mavi ↔ sarımsı ekseni; etiket zorunlu |
| Ekran okuyucu | `role="img"` + `aria-label` var | Bölge ve durum metni "aria-live" ile okunur; sayı + bölge adı birlikte |

Hesaplar göreli parlaklık formülüyle elde edildi; uygulamada bir kontrast aracıyla ve simülasyonla doğrulanmalıdır.

---

## 6. Reddedilenler ve nedenleri

| Öneri / tasarım | Neden reddedildi |
|---|---|
| "Fazla" için kırmızı ya da kırmızıya yakın ton | Ceza hissi; kalori fazlası kötü gün gibi okunur. |
| Kırmızı-yeşil "iyi/kötü" bar | Renk körlüğünde ayrılmaz; yargı dili taşır. |
| Aşırı kalori aşımında titreşim, uyarı sesi, "kötü gün" dili | Suçluluk üretir, yeme bozukluğu riski taşır. |
| Serileme (streak) baskısı, "bugün kaçırdın" | Karanlık örüntü, suçluluk üretir. |
| Alerji açık metninin Mini'ye gönderilmesi | Sağlık verisi ve yanlış eşleme riski; yapısal seçim korunmalı. |
| Mini onay maddelerinin önceden "Onaylı" işaretlenmesi | Onay değil varsayılan izin; rıza ilkesine aykırı. |
| Boş alerji alanını "alerji yok" saymak | Güvenlik açığı. |
| Kalori rakamını gizlemeye engel (kapatılamaz gösterim) | Yeme bozukluğu riski taşıyan kullanıcıdan seçenek almak. |
| "Sağlık nedeni" geniş açık metin sorusu | Teşhis açıklatma baskısı; utanç ve mahremiyet riski. |
| Sağlık sınırını gizleyen tasarım ("tıbbi güvence değildir" yerine kısa not) | Güvence ile çelişen, yanıltıcı; açık not korunmalı. |
| Kalori hedefi ile yemek bölümünü tek ekranda yoğun gösterme | Yoğunluk ve sayı odağı artar. |

---

## 7. İnsan kararı gerekenler

1. **Alerjen kategorileri** (yumurta, soya, kabuklu deniz ürünü, susam): eksik liste ile menü alerji filtresi gibi görünüyor. **En yüksek güvenlik riski.** Liste tamamlanmadan alerji filtresi yayınlanmamalı ya da yalnızca "kategori eksik" uyarısıyla gösterilmeli. Diyetisyen ve gıda uzmanı.
2. **Kalori uyarı eşiği**: tasarımda 1000 kcal, `knowledge/beslenme.md` §3 taban 1200 kcal. Diyetisyen.
3. **Bar renkleri ve "hedefin altında / aralığında / üstünde" etiketleri**: psikolog ve tasarım onayı; kelime seçimi için yeme bozukluğu konusunda deneyimli bir uzman.
4. **Mini'ye metin gönderimi**: sağlayıcı adının açıklanması, saklama süresi, açık rıza kutucuğu gerekip gerekmediği. KVKK'da sağlık verisi özel nitelikli olduğu için hukukçu.
5. **Yeme bozukluğu yönlendirme metni**: hangi destek kaynağına yönlendirme yapılacağı ve metin, uzman ve yerel kaynaklarla belirlenmeli. Bu raporda numara ya da kurum önerilmedi.
6. **"Tıbbi güvence değildir" metni**: diyetisyen ve hukuk.
7. **Tutma A/B testi ve etik onay**: ürün ve etik kurul.
8. **Mini sistem talimatına yeme bozukluğu sınırlarının eklenmesi**: ürün, psikolog ve diyetisyen ortak onayı.

---

## 8. Sağlık sınırı

Bu rapor tıbbi değerlendirme değildir. Kalori hedefleri, renkler ve Mini'nin metin işleme biçimi kilo, beslenme ya da ruh sağlığı üzerinde sonuç doğuracağı yönünde bir iddia taşımaz. Yeme bozukluğu riski taşıyabilecek tasarım öğeleri işaretlenmiştir; bu işaretleme bir teşhis değildir. Kullanıcı sağlık durumu varsa bir hekim ya da diyetisyenle birlikte kontrol etmelidir.

---

## 9. Kanıt sınırı (özet)

- Bu bir uzman görüşü ve sınırlı literatür taramasıdır; ürünün kendi verisi değildir.
- Yeme bozukluğu ilişkisi kesitsel çalışmalara dayanır; nedensellik kurulamaz.
- Renk-motivasyon etkisi için güvenilir bir kaynak doğrulanamadı; tasarım kararları buna dayandırılmaz.
- Renk körlüğü oranları ve WCAG kuralları dışındaki iddialar kaynakla doğrulanmadı.
- Kesin etki için A/B testi gerekir.

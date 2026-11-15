# Rıza akışı: psikoloji değerlendirmesi

Tarih: 2026-11-06. Girdi: `psikoloji-2026-11-05.md`, `psikoloji-karar-2026-11-05.md`, `docs/meclis/tuzuk.md`, kodda rıza/onay araması (`src/`).

**Kanıt sınırı:** Uzman görüşü. Kullanıcı verisi yok, literatür bu oturumda doğrulanmadı. Hukuki ve tıbbi tavsiye değildir.

## 1. Koddaki durum

- `src/` içinde rıza, gizlilik ya da açık onay kapısı bulunamadı.
- `mini.ts`, `labs.ts`, `dietPrefs.ts` verileri `mini-analyze` işlevine gönderiyor. Bu gönderimler bir rıza kapısının arkasında görünmüyor. Ürün ve mühendislik bunu doğrulamalı.
- `auth.tsx` satır 87: "her şey bulutta duruyor". Kullanıcı bunu bilmeden kayıt yapıyor olabilir.

## 2. Karar seti

**K1 Sıra: önce fayda, sonra izin.** Kullanıcı önce takibi görür. Bulut ve yapay zekâ izni, o veri gönderilmeden hemen önce istenir. Ilk açılışta üç ayrı onay ekranı yorgunluk yaratır ve kararı zorlaştırır.

**K2 Zamanlama:**
- Bulut yedeği: ilk ölçüm kaydından önce, kayıt ekranında tek satır ve tek seçim. Ayrı ekran yok.
- Yapay zekâ analizi (Mini, laboratuvar dosyası): ilk kez kullanıldığı anda, eylemin yanında.
- Sözleşme ve gizlilik metni: kurulumda bağlantı olarak. Kaydırmadan geçmeyi zorlamaz.

**K3 Varsayılan:** İki kutu da işaretsiz. Otomatik kabul yok. Kabul etmeyen kullanıcıda temel takip açık kalır.

**K4 Düğmeler:** "Kabul ediyorum" ve "Kabul etmiyorum" aynı boyut, aynı renk ağırlığı, yan yana. "Kabul etmiyorum" soluk ya da küçük yazılmaz. Üçüncü seçenek "Daha sonra karar vereceğim" olabilir; seçilirse özellik kapalı kalır.

**K5 Geri alma:** Ayarlar > Gizlilik altında iki anahtar, her biri tek dokunuş. Kapatmak veriyi silmez. "Bulut verimi sil" ayrı bir eylemdir ve onay ister. Bu iki eylem aynı dille anlatılmaz.

## 3. Karanlık örüntü kontrol listesi

| Örüntü | Kural | Uygulanabilirlik |
|---|---|---|
| Önceden işaretli kutu | Yasak | Yeni ekranda geçerli; kod yok |
| Suçluluk dili ("Verilerini korumak istemiyor musun?") | Yasak | Metin henüz yazılmadı |
| "Kabul etmezsen kaybedersin" | Yasak. Sonuç tarafsız anlatılır: "Bulut yedeği kapalı kalır." | Doğrulanmalı: kabul etmeyince veri cihazda kalıyor mu |
| Gizli onay (ana düğme kabul, red küçük yazı) | Yasak | K4 ile çözülür |
| Sahte aciliyet ("Hemen onayla") | Yasak | Metin henüz yok |
| Zor geri alma (ayarda bulunmuyor) | Yasak | K5 ile çözülür |
| Her açılışta yeniden sorma | Yasak. Reddedilen dönemde tekrar gösterilmez; özellik istenince sorulur. | Kod gerekli |
| Rıza için ödül ya da rozet | Yasak | — |

## 4. Sağlık verisi ve yeme bozukluğu riski

- Rıza metninde yargı dili yok: "hedefi tutturmak", "aşmamak", "kötü gün", "bozdun" kullanılmaz. Dil "veri", "kayıt", "yedek" ile sınırlı.
- Rıza ekranında "yeme bozukluğu" ya da tarama dili kullanılmaz.
- Destek bilgisi tek nötr satır olarak verilir: "Yeme ve kilo konusunda bir sağlık uzmanıyla konuşabilirsin." Tanı ya da değerlendirme içermez.
- Bu satır şu ekranlarda bulunmalı: hedef belirleme (kalori ve kilo hedefi), Mini'nin kilo ya da kalori kaybı önerileri, verileri silme ekranı.
- Bu bir tasarım ilkesidir. Klinik danışman onayı gerekir (psikoloji-karar 6. madde).

## 5. Güven: "verilerim nerede?"

Önerilen kısa cevap:

> Kayıtların cihazında tutulur. Bulut yedeğini açarsan Supabase'te de tutulur. Mini'ye yazdığın metinler ve yüklediğin dosyalar yapay zekâ sağlayıcısına (ABD) gönderilir. İstediğin zaman kapatabilir ya da verilerini silebilirsin.

- "Güvenli", "asla paylaşılmaz", "şifreli" gibi koruma sözleri yazılmaz. Şifreleme ve saklama süreleri doğrulanmadan ifade edilmez.
- Cevap, ayarların ve gizlilik metninin içindeki bağlantıyla birlikte verilir.

## 6. İnsan kararı gerekenler

1. Sağlık verisi açık rızasının hukuki yeterliliği ve ABD'ye aktarım: hukuk görüşü. Psikoloji bu konuda görüş vermez.
2. Mini gönderimlerinin rıza olmadan çalışıp çalışmadığı: ürün ve mühendislik doğrulaması.
3. "Daha sonra" üçüncü seçeneğinin kabulü: ürün kararı.
4. Destek satırının metni ve yerleri: klinik danışman onayı.
5. Kapatma ile silme ayrımının teknik olarak doğruluğu: kod incelemesi (`storage.ts`, `sync.ts`).

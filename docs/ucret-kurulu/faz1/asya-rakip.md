# Asya rakip fiyat araştırması (Faz 1)

Tarih: 2026-11-06. Ülkeler: Japonya (JP), Güney Kore (KR), Singapur (SG), Tayvan (TW).

**Yöntem:** App Store sayfaları WebFetch ile okundu; fiyatlar sayfadan çıkarıldı, mağazada doğrulanmadı. Sayfalar çelişkili olabiliyor, bu yüzden aralıklar verildi. Kur: x-rates.com, 2026-11-06 15:05 UTC, 1 USD = JPY 158.29, KRW 1361.75, SGD 1.2824, TWD 32.78. Kur orta piyasa olarak etiketlenmemiş; USD değerleri yaklaşıktır.

## Doğrulanan 9 uygulama

| Uygulama | Ülke | Model | Aylık (yerel / USD) | Yıllık (yerel / USD) | Deneme | Not |
|---|---|---|---|---|---|---|
| あすけん | JP | Abonelik, ücretsizde reklam | ¥480 (~$3.03); ¥580 1 ay (~$3.66) | ¥4,400 (~$27.80); 6 ay ¥2,300 (~$14.53) | "トライアル" etiketi, süre yok | Aynı sayfada ¥3,980 yıllık da var; reklam gizleme premiumda |
| SmartDiet | JP | Tek seferlik satın alma, reklam kaldırma ayrı | Yok | Tek seferlik ¥1,280 (~$8.09) | Yok | Reklam kaldırma ¥780 (~$4.93) |
| FiNC | JP | Abonelik, uygulama içi puan (FiNCマイル) | ¥480 (~$3.03) | 6 ay ¥1,950 (~$12.32); yıllık yok | Var, süre yok | Ücretsizde banner reklam; ¥960 ila ¥8,700 ayrı ürünler, tür belirsiz |
| 筋トレカレンダー | JP | Abonelik, reklam kaldırma premiumda | ¥300 (~$1.90) | ¥2,500 (~$15.80) | Yok | Aynı ad başka sayfada ¥200 ve ¥1,480 |
| 인아웃 | KR | Abonelik, puan "사과", reklam | ₩13,900 ila 14,900 (~$10.21 ila 10.94) | ₩38,500 ila 39,500 özel (~$28.27 ila 29.01); ₩67,900 normal (~$49.86) | Yok görünüyor | Puan ₩3,500 ila 9,900; reklam izleme görevi var; sayfa sürümleri arasında fark |
| 칼로리 카운터 | KR | Abonelik, premium reklamsız | ₩22,000 (~$16.16) | Yok | Var, süre yok | Açıklamada US$14.99 yazıyor, çelişki |
| MyFitnessPal | SG | Freemium abonelik, ücretsiz sürümde reklam | S$14.98 ila 29.98 (~$11.68 ila 23.38) | S$68.98 (~$53.79); üst paket S$115.98 (~$90.45) | Var, süre yok | Premium Plus fiyatsız |
| fatsecret | SG | Abonelik | S$13.48 ila 19.48 (~$10.51 ila 15.19); 3 ay S$26.00 ila 37.90 | S$50.90 ila 77.90 (~$39.69 ila 60.74) | Yok | Dönem içi iptal ve iade yok |
| 30天內減重 | TW | Abonelik, reklam içerir | NT$340 (~$10.37), açıklamada | NT$1,990 (~$60.71), açıklamada | Var, süre yok | Mağaza listesinde para birimsiz $310 ve $1,990, çelişkili |

## Su takibi (yalnızca arama özeti, sayfa açılamadı)

- Water Tracker (Timeline LLC, JP): aylık ~¥180 ila 200 (~$1.14 ila 1.26); yıllık ~¥380 ila 750; ömür boyu ¥1,500 (~$9.48).
- WaterUp! (JP): aylık ¥1,000 (~$6.32); yıllık ¥2,900 (~$18.32); ömür boyu ¥6,000 (~$37.91).
- Aquio (JP): aylık ¥1,100 (~$6.95); yıllık ¥8,000 (~$50.54).
- Water Reminder (JP): kalıcı sürüm ¥2,500 ila 3,000 (~$15.80 ila 18.95); aylık ¥300.

## Bulgular

1. **Yerel aylık bant:** JP yaklaşık $1.9 ila 3.7; KR yaklaşık $10 ila 16; SG yaklaşık $10 ila 23; TW yaklaşık $10. Yıllık: JP $16 ila 28; KR $28 ila 50; SG $40 ila 61; TW yaklaşık $61.
2. **Model karışık:** Abonelik baskın. Tek seferlik satın alma (SmartDiet, WaterUp ömür boyu) ve reklam kaldırmanın ayrı satılması yaygın. Token ya da coin: yalnızca 인아웃 "사과" puanı görüldü; AI kredisi açıkça görülmedi.
3. **Reklam:** Ücretsiz sürümde reklam, premiumda reklamsız (あすけん, FiNC, 인아웃, 筋トレカレンダー, MyFitnessPal, 30天內減重).
4. **Deneme:** Çoğunda var, süre genelde gösterilmiyor.
5. **AI maliyeti:** Arama özetine göre traqqer (JP) ücretsizde AI'yı ayda 3 kez veriyor. Kilo Takip'in değişken AI maliyeti için bu bir sınır ölçütü olabilir; doğrulanmalı.

## Kısıtlar

- Fiyatlar sayfa anlık görüntüsü. Aynı uygulamanın farklı sayfalarında çelişki var (あすけん ¥3,980 ve ¥4,400; 인아웃 ₩13,900 ila 67,900; 30天內減重 $310 ve NT$340).
- Sürüm tarihleri çoğunlukla yılsız ya da göreli ("1日前"); fiyat tarihleri doğrulanamadı.
- Su takibi verileri yalnızca arama özetinden; sayfalar 429 hatası verdi.
- Kur tek kaynak. Çin anakarası kapsam dışı. App Store Connect'e erişilmedi.

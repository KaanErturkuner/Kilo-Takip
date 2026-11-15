# Çeviri rehberi (i18n)

Kilo Takip yedi dilde çalışır: **tr, en, de, es, ar, zh (basitleştirilmiş), ja**.
Yeni paket yok; sözlükler düz TypeScript. Altyapı `src/i18n/index.ts` içinde.

## Nasıl kullanılır

```ts
import { t, getLocale, formatNumber } from '../i18n';

<Text>{t('diet.remaining')}</Text>
t('water.goalLeft', { ml: 750 })        // "{ml} ml kaldı" → "750 ml kaldı"
new Intl.DateTimeFormat(getLocale(), { month: 'long' }).format(d)
```

- Metinler `src/i18n/locales/<alan>.ts` dosyasında, yedi dilin hepsi aynı dosyada.
- Anahtarlar alanın önekiyle başlar: `diet.*`, `sport.*`, `home.*`…
- Yer tutucular `{ad}` biçiminde; yedi dilde de **aynı adla** geçmeli.
- Ortak düğmeler zaten var: `common.ok`, `common.cancel`, `common.save`,
  `common.continue`, `common.back`, `common.close`, `common.delete`, `common.edit`,
  `common.yes`, `common.no`, `common.retry`, `common.apply`, `common.skip`,
  `common.done`, `common.start`, `common.loading`, `common.error`, `common.offline`,
  `common.optional`, `common.search`. Bunları yeniden tanımlama, kullan.

## Dil değişince ne olur

`App.tsx` bütün ağacı `key` ile yeniden kurar; her bileşen yeniden render olur ve
`t()` yeni dili döndürür. **Ama modül düzeyindeki sabitler yeniden hesaplanmaz.**

```ts
// YANLIŞ — dosya ilk yüklendiğinde bir kez çalışır, dil değişince eski kalır
const TABS = [{ key: 'home', label: t('app.tab.home') }];

// DOĞRU — her render'da çağrılır
const TABS = [{ key: 'home', labelKey: 'app.tab.home' }];
...
<Text>{t(tab.labelKey)}</Text>

// ya da
function tabs() { return [{ key: 'home', label: t('app.tab.home') }]; }
```

Bu, bu işin en kolay kaçırılan hatası. Modül düzeyinde `t(` çağrısı **olmamalı**.

## Asla çevrilmeyenler — kullanıcı verisindeki anahtarlar

Kullanıcının kaydında **saklanan** bir değer çevrilmez, çünkü anahtardır. Çevrilirse
eski kayıtlar eşleşmez, veri bozulur. Örnekler (kodda doğrula, liste tam değil):

- Öğün adları diyet kayıtlarında saklanıyorsa ("Kahvaltı", "Öğle", "Akşam") —
  saklanan değer Türkçe kalır, **gösterirken** bir eşleme fonksiyonuyla çevrilir.
- Gün adları programda (`TrainingDay.day`) saklanıyorsa — aynı kural.
- Antrenman türü anahtarları (`push`, `pull` …), `GoalKey`, `Caution` vb. kodlar.
- Supabase'e giden alan adları, AsyncStorage anahtarları.

Yöntem: saklanan değer → görünen metin için küçük bir fonksiyon yaz
(`mealLabel(name)`: bilinen bir Türkçe öğün adıysa çeviri anahtarına eşle, değilse
kullanıcının kendi yazdığı adı olduğu gibi göster).

Kullanıcının **kendi yazdığı** metin (besin adı, not, tarif adı) asla çevrilmez.

## Tarih, sayı, birim

- Ay ve gün adları için `Intl.DateTimeFormat(getLocale(), …)` kullan; Türkçe ay
  dizisini doğrudan göstermek yerine.
- Ondalık ayırıcı dile göre değişir (`72,5` / `72.5`): `formatNumber(n, digits)`.
- Birim kısaltmaları (kcal, g, ml, kg, cm) tüm dillerde aynı kalabilir. Çince ve
  Japonca metin içinde de "kcal" yazmak doğaldır.

## Çeviri kalitesi — en önemli kısım

Yanlış ya da yapay çeviri kullanıcıyı uygulamadan soğutur. Kurallar:

- **Doğal, ana dilde yazılmış gibi.** Kelime kelime çevirme; o dilde bir sağlık/fitness
  uygulamasının nasıl konuşacağını düşün.
- **Hitap:** Türkçe "sen" → İngilizce "you", Almanca **du** (Sie değil), İspanyolca
  **tú**, Arapça standart (fusha), kısa ve sıcak; Çince **你**; Japonca kibar
  **です・ます** biçimi, "あなた" kullanmaktan kaçın (öznesiz cümle doğal).
- **Kısa tut.** Düğme ve kutucuk başlıkları dar alanda; Almanca uzar, kısaltılmış ama
  anlaşılır seçenek seç. BÜYÜK HARFLİ etiketler Türkçede büyük harfse İngilizce,
  Almanca, İspanyolcada da büyük harf olsun; Arapça, Çince, Japoncada büyük harf yoktur.
- **Terim tutarlılığı.** Aynı kavram her yerde aynı kelime:

  | tr | en | de | es | ar | zh | ja |
  |---|---|---|---|---|---|---|
  | öğün | meal | Mahlzeit | comida | وجبة | 餐 / 餐食 | 食事 |
  | kahvaltı | breakfast | Frühstück | desayuno | الفطور | 早餐 | 朝食 |
  | öğle | lunch | Mittagessen | almuerzo | الغداء | 午餐 | 昼食 |
  | akşam (yemeği) | dinner | Abendessen | cena | العشاء | 晚餐 | 夕食 |
  | ara öğün | snack | Snack | tentempié | وجبة خفيفة | 加餐 | 間食 |
  | antrenman | workout | Training | entrenamiento | تمرين | 训练 | トレーニング |
  | set / tekrar | set / rep | Satz / Wdh. | serie / rep. | مجموعة / تكرار | 组 / 次 | セット / 回 |
  | hareket | exercise | Übung | ejercicio | تمرين | 动作 | 種目 |
  | kalori | calories | Kalorien | calorías | السعرات | 热量 | カロリー |
  | protein / karbonhidrat / yağ | protein / carbs / fat | Eiweiß / Kohlenhydrate / Fett | proteína / carbohidratos / grasa | بروتين / كربوهيدرات / دهون | 蛋白质 / 碳水 / 脂肪 | たんぱく質 / 炭水化物 / 脂質 |
  | su | water | Wasser | agua | الماء | 饮水 / 水 | 水分 |
  | tartı / kilo | weigh-in / weight | Wiegen / Gewicht | pesaje / peso | الوزن | 称重 / 体重 | 体重 |
  | hedef | goal / target | Ziel | objetivo | الهدف | 目标 | 目標 |
  | tahlil | lab results | Laborwerte / Befund | análisis | التحاليل | 化验 | 検査結果 |
  | ölçü (mezura) | measurements | Maße | medidas | القياسات | 围度 | サイズ |
  | rozet / başarım | badge / achievement | Abzeichen / Erfolg | insignia / logro | شارة / إنجاز | 徽章 / 成就 | バッジ / 実績 |

- **Uygulama ve yardımcı adları çevrilmez:** "Kilo Takip" ve "Mini" aynen kalır.
- **Sağlık dili:** teşhis, tedavi ya da sonuç vaadi ima eden kelime ekleme. Türkçe
  metin nasıl temkinliyse çeviri de öyle olsun.
- **Arapça:** sağdan sola düzende okunur; ok işaretleri (→) gerekiyorsa ← kullan.
  Cinsiyet belirsizse eril hitap standarttır, ama mümkünse cinsiyetsiz yapı seç.
- **Türkçe metin değişmez.** `tr` sözlüğüne kodda şu an yazan metni harfi harfine
  koy; Türkçe kullanıcı hiçbir fark görmemeli.

## Dosya sahipliği

Her ajan yalnızca kendisine verilen dosyalara ve kendi `locales/<alan>.ts`
dosyasına yazar. `src/i18n/index.ts`, `src/i18n/locales/index.ts` ve başka alanların
sözlükleri değiştirilmez. Başka bir alanın dosyasında çevrilmemiş metin görürsen
raporunda belirt, kendin düzeltme.

`knowledge/*.md`, `package.json`, `app.json` hiçbir koşulda değişmez.

## Bitirince

- `npx tsc --noEmit` — yalnızca kendi dosyalarındaki hatalar senin sorumluluğunda.
- `npx eslint <kendi dosyaların>` — yeni hata ekleme (depoda eski hatalar var).
- Raporda: çevrilen dosyalar, anahtar sayısı, veri anahtarı olduğu için **bilerek
  çevrilmeyen** değerler ve neden, emin olmadığın çeviriler.

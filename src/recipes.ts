/**
 * Tarif havuzu. Her tarif, besin veritabanındaki kimliklere ve miktarlara
 * dayanır; kalori ve makrolar oradan hesaplanır, elle yazılmaz. Böylece
 * tarif menüye eklendiğinde günlük toplam kendiliğinden doğru çıkar.
 *
 * Tarifler Türk mutfağının yaygın "fit" yemeklerinden derlendi; ölçüler
 * tek kişilik porsiyona göre yuvarlandı.
 */

import { FoodDef, foodById, foodName, Slot } from './foods';
import { getLang, hasKey, t } from './i18n';
import { Food } from './types';

export type RecipeItem = {
  /** foods.ts içindeki kimlik. */
  id: string;
  /** Besinin kendi biriminde miktar (g / ml / adet). */
  amount: number;
};

export type RecipeTag = 'practical' | 'highProtein' | 'lowCarb' | 'vegetarian' | 'sweet';

export type Recipe = {
  id: string;
  name: string;
  slots: Slot[];
  /** Hazırlık + pişirme, dakika. */
  minutes: number;
  items: RecipeItem[];
  /** Hesaba katılmayan eser malzemeler (soğan, baharat, limon kabuğu…). */
  extras?: string[];
  steps: string[];
  tags?: RecipeTag[];
};

/** Etiketin geçerli dildeki adı. */
export function recipeTagLabel(tag: RecipeTag): string {
  return t(`dietData.tag.${tag}`);
}

/** Eski kullanım `RECIPE_TAG_LABELS[t]` için; değer okunduğu anda çevrilir. */
export const RECIPE_TAG_LABELS = {} as Record<RecipeTag, string>;
for (const tag of ['practical', 'highProtein', 'lowCarb', 'vegetarian', 'sweet'] as const) {
  Object.defineProperty(RECIPE_TAG_LABELS, tag, { enumerable: true, get: () => recipeTagLabel(tag) });
}

export const RECIPES: Recipe[] = [
  // --- Kahvaltı ------------------------------------------------------------
  {
    id: 'protein-pankek',
    name: 'Protein pankek',
    slots: ['breakfast', 'snack'],
    minutes: 15,
    items: [
      { id: 'yulaf', amount: 60 },
      { id: 'yumurta', amount: 1 },
      { id: 'yumurtabeyaz', amount: 2 },
      { id: 'lor', amount: 60 },
      { id: 'muz', amount: 1 },
    ],
    extras: ['tarçın', 'kabartma tozu', 'tatlandırıcı'],
    steps: [
      'Yulafı rondoda un haline getir.',
      'Muzu ezip yumurta, yumurta beyazı ve lorla çırp.',
      'Yulaf ununu ekleyip akışkan bir hamur elde et.',
      'Yapışmaz tavada her iki yüzü 2–3 dakika pişir.',
    ],
    tags: ['highProtein', 'sweet'],
  },
  {
    id: 'yulafli-omlet',
    name: 'Yulaflı omlet',
    slots: ['breakfast'],
    minutes: 12,
    items: [
      { id: 'yulaf', amount: 30 },
      { id: 'yumurta', amount: 2 },
      { id: 'beyazpeynir', amount: 30 },
      { id: 'biber', amount: 60 },
    ],
    extras: ['maydanoz', 'karabiber'],
    steps: [
      'Yulafı 2 kaşık suyla ıslatıp 2 dakika beklet.',
      'Yumurtaları çırpıp yulaf, doğranmış biber ve peyniri ekle.',
      'Kısık ateşte kapağı kapalı 5–6 dakika pişir.',
    ],
    tags: ['highProtein', 'practical'],
  },
  {
    id: 'fit-menemen',
    name: 'Fit menemen',
    slots: ['breakfast'],
    minutes: 15,
    items: [
      { id: 'yumurta', amount: 3 },
      { id: 'domates', amount: 75 }, { id: 'salatalik', amount: 75 },
      { id: 'biber', amount: 100 },
      { id: 'zeytinyagi', amount: 10 },
    ],
    extras: ['pul biber', 'tuz'],
    steps: [
      'Zeytinyağında biberleri 3 dakika kavur.',
      'Rendelenmiş domatesi ekleyip suyunu çekene kadar pişir.',
      'Yumurtaları kırıp hafifçe karıştırarak pişir.',
    ],
    tags: ['practical', 'vegetarian', 'lowCarb'],
  },
  {
    id: 'lorlu-kase',
    name: 'Lorlu yaban mersinli kase',
    slots: ['breakfast', 'snack'],
    minutes: 5,
    items: [
      { id: 'lor', amount: 120 },
      { id: 'yabanmersini', amount: 80 },
      { id: 'badem', amount: 10 },
      { id: 'chia', amount: 10 },
    ],
    extras: ['tarçın'],
    steps: ['Loru kaseye al.', 'Üzerine meyve, badem ve chia serp.', 'Tarçın ekle.'],
    tags: ['practical', 'highProtein', 'vegetarian'],
  },
  {
    id: 'granola-kase',
    name: 'Yoğurtlu granola kasesi',
    slots: ['breakfast', 'snack'],
    minutes: 5,
    items: [
      { id: 'suzme', amount: 200 },
      { id: 'granola', amount: 40 },
      { id: 'cilek', amount: 100 },
      { id: 'bal', amount: 10 },
    ],
    steps: ['Yoğurdu kaseye al.', 'Granola ve çileği ekle.', 'Üzerine bal gezdir.'],
    tags: ['practical', 'sweet', 'vegetarian'],
  },
  {
    id: 'fistik-ezmeli-tost',
    name: 'Fıstık ezmeli muzlu tost',
    slots: ['breakfast', 'snack'],
    minutes: 5,
    items: [
      { id: 'tostekmek', amount: 2 },
      { id: 'fistikezmesi', amount: 20 },
      { id: 'muz', amount: 1 },
    ],
    extras: ['tarçın'],
    steps: ['Ekmekleri kızart.', 'Fıstık ezmesini sür.', 'Muz dilimlerini diz.'],
    tags: ['practical', 'sweet'],
  },
  {
    id: 'avokadolu-tost',
    name: 'Avokadolu yumurtalı tost',
    slots: ['breakfast'],
    minutes: 10,
    items: [
      { id: 'cavdar', amount: 60 },
      { id: 'avokado', amount: 60 },
      { id: 'yumurta', amount: 2 },
    ],
    extras: ['limon suyu', 'pul biber'],
    steps: [
      'Yumurtaları haşla ya da tavada pişir.',
      'Avokadoyu ezip limon ve pul biberle karıştır.',
      'Ekmeğe sürüp yumurtayı üzerine koy.',
    ],
    tags: ['practical', 'vegetarian'],
  },
  {
    id: 'klasik-kahvalti-tabagi',
    name: 'Peynirli yumurta tabağı',
    slots: ['breakfast'],
    minutes: 12,
    items: [
      { id: 'yumurta', amount: 2 },
      { id: 'beyazpeynir', amount: 40 },
      { id: 'yesilzeytin', amount: 20 },
      { id: 'domates', amount: 75 }, { id: 'salatalik', amount: 75 },
      { id: 'cavdar', amount: 50 },
    ],
    steps: ['Yumurtaları haşla.', 'Sebzeleri doğra.', 'Tabağa diz, ekmekle servis et.'],
    tags: ['practical', 'vegetarian'],
  },
  {
    id: 'yulaf-lapasi',
    name: 'Sütlü yulaf lapası',
    slots: ['breakfast'],
    minutes: 10,
    items: [
      { id: 'yulaf', amount: 60 },
      { id: 'sut', amount: 200 },
      { id: 'muz', amount: 1 },
      { id: 'ceviz', amount: 10 },
    ],
    extras: ['tarçın'],
    steps: [
      'Yulafı sütle kısık ateşte 5 dakika kaynat.',
      'Ocaktan al, muz ve cevizi ekle.',
    ],
    tags: ['practical', 'sweet', 'vegetarian'],
  },
  {
    id: 'protein-smoothie',
    name: 'Protein smoothie',
    slots: ['breakfast', 'snack'],
    minutes: 3,
    items: [
      { id: 'proteintozu', amount: 30 },
      { id: 'muz', amount: 1 },
      { id: 'sut', amount: 250 },
      { id: 'fistikezmesi', amount: 10 },
    ],
    steps: ['Hepsini blenderdan geçir.', 'Buzla servis et.'],
    tags: ['practical', 'highProtein', 'sweet'],
  },
  {
    id: 'chia-puding',
    name: 'Chia puding',
    slots: ['breakfast', 'snack'],
    minutes: 5,
    items: [
      { id: 'chia', amount: 20 },
      { id: 'sut', amount: 200 },
      { id: 'yabanmersini', amount: 80 },
      { id: 'bal', amount: 10 },
    ],
    steps: [
      'Chia ile sütü karıştır, buzdolabında en az 2 saat beklet.',
      'Üzerine meyve ve bal ekle.',
    ],
    tags: ['practical', 'sweet', 'vegetarian'],
  },
  {
    id: 'hindili-durum',
    name: 'Hindi füme dürüm',
    slots: ['breakfast', 'snack'],
    minutes: 7,
    items: [
      { id: 'lavas', amount: 60 },
      { id: 'hindifume', amount: 60 },
      { id: 'krempeynir', amount: 30 },
      { id: 'marul', amount: 50 },
    ],
    steps: ['Lavaşa krem peyniri sür.', 'Hindi ve maruldan diz.', 'Sıkıca sar, ikiye böl.'],
    tags: ['practical', 'highProtein'],
  },
  {
    id: 'cilekli-protein-yogurt',
    name: 'Çilekli protein yoğurt',
    slots: ['breakfast', 'snack'],
    minutes: 3,
    items: [
      { id: 'proteinyogurt', amount: 170 },
      { id: 'cilek', amount: 100 },
      { id: 'badem', amount: 10 },
    ],
    steps: ['Karıştır ve ye.'],
    tags: ['practical', 'highProtein', 'sweet', 'vegetarian'],
  },

  // --- Ana yemek -----------------------------------------------------------
  {
    id: 'izgara-tavuk-bulgur',
    name: 'Izgara tavuk + bulgur pilavı',
    slots: ['main'],
    minutes: 25,
    items: [
      { id: 'tavuk', amount: 150 },
      { id: 'bulgur', amount: 150 },
      { id: 'salata', amount: 150 },
      { id: 'zeytinyagi', amount: 10 },
    ],
    extras: ['kekik', 'limon', 'sarımsak'],
    steps: [
      'Tavuğu kekik, limon ve sarımsakla 15 dakika marine et.',
      'Izgarada her yüzü 5–6 dakika pişir.',
      'Bulgur pilavı ve salatayla servis et.',
    ],
    tags: ['highProtein'],
  },
  {
    id: 'sebzeli-tavuk-sis',
    name: 'Tavada sebzeli tavuk şiş',
    slots: ['main'],
    minutes: 30,
    items: [
      { id: 'tavuk', amount: 180 },
      { id: 'biber', amount: 100 },
      { id: 'domates', amount: 50 }, { id: 'salatalik', amount: 50 },
      { id: 'bulgur', amount: 120 },
      { id: 'zeytinyagi', amount: 10 },
    ],
    extras: ['mor soğan', 'kekik', 'tuz'],
    steps: [
      'Tavuğu kuşbaşı doğrayıp baharatlarla marine et.',
      'Sebzelerle birlikte şişe diz.',
      'Kızgın tavada çevirerek 12–15 dakika pişir.',
      'Bulgur pilavıyla servis et.',
    ],
    tags: ['highProtein'],
  },
  {
    id: 'firinda-somon-kinoa',
    name: 'Fırında somon + kinoa',
    slots: ['main'],
    minutes: 30,
    items: [
      { id: 'somon', amount: 150 },
      { id: 'kinoa', amount: 150 },
      { id: 'brokoli', amount: 150 },
      { id: 'limon', amount: 10 },
    ],
    extras: ['karabiber', 'dereotu'],
    steps: [
      'Somonu limon ve baharatla ovala.',
      '200 derece fırında 15–18 dakika pişir.',
      'Buharda brokoli ve kinoayla tabakla.',
    ],
    tags: ['highProtein'],
  },
  {
    id: 'tavuklu-makarna',
    name: 'Tavuklu sebzeli makarna',
    slots: ['main'],
    minutes: 25,
    items: [
      { id: 'tavuk', amount: 120 },
      { id: 'makarna', amount: 180 },
      { id: 'mantar', amount: 100 },
      { id: 'salca', amount: 20 },
      { id: 'zeytinyagi', amount: 10 },
    ],
    extras: ['sarımsak', 'fesleğen'],
    steps: [
      'Makarnayı haşla.',
      'Tavuğu ve mantarı zeytinyağında sotele.',
      'Salçayı ekleyip 2 dakika kavur, makarnayla karıştır.',
    ],
  },
  {
    id: 'mercimek-corbasi-ogun',
    name: 'Mercimek çorbası + çavdar ekmeği',
    slots: ['main'],
    minutes: 35,
    items: [
      { id: 'mercimekcorba', amount: 250 },
      { id: 'cavdar', amount: 50 },
    ],
    extras: ['limon', 'pul biber'],
    steps: ['Çorbayı ısıt.', 'Limon sıkıp ekmekle ye.'],
    tags: ['practical', 'vegetarian'],
  },
  {
    id: 'nohutlu-kinoa-salata',
    name: 'Nohutlu kinoa salatası',
    slots: ['main', 'snack'],
    minutes: 20,
    items: [
      { id: 'nohut', amount: 150 },
      { id: 'kinoa', amount: 100 },
      { id: 'salata', amount: 150 },
      { id: 'zeytinyagi', amount: 10 },
      { id: 'limon', amount: 10 },
    ],
    extras: ['nane', 'maydanoz'],
    steps: ['Kinoayı haşlayıp soğut.', 'Nohut ve sebzelerle karıştır.', 'Limon ve yağ ekle.'],
    tags: ['vegetarian', 'highProtein'],
  },
  {
    id: 'firin-kofte-patates',
    name: 'Fırında köfte + patates',
    slots: ['main'],
    minutes: 40,
    items: [
      { id: 'kofte', amount: 150 },
      { id: 'patates', amount: 200 },
      { id: 'salata', amount: 150 },
    ],
    extras: ['soğan', 'kimyon'],
    steps: [
      'Köfteleri yuvarlayıp tepsiye diz.',
      'Patatesleri dilimleyip yanına yerleştir.',
      '200 derecede 25–30 dakika pişir.',
    ],
    tags: ['highProtein'],
  },
  {
    id: 'ton-balikli-salata',
    name: 'Ton balıklı salata',
    slots: ['main', 'snack'],
    minutes: 10,
    items: [
      { id: 'tonbalik', amount: 120 },
      { id: 'salata', amount: 200 },
      { id: 'misir', amount: 60 },
      { id: 'zeytinyagi', amount: 10 },
      { id: 'limon', amount: 10 },
    ],
    steps: ['Tonun suyunu süz.', 'Sebzelerle karıştır.', 'Limon ve yağ ekle.'],
    tags: ['practical', 'highProtein'],
  },
  {
    id: 'karidesli-esmer-pirinc',
    name: 'Karidesli esmer pirinç',
    slots: ['main'],
    minutes: 25,
    items: [
      { id: 'karides', amount: 150 },
      { id: 'esmerpirinc', amount: 150 },
      { id: 'brokoli', amount: 150 },
      { id: 'zeytinyagi', amount: 10 },
    ],
    extras: ['sarımsak', 'soya sosu'],
    steps: [
      'Karidesi sarımsakla 3–4 dakika sotele.',
      'Brokoliyi buharda pişir.',
      'Esmer pirinçle tabakla.',
    ],
    tags: ['highProtein'],
  },
  {
    id: 'firinda-levrek',
    name: 'Fırında levrek + sebze',
    slots: ['main'],
    minutes: 35,
    items: [
      { id: 'levrek', amount: 180 },
      { id: 'kabak', amount: 150 },
      { id: 'biber', amount: 100 },
      { id: 'patates', amount: 150 },
      { id: 'zeytinyagi', amount: 10 },
    ],
    extras: ['limon', 'kekik'],
    steps: [
      'Sebzeleri doğrayıp tepsiye yay.',
      'Balığı üzerine koy, yağ ve limon gezdir.',
      '190 derecede 25 dakika pişir.',
    ],
    tags: ['highProtein'],
  },
  {
    id: 'tavuklu-patlicanli-bulgur',
    name: 'Tavuklu patlıcanlı bulgur',
    slots: ['main'],
    minutes: 35,
    items: [
      { id: 'tavuk', amount: 150 },
      { id: 'patlican', amount: 150 },
      { id: 'bulgur', amount: 150 },
      { id: 'salca', amount: 20 },
    ],
    extras: ['soğan', 'sarımsak'],
    steps: [
      'Patlıcanı tuzlu suda beklet, süz.',
      'Tavuğu kavur, patlıcan ve salçayı ekle.',
      'Bulguru ekleyip suyunu çekene kadar pişir.',
    ],
  },
  {
    id: 'fit-nugget',
    name: 'Fırında fit nugget',
    slots: ['main', 'snack'],
    minutes: 35,
    items: [
      { id: 'tavuk', amount: 150 },
      { id: 'yulaf', amount: 30 },
      { id: 'yumurta', amount: 1 },
      { id: 'patates', amount: 150 },
    ],
    extras: ['pul biber', 'tuz'],
    steps: [
      'Tavuğu parmak şeklinde kes.',
      'Yumurtaya batırıp öğütülmüş yulafa bula.',
      '200 derecede 25 dakika pişir.',
    ],
    tags: ['highProtein'],
  },
  {
    id: 'kuru-fasulye-pilav',
    name: 'Kuru fasulye + pilav',
    slots: ['main'],
    minutes: 45,
    items: [
      { id: 'kurufasulye', amount: 200 },
      { id: 'pirinc', amount: 150 },
      { id: 'tursu', amount: 100 },
    ],
    extras: ['soğan', 'salça'],
    steps: ['Fasulyeyi pişir.', 'Pilavı demle.', 'Turşuyla servis et.'],
    tags: ['vegetarian'],
  },
  {
    id: 'hindi-tatli-patates',
    name: 'Izgara hindi + tatlı patates',
    slots: ['main'],
    minutes: 40,
    items: [
      { id: 'hindi', amount: 160 },
      { id: 'tatlipatates', amount: 200 },
      { id: 'ispanak', amount: 150 },
    ],
    extras: ['kekik', 'karabiber'],
    steps: [
      'Tatlı patatesi fırında 25 dakika pişir.',
      'Hindiyi ızgarada pişir.',
      'Ispanağı sotele, birlikte tabakla.',
    ],
    tags: ['highProtein'],
  },
  {
    id: 'tofu-sote',
    name: 'Tofulu sebze sote',
    slots: ['main'],
    minutes: 25,
    items: [
      { id: 'tofu', amount: 150 },
      { id: 'brokoli', amount: 150 },
      { id: 'biber', amount: 100 },
      { id: 'esmerpirinc', amount: 120 },
      { id: 'zeytinyagi', amount: 10 },
    ],
    extras: ['soya sosu', 'zencefil'],
    steps: ['Tofuyu küp doğrayıp kızart.', 'Sebzeleri ekleyip 5 dakika sotele.', 'Pirinçle servis et.'],
    tags: ['vegetarian'],
  },
  {
    id: 'etli-sebze-guvec',
    name: 'Etli sebze güveç',
    slots: ['main'],
    minutes: 60,
    items: [
      { id: 'dana', amount: 150 },
      { id: 'kabak', amount: 150 },
      { id: 'biber', amount: 100 },
      { id: 'patlican', amount: 100 },
      { id: 'salca', amount: 20 },
      { id: 'bulgur', amount: 100 },
    ],
    extras: ['soğan', 'sarımsak', 'defne yaprağı'],
    steps: [
      'Eti mühürle.',
      'Sebzeleri ve salçayı ekle, su ilave et.',
      '180 derecede 45 dakika fırınla.',
    ],
  },
  {
    id: 'tavuklu-yogurtlu-salata',
    name: 'Tavuklu yoğurt soslu salata',
    slots: ['main'],
    minutes: 20,
    items: [
      { id: 'tavuk', amount: 150 },
      { id: 'marul', amount: 150 },
      { id: 'yogurt', amount: 60 },
      { id: 'cavdar', amount: 40 },
      { id: 'kasar', amount: 20 },
    ],
    extras: ['sarımsak', 'limon'],
    steps: [
      'Tavuğu ızgarada pişirip dilimle.',
      'Yoğurda sarımsak ve limon ekleyip sos yap.',
      'Marul, kruton ve peynirle karıştır.',
    ],
    tags: ['highProtein'],
  },
  {
    id: 'karnabahar-tavuk-firin',
    name: 'Fırında karnabaharlı tavuk',
    slots: ['main'],
    minutes: 40,
    items: [
      { id: 'tavuk', amount: 150 },
      { id: 'karnabahar', amount: 200 },
      { id: 'yogurt', amount: 100 },
    ],
    extras: ['sarımsak', 'kekik'],
    steps: [
      'Tavuğu yoğurtlu sosla marine et.',
      'Karnabaharla tepsiye diz.',
      '200 derecede 30 dakika pişir.',
    ],
    tags: ['highProtein', 'lowCarb'],
  },
  {
    id: 'barbunya-pilaki',
    name: 'Barbunya pilaki',
    slots: ['main'],
    minutes: 50,
    items: [
      { id: 'barbunya', amount: 200 },
      { id: 'havuc', amount: 80 },
      { id: 'zeytinyagi', amount: 15 },
      { id: 'cavdar', amount: 50 },
    ],
    extras: ['soğan', 'patates', 'limon'],
    steps: ['Sebzeleri zeytinyağında kavur.', 'Barbunyayı ekleyip pişir.', 'Soğuyunca limonla ye.'],
    tags: ['vegetarian'],
  },
  {
    id: 'somonlu-avokado-salata',
    name: 'Somonlu avokado salatası',
    slots: ['main'],
    minutes: 15,
    items: [
      { id: 'somon', amount: 150 },
      { id: 'avokado', amount: 60 },
      { id: 'roka', amount: 100 },
      { id: 'limon', amount: 10 },
    ],
    steps: ['Somonu tavada pişir.', 'Roka ve avokadoyu tabakla.', 'Limon gezdir.'],
    tags: ['highProtein', 'lowCarb'],
  },
  {
    id: 'ev-tavuk-durum',
    name: 'Ev yapımı tavuk dürüm',
    slots: ['main'],
    minutes: 20,
    items: [
      { id: 'tavuk', amount: 150 },
      { id: 'lavas', amount: 60 },
      { id: 'marul', amount: 50 },
      { id: 'yogurt', amount: 50 },
      { id: 'domates', amount: 40 }, { id: 'salatalik', amount: 40 },
    ],
    extras: ['pul biber', 'sarımsak'],
    steps: [
      'Tavuğu baharatlayıp tavada pişir.',
      'Yoğurdu sarımsakla karıştır.',
      'Lavaşa sosu sür, malzemeleri diz ve sar.',
    ],
    tags: ['highProtein'],
  },

  // --- Ara öğün ------------------------------------------------------------
  {
    id: 'ev-protein-bar',
    name: 'Ev yapımı protein bar',
    slots: ['snack'],
    minutes: 15,
    items: [
      { id: 'yulaf', amount: 60 },
      { id: 'fistikezmesi', amount: 30 },
      { id: 'bal', amount: 20 },
      { id: 'proteintozu', amount: 30 },
    ],
    steps: [
      'Hepsini karıştırıp hamur kıvamı al.',
      'Kalıba bastırıp buzdolabında 1 saat beklet.',
      'Dilimle.',
    ],
    tags: ['highProtein', 'sweet'],
  },
  {
    id: 'muzlu-yogurt-tatlisi',
    name: 'Muzlu yoğurt tatlısı',
    slots: ['snack'],
    minutes: 5,
    items: [
      { id: 'suzme', amount: 200 },
      { id: 'muz', amount: 1 },
      { id: 'ceviz', amount: 10 },
      { id: 'bittercikolata', amount: 10 },
    ],
    steps: ['Yoğurdu kaseye al.', 'Muzu dilimleyip üzerine diz.', 'Ceviz ve çikolata serp.'],
    tags: ['practical', 'sweet', 'highProtein', 'vegetarian'],
  },
  {
    id: 'elma-fistik-ezmesi',
    name: 'Elma + fıstık ezmesi',
    slots: ['snack'],
    minutes: 3,
    items: [
      { id: 'elma', amount: 1 },
      { id: 'fistikezmesi', amount: 20 },
    ],
    steps: ['Elmayı dilimle.', 'Fıstık ezmesine batırarak ye.'],
    tags: ['practical', 'sweet', 'vegetarian'],
  },
  {
    id: 'yogurtlu-meyve-kase',
    name: 'Yoğurtlu meyve kasesi',
    slots: ['snack'],
    minutes: 4,
    items: [
      { id: 'yogurt', amount: 150 },
      { id: 'cilek', amount: 100 },
      { id: 'kuruuzum', amount: 10 },
    ],
    steps: ['Karıştır.'],
    tags: ['practical', 'sweet', 'vegetarian'],
  },
  {
    id: 'humuslu-havuc',
    name: 'Humuslu havuç çubukları',
    slots: ['snack'],
    minutes: 5,
    items: [
      { id: 'humus', amount: 80 },
      { id: 'havuc', amount: 120 },
    ],
    steps: ['Havucu çubuk doğra.', 'Humusa batırarak ye.'],
    tags: ['practical', 'vegetarian'],
  },
  {
    id: 'lor-toplari',
    name: 'Lor topları',
    slots: ['snack'],
    minutes: 15,
    items: [
      { id: 'lor', amount: 150 },
      { id: 'hurma', amount: 2 },
      { id: 'ceviz', amount: 20 },
      { id: 'chia', amount: 10 },
    ],
    extras: ['hindistan cevizi rendesi'],
    steps: ['Hurmayı ve cevizi rondodan geçir.', 'Lorla yoğur, top yap.', 'Buzdolabında dinlendir.'],
    tags: ['highProtein', 'sweet', 'vegetarian'],
  },
  {
    id: 'kefirli-smoothie',
    name: 'Kefirli muz smoothie',
    slots: ['snack', 'breakfast'],
    minutes: 3,
    items: [
      { id: 'kefir', amount: 250 },
      { id: 'muz', amount: 1 },
      { id: 'chia', amount: 10 },
    ],
    steps: ['Blenderdan geçir.'],
    tags: ['practical', 'sweet', 'vegetarian'],
  },
  {
    id: 'yulafli-havuclu-tatli',
    name: 'Yulaflı havuçlu fit tatlı',
    slots: ['snack'],
    minutes: 20,
    items: [
      { id: 'yulaf', amount: 60 },
      { id: 'havuc', amount: 100 },
      { id: 'hurma', amount: 2 },
      { id: 'ceviz', amount: 15 },
    ],
    extras: ['tarçın'],
    steps: ['Havucu rendele.', 'Hurma ve yulafla yoğur.', 'Toplayıp buzdolabında beklet.'],
    tags: ['sweet', 'vegetarian'],
  },
  {
    id: 'peynirli-gevrek',
    name: 'Lorlu gevrek ekmek',
    slots: ['snack'],
    minutes: 4,
    items: [
      { id: 'galeta', amount: 20 },
      { id: 'lor', amount: 60 },
      { id: 'domates', amount: 25 }, { id: 'salatalik', amount: 25 },
    ],
    steps: ['Gevrek ekmeğe loru sür.', 'Domates dilimlerini diz.'],
    tags: ['practical', 'vegetarian'],
  },
  {
    id: 'fit-muffin',
    name: 'Çikolatalı fit muffin',
    slots: ['snack'],
    minutes: 30,
    items: [
      { id: 'yulaf', amount: 60 },
      { id: 'yumurta', amount: 1 },
      { id: 'muz', amount: 1 },
      { id: 'bittercikolata', amount: 15 },
      { id: 'proteintozu', amount: 15 },
    ],
    extras: ['kabartma tozu', 'kakao'],
    steps: [
      'Muzu ezip yumurta ile çırp.',
      'Yulaf ununu, protein tozunu ve kakaoyu ekle.',
      'Çikolatayı ekleyip 180 derecede 18 dakika pişir.',
    ],
    tags: ['sweet', 'highProtein'],
  },
];

// ---------------------------------------------------------------------------

/**
 * Bir tarif malzemesini öğün satırına çevirir. Satır kayda yazıldığı için
 * Türkçe havuz adı ve "adet" birimi kullanılır; ekranda `foodLine` ile çevrilir.
 */
export function itemToFood(def: FoodDef, amount: number): Food {
  const k = amount / def.per;
  const label =
    def.unit === 'adet'
      ? `${def.name} ${amount} adet`
      : `${def.name} ${Math.round(amount)} ${def.unit}`;
  return {
    name: label,
    kcal: Math.round(def.kcal * k),
    p: Math.round(def.p * k * 10) / 10,
    c: Math.round(def.c * k * 10) / 10,
    f: Math.round(def.f * k * 10) / 10,
  };
}

/** Tarifin öğüne eklenecek satırları. Havuzda olmayan kimlikler atlanır. */
export function recipeFoods(recipe: Recipe): Food[] {
  const out: Food[] = [];
  for (const item of recipe.items) {
    const def = foodById(item.id);
    if (def) out.push(itemToFood(def, item.amount));
  }
  return out;
}

export type Totals = { kcal: number; p: number; c: number; f: number };

export function recipeTotals(recipe: Recipe): Totals {
  return recipeFoods(recipe).reduce<Totals>(
    (t, f) => ({
      kcal: t.kcal + f.kcal,
      p: Math.round((t.p + f.p) * 10) / 10,
      c: Math.round((t.c + f.c) * 10) / 10,
      f: Math.round((t.f + f.f) * 10) / 10,
    }),
    { kcal: 0, p: 0, c: 0, f: 0 }
  );
}

// ---- Gösterim ---------------------------------------------------------------
// Tarifin kimliği ve Türkçe metni veride kalır; öğüne eklenen satırlar da
// Türkçe havuz adıyla yazılır (bkz. itemToFood). Ekranda bunlar kullanılır.

/** Türkçede veriyi, diğer dillerde sözlükteki karşılığı (yoksa veriyi) verir. */
function tx(key: string, fallback: string): string {
  if (getLang() === 'tr') return fallback;
  return hasKey(key) ? t(key) : fallback;
}

/** Tarifin geçerli dildeki adı. */
export function recipeName(recipe: Recipe): string {
  return tx(`dietData.recipe.${recipe.id}.name`, recipe.name);
}

/** Tarifin adımları geçerli dilde. */
export function recipeSteps(recipe: Recipe): string[] {
  return recipe.steps.map((s, i) => tx(`dietData.recipe.${recipe.id}.s${i}`, s));
}

/** Kaloriye katılmayan eser malzemeler geçerli dilde. */
export function recipeExtras(recipe: Recipe): string[] {
  return (recipe.extras ?? []).map((e) => tx(`dietData.extra.${e}`, e));
}

/** Dile uygun liste ayırıcısı: ", " / "、" / "، ". */
export function listSep(): string {
  return t('dietData.listSep');
}

/** Malzeme adları geçerli dilde — "i" ekranında ve aramada kullanılır. */
export function ingredientNames(recipe: Recipe): string[] {
  return recipe.items.map((i) => {
    const def = foodById(i.id);
    return def ? foodName(def) : i.id;
  });
}

/** Türkçe malzeme adları — dilden bağımsız arama için. */
function ingredientNamesTr(recipe: Recipe): string[] {
  return recipe.items.map((i) => foodById(i.id)?.name ?? i.id);
}

/** Öğün adından öğün tipini tahmin eder ("Kahvaltı" → breakfast). */
export function slotFromMealName(name: string): Slot {
  const n = name.toLocaleLowerCase('tr-TR');
  if (n.includes('kahvaltı') || n.includes('sabah')) return 'breakfast';
  if (n.includes('ara') || n.includes('atıştır')) return 'snack';
  return 'main';
}

export function recipeById(id: string): Recipe | undefined {
  return RECIPES.find((r) => r.id === id);
}

export function searchRecipes(query: string, slot?: Slot, tag?: RecipeTag): Recipe[] {
  const q = query.trim().toLocaleLowerCase('tr-TR');
  const ql = query.trim().toLocaleLowerCase();
  return RECIPES.filter((r) => {
    if (slot && !r.slots.includes(slot)) return false;
    if (tag && !r.tags?.includes(tag)) return false;
    if (!q) return true;
    return (
      r.name.toLocaleLowerCase('tr-TR').includes(q) ||
      ingredientNamesTr(r).some((n) => n.toLocaleLowerCase('tr-TR').includes(q)) ||
      recipeName(r).toLocaleLowerCase().includes(ql) ||
      ingredientNames(r).some((n) => n.toLocaleLowerCase().includes(ql))
    );
  });
}

/**
 * Öğündeki besin adlarından kimlik çıkarır. Öğün satırları
 * "Tavuk göğsü (ızgara) 150 g" biçiminde tutuluyor; sondaki miktar atılıp
 * havuzdaki adla eşleştiriliyor.
 */
export function idsFromItemNames(names: string[], foods: FoodDef[]): string[] {
  const out: string[] = [];
  for (const raw of names) {
    const base = raw.replace(/\s+[\d.,]+\s*(g|ml|adet)\s*$/i, '').trim().toLocaleLowerCase('tr-TR');
    const hit = foods.find((f) => f.name.toLocaleLowerCase('tr-TR') === base);
    if (hit && !out.includes(hit.id)) out.push(hit.id);
  }
  return out;
}

export type RecipeMatch = { recipe: Recipe; have: number; missing: string[] };

/**
 * Elindeki malzemelerle yapılabilecek tarifler. En çok örtüşen başta olur;
 * eksik malzemeler de listelenir ki kişi neyi alması gerektiğini görsün.
 */
export function recipesFromIds(ids: string[], slot?: Slot, minHave = 1): RecipeMatch[] {
  const owned = new Set(ids);
  return RECIPES.filter((r) => !slot || r.slots.includes(slot))
    .map((r) => {
      const have = r.items.filter((i) => owned.has(i.id)).length;
      // Eksik malzemeler yalnızca gösterilir — geçerli dilde
      const missing = r.items
        .filter((i) => !owned.has(i.id))
        .map((i) => {
          const def = foodById(i.id);
          return def ? foodName(def) : i.id;
        });
      return { recipe: r, have, missing };
    })
    .filter((m) => m.have >= minHave)
    .sort((a, b) => b.have - a.have || a.missing.length - b.missing.length);
}

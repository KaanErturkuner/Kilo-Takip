// Bu dosya scripts/fdc-yerel.mjs ile üretildi; elle düzenlemeyin.
// USDA FoodData Central (kamu malı), değerler 100 g başına.
// Lif ve şeker gram, sodyum miligram cinsindedir. kcal/protein/yağ/karbonhidrat
// burada yok: onlar foods.ts'de kalır (knowledge/beslenme.md onayı).

export type FdcNutrients = {
  fdc: number;
  desc: string;
  source: 'Foundation' | 'SR Legacy';
  fiber?: number | null;
  sugar?: number | null;
  sodium?: number | null;
  /** Ev ölçüleri: birim başına gram (USDA). */
  portions: { unit: string; amount: number; grams: number }[];
};

export const FDC_NUTRIENTS: Record<string, FdcNutrients> = {
  tavuk: {"fdc":171477,"desc":"Chicken, broilers or fryers, breast, meat only, cooked, roasted","source":"SR Legacy","fiber":0,"sugar":0,"sodium":74,"portions":[{"unit":"bardak","amount":1,"grams":140}]},
  tavukbut: {"fdc":172388,"desc":"Chicken, broilers or fryers, thigh, meat only, cooked, roasted","source":"SR Legacy","fiber":0,"sugar":0,"sodium":106,"portions":[]},
  hindi: {"fdc":171496,"desc":"Turkey, whole, breast, meat only, cooked, roasted","source":"SR Legacy","fiber":0,"sugar":0,"sodium":99,"portions":[]},
  dana: {"fdc":174721,"desc":"Beef, New Zealand, imported, eye round, separable lean only, cooked, slow roasted","source":"SR Legacy","fiber":0,"sugar":0,"sodium":43,"portions":[]},
  bonfile: {"fdc":173117,"desc":"Beef, tenderloin, steak, separable lean only, trimmed to 1/8\" fat, choice, cooked, broiled","source":"SR Legacy","fiber":0,"sugar":0,"sodium":59,"portions":[]},
  somon: {"fdc":175168,"desc":"Fish, salmon, Atlantic, farmed, cooked, dry heat","source":"SR Legacy","fiber":0,"sugar":0,"sodium":61,"portions":[]},
  levrek: {"fdc":173694,"desc":"Fish, sea bass, mixed species, cooked, dry heat","source":"SR Legacy","fiber":0,"sugar":null,"sodium":87,"portions":[]},
  hamsi: {"fdc":174182,"desc":"Fish, anchovy, european, raw","source":"SR Legacy","fiber":0,"sugar":0,"sodium":104,"portions":[]},
  tonbalik: {"fdc":333961,"desc":"Tuna; chunk light; canned in water; drained solids","source":"Foundation","fiber":null,"sugar":null,"sodium":null,"portions":[]},
  uskumru: {"fdc":175120,"desc":"Fish, mackerel, Atlantic, cooked, dry heat","source":"SR Legacy","fiber":0,"sugar":null,"sodium":83,"portions":[]},
  sardalya: {"fdc":175139,"desc":"Fish, sardine, Atlantic, canned in oil, drained solids with bone","source":"SR Legacy","fiber":0,"sugar":0,"sodium":307,"portions":[{"unit":"bardak","amount":1,"grams":149}]},
  karides: {"fdc":175180,"desc":"Crustaceans, shrimp, cooked","source":"SR Legacy","fiber":null,"sugar":null,"sodium":111,"portions":[]},
  yumurta: {"fdc":171287,"desc":"Egg, whole, raw, fresh","source":"SR Legacy","fiber":0,"sugar":0.4,"sodium":142,"portions":[{"unit":"bardak","amount":1,"grams":243}]},
  yumurtabeyaz: {"fdc":172183,"desc":"Egg, white, raw, fresh","source":"SR Legacy","fiber":0,"sugar":0.7,"sodium":166,"portions":[{"unit":"bardak","amount":1,"grams":243}]},
  mercimek: {"fdc":172421,"desc":"Lentils, mature seeds, cooked, boiled, without salt","source":"SR Legacy","fiber":7.9,"sugar":1.8,"sodium":2,"portions":[{"unit":"bardak","amount":1,"grams":198},{"unit":"yemek kaşığı","amount":1,"grams":12}]},
  nohut: {"fdc":173757,"desc":"Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled, without salt","source":"SR Legacy","fiber":7.6,"sugar":4.8,"sodium":7,"portions":[{"unit":"bardak","amount":1,"grams":164}]},
  kurufasulye: {"fdc":175203,"desc":"Beans, white, mature seeds, cooked, boiled, without salt","source":"SR Legacy","fiber":6.3,"sugar":0.3,"sodium":6,"portions":[{"unit":"bardak","amount":1,"grams":179},{"unit":"yemek kaşığı","amount":1,"grams":11}]},
  barbunya: {"fdc":175240,"desc":"Beans, cranberry (roman), mature seeds, cooked, boiled, with salt","source":"SR Legacy","fiber":8.6,"sugar":null,"sodium":237,"portions":[{"unit":"bardak","amount":1,"grams":177}]},
  tofu: {"fdc":172475,"desc":"Tofu, raw, firm, prepared with calcium sulfate","source":"SR Legacy","fiber":2.3,"sugar":null,"sodium":14,"portions":[{"unit":"bardak","amount":0.5,"grams":252}]},
  yogurttam: {"fdc":2259793,"desc":"Yogurt, plain, whole milk","source":"Foundation","fiber":null,"sugar":null,"sodium":41.8,"portions":[]},
  sutyagsiz: {"fdc":169868,"desc":"Milk, fluid, nonfat, calcium fortified (fat free or skim)","source":"SR Legacy","fiber":0,"sugar":4.9,"sodium":52,"portions":[{"unit":"bardak","amount":1,"grams":247}]},
  kefir: {"fdc":170904,"desc":"Kefir, lowfat, plain, LIFEWAY","source":"SR Legacy","fiber":0,"sugar":4.6,"sodium":40,"portions":[{"unit":"bardak","amount":1,"grams":243}]},
  mozzarella: {"fdc":170845,"desc":"Cheese, mozzarella, whole milk","source":"SR Legacy","fiber":0,"sugar":0,"sodium":486,"portions":[{"unit":"bardak","amount":1,"grams":112},{"unit":"dilim","amount":6,"grams":28}]},
  cheddar: {"fdc":328637,"desc":"Cheese, cheddar","source":"Foundation","fiber":null,"sugar":null,"sodium":654,"portions":[{"unit":"dilim","amount":1,"grams":17},{"unit":"bardak","amount":1,"grams":105}]},
  ricotta: {"fdc":323360,"desc":"Ricotta cheese, whole milk","source":"Foundation","fiber":null,"sugar":null,"sodium":null,"portions":[]},
  pirinc: {"fdc":168878,"desc":"Rice, white, long-grain, regular, enriched, cooked","source":"SR Legacy","fiber":0.4,"sugar":0.1,"sodium":1,"portions":[{"unit":"bardak","amount":1,"grams":158}]},
  esmerpirinc: {"fdc":169704,"desc":"Rice, brown, long-grain, cooked (Includes foods for USDA's Food Distribution Program)","source":"SR Legacy","fiber":1.6,"sugar":0.2,"sodium":4,"portions":[{"unit":"bardak","amount":1,"grams":202}]},
  bulgur: {"fdc":170287,"desc":"Bulgur, cooked","source":"SR Legacy","fiber":4.5,"sugar":0.1,"sodium":5,"portions":[{"unit":"bardak","amount":1,"grams":182},{"unit":"yemek kaşığı","amount":1,"grams":8}]},
  makarna: {"fdc":168916,"desc":"Pasta, whole grain, 51% whole wheat, remaining unenriched semolina, cooked","source":"SR Legacy","fiber":4.6,"sugar":0.9,"sodium":6,"portions":[{"unit":"bardak","amount":1,"grams":116}]},
  makarna_beyaz: {"fdc":169737,"desc":"Pasta, cooked, enriched, without added salt","source":"SR Legacy","fiber":1.8,"sugar":0.6,"sodium":1,"portions":[{"unit":"bardak","amount":1,"grams":124}]},
  patates: {"fdc":170438,"desc":"Potatoes, boiled, cooked in skin, flesh, without salt","source":"SR Legacy","fiber":1.8,"sugar":0.9,"sodium":4,"portions":[{"unit":"bardak","amount":0.5,"grams":156}]},
  tatlipatates: {"fdc":168483,"desc":"Sweet potato, cooked, baked in skin, flesh, without salt","source":"SR Legacy","fiber":3.3,"sugar":6.5,"sodium":36,"portions":[{"unit":"bardak","amount":1,"grams":200}]},
  yulaf: {"fdc":173904,"desc":"Cereals, oats, regular and quick, not fortified, dry","source":"SR Legacy","fiber":10.1,"sugar":1,"sodium":6,"portions":[{"unit":"bardak","amount":1,"grams":81}]},
  kinoa: {"fdc":168917,"desc":"Quinoa, cooked","source":"SR Legacy","fiber":2.8,"sugar":0.9,"sodium":7,"portions":[{"unit":"bardak","amount":1,"grams":185}]},
  kuskus: {"fdc":169700,"desc":"Couscous, cooked","source":"SR Legacy","fiber":1.4,"sugar":0.1,"sodium":5,"portions":[{"unit":"bardak","amount":1,"grams":157}]},
  misir: {"fdc":169999,"desc":"Corn, sweet, yellow, cooked, boiled, drained, without salt","source":"SR Legacy","fiber":2.4,"sugar":4.5,"sodium":1,"portions":[{"unit":"bardak","amount":1,"grams":149}]},
  zeytinyagi: {"fdc":171413,"desc":"Oil, olive, salad or cooking","source":"SR Legacy","fiber":0,"sugar":0,"sodium":2,"portions":[{"unit":"yemek kaşığı","amount":1,"grams":14},{"unit":"bardak","amount":1,"grams":216},{"unit":"çay kaşığı","amount":1,"grams":5}]},
  tereyagi: {"fdc":173410,"desc":"Butter, salted","source":"SR Legacy","fiber":0,"sugar":0.1,"sodium":643,"portions":[{"unit":"yemek kaşığı","amount":1,"grams":14},{"unit":"bardak","amount":1,"grams":227}]},
  ceviz: {"fdc":170187,"desc":"Nuts, walnuts, english","source":"SR Legacy","fiber":6.7,"sugar":2.6,"sodium":2,"portions":[{"unit":"bardak","amount":1,"grams":117}]},
  badem: {"fdc":170567,"desc":"Nuts, almonds","source":"SR Legacy","fiber":12.5,"sugar":4.4,"sodium":1,"portions":[{"unit":"bardak","amount":1,"grams":143}]},
  findik: {"fdc":170581,"desc":"Nuts, hazelnuts or filberts","source":"SR Legacy","fiber":9.7,"sugar":4.3,"sodium":0,"portions":[{"unit":"bardak","amount":1,"grams":115}]},
  antepfistigi: {"fdc":2515464,"desc":"pistachio nuts, raw","source":"Foundation","fiber":null,"sugar":null,"sodium":null,"portions":[]},
  kaju: {"fdc":2515374,"desc":"Nuts, cashew nuts, raw","source":"Foundation","fiber":4.1,"sugar":null,"sodium":4.8,"portions":[]},
  yerfistigi: {"fdc":172430,"desc":"Peanuts, all types, raw","source":"SR Legacy","fiber":8.5,"sugar":4.7,"sodium":18,"portions":[{"unit":"bardak","amount":1,"grams":146}]},
  avokado: {"fdc":171705,"desc":"Avocados, raw, all commercial varieties","source":"SR Legacy","fiber":6.7,"sugar":0.7,"sodium":7,"portions":[{"unit":"bardak","amount":1,"grams":150}]},
  tahin: {"fdc":168604,"desc":"Seeds, sesame butter, tahini, type of kernels unspecified","source":"SR Legacy","fiber":4.7,"sugar":null,"sodium":35,"portions":[{"unit":"yemek kaşığı","amount":1,"grams":15}]},
  chia: {"fdc":170554,"desc":"Seeds, chia seeds, dried","source":"SR Legacy","fiber":34.4,"sugar":null,"sodium":16,"portions":[]},
  brokoli: {"fdc":169967,"desc":"Broccoli, cooked, boiled, drained, without salt","source":"SR Legacy","fiber":3.3,"sugar":1.4,"sodium":41,"portions":[{"unit":"bardak","amount":0.5,"grams":156}]},
  ispanak: {"fdc":168463,"desc":"Spinach, cooked, boiled, drained, without salt","source":"SR Legacy","fiber":2.4,"sugar":0.4,"sodium":70,"portions":[{"unit":"bardak","amount":1,"grams":180}]},
  karnabahar: {"fdc":2685573,"desc":"Cauliflower, raw","source":"Foundation","fiber":1.9,"sugar":null,"sodium":20,"portions":[]},
  domates: {"fdc":170457,"desc":"Tomatoes, red, ripe, raw, year round average","source":"SR Legacy","fiber":1.2,"sugar":2.6,"sodium":5,"portions":[{"unit":"bardak","amount":1,"grams":149},{"unit":"dilim","amount":1,"grams":20}]},
  salatalik: {"fdc":2346406,"desc":"Cucumber, with peel, raw","source":"Foundation","fiber":null,"sugar":null,"sodium":1.5,"portions":[]},
  havuc: {"fdc":170393,"desc":"Carrots, raw","source":"SR Legacy","fiber":2.8,"sugar":4.7,"sodium":69,"portions":[{"unit":"bardak","amount":1,"grams":128},{"unit":"dilim","amount":1,"grams":3}]},
  marul: {"fdc":327923,"desc":"Lettuce, cos or romaine, raw","source":"Foundation","fiber":1.8,"sugar":null,"sodium":null,"portions":[]},
  mantar: {"fdc":169251,"desc":"Mushrooms, white, raw","source":"SR Legacy","fiber":1,"sugar":2,"sodium":5,"portions":[{"unit":"bardak","amount":1,"grams":70},{"unit":"dilim","amount":1,"grams":6}]},
  elma: {"fdc":1105781,"desc":"Apples, gala, with skin, raw","source":"Foundation","fiber":2.1,"sugar":null,"sodium":0,"portions":[]},
  muz: {"fdc":173944,"desc":"Bananas, raw","source":"SR Legacy","fiber":2.6,"sugar":12.2,"sodium":1,"portions":[{"unit":"bardak","amount":1,"grams":225}]},
  portakal: {"fdc":169097,"desc":"Oranges, raw, all commercial varieties","source":"SR Legacy","fiber":2.4,"sugar":9.4,"sodium":0,"portions":[{"unit":"bardak","amount":1,"grams":180}]},
  armut: {"fdc":169118,"desc":"Pears, raw","source":"SR Legacy","fiber":3.1,"sugar":9.8,"sodium":1,"portions":[{"unit":"bardak","amount":1,"grams":140}]},
  cilek: {"fdc":327699,"desc":"Strawberries, raw","source":"Foundation","fiber":1.8,"sugar":null,"sodium":10,"portions":[]},
  yabanmersini: {"fdc":2263889,"desc":"Blueberries, raw","source":"Foundation","fiber":null,"sugar":null,"sodium":0,"portions":[]},
  karpuz: {"fdc":167765,"desc":"Watermelon, raw","source":"SR Legacy","fiber":0.4,"sugar":6.2,"sodium":1,"portions":[{"unit":"bardak","amount":1,"grams":154}]},
  uzum: {"fdc":174683,"desc":"Grapes, red or green (European type, such as Thompson seedless), raw","source":"SR Legacy","fiber":0.9,"sugar":15.5,"sodium":2,"portions":[{"unit":"bardak","amount":1,"grams":151}]},
  kivi: {"fdc":327046,"desc":"Kiwifruit, green, raw","source":"Foundation","fiber":3,"sugar":null,"sodium":5,"portions":[]},
  kurualma: {"fdc":173941,"desc":"Apricots, dried, sulfured, uncooked","source":"SR Legacy","fiber":7.3,"sugar":53.4,"sodium":10,"portions":[{"unit":"bardak","amount":1,"grams":130}]},
  bal: {"fdc":169640,"desc":"Honey","source":"SR Legacy","fiber":0.2,"sugar":82.1,"sodium":4,"portions":[{"unit":"bardak","amount":1,"grams":339},{"unit":"yemek kaşığı","amount":1,"grams":21}]},
};

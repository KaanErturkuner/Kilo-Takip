import type { Bundle } from '..';

/**
 * Hazır tariflerin (src/recipes.ts) gösterim metinleri.
 *   `dietData.recipe.<id>.name`   — tarif adı
 *   `dietData.recipe.<id>.s<n>`   — n. adım (0'dan)
 *   `dietData.extra.<türkçe>`     — kaloriye katılmayan eser malzeme
 * Türkçe metin tarifin kendisinde durur; `tr` boş bırakıldı, gösterim
 * fonksiyonları Türkçede doğrudan veriyi döndürür.
 */
type L6 = [string, string, string, string, string, string];

const LANG_COLS = ['en', 'de', 'es', 'ar', 'zh', 'ja'] as const;

const NAMES: Record<string, L6> = {
  'protein-pankek': ['Protein pancakes', 'Protein-Pancakes', 'Tortitas de proteínas', 'بان كيك البروتين', '蛋白松饼', 'プロテインパンケーキ'],
  'yulafli-omlet': ['Oat omelette', 'Haferflocken-Omelett', 'Tortilla de avena', 'أومليت بالشوفان', '燕麦煎蛋卷', 'オートミールオムレツ'],
  'fit-menemen': ['Light menemen (Turkish scrambled eggs)', 'Leichtes Menemen (türkisches Rührei)', 'Menemen ligero (huevos revueltos turcos)', 'منمن صحي', '轻食土耳其番茄炒蛋', 'ヘルシーメネメン'],
  'lorlu-kase': ['Lor & blueberry bowl', 'Lor-Heidelbeer-Bowl', 'Bol de requesón y arándanos', 'وعاء الجبن القريش والتوت الأزرق', '乳清奶酪蓝莓碗', 'ロルチーズとブルーベリーのボウル'],
  'granola-kase': ['Yogurt granola bowl', 'Joghurt-Granola-Bowl', 'Bol de yogur con granola', 'وعاء زبادي بالجرانولا', '酸奶格兰诺拉碗', 'ヨーグルトグラノーラボウル'],
  'fistik-ezmeli-tost': ['Peanut butter & banana toast', 'Erdnussbutter-Bananen-Toast', 'Tostada de crema de cacahuete y plátano', 'توست بزبدة الفول السوداني والموز', '花生酱香蕉吐司', 'ピーナッツバターとバナナのトースト'],
  'avokadolu-tost': ['Avocado & egg toast', 'Avocado-Ei-Toast', 'Tostada de aguacate y huevo', 'توست بالأفوكادو والبيض', '牛油果鸡蛋吐司', 'アボカドと卵のトースト'],
  'klasik-kahvalti-tabagi': ['Egg & cheese plate', 'Ei-Käse-Teller', 'Plato de huevos y queso', 'طبق البيض والجبن', '鸡蛋奶酪拼盘', '卵とチーズのプレート'],
  'yulaf-lapasi': ['Oatmeal with milk', 'Haferbrei mit Milch', 'Gachas de avena con leche', 'عصيدة الشوفان بالحليب', '牛奶燕麦粥', 'ミルクオートミール'],
  'protein-smoothie': ['Protein smoothie', 'Protein-Smoothie', 'Batido de proteínas', 'سموذي البروتين', '蛋白奶昔', 'プロテインスムージー'],
  'chia-puding': ['Chia pudding', 'Chia-Pudding', 'Pudin de chía', 'بودينغ الشيا', '奇亚籽布丁', 'チアプディング'],
  'hindili-durum': ['Smoked turkey wrap', 'Wrap mit Räucherpute', 'Wrap de pavo ahumado', 'لفافة الديك الرومي المدخن', '烟熏火鸡卷', 'スモークターキーラップ'],
  'cilekli-protein-yogurt': ['Strawberry protein yogurt', 'Proteinjoghurt mit Erdbeeren', 'Yogur proteico con fresas', 'زبادي البروتين بالفراولة', '草莓高蛋白酸奶', 'いちごのプロテインヨーグルト'],
  'izgara-tavuk-bulgur': ['Grilled chicken + bulgur pilaf', 'Gegrilltes Hähnchen + Bulgur-Pilaw', 'Pollo a la parrilla + pilaf de bulgur', 'دجاج مشوي + برغل', '烤鸡 + 布格麦饭', 'グリルチキン＋ブルグルピラフ'],
  'sebzeli-tavuk-sis': ['Pan-cooked chicken & vegetable skewers', 'Hähnchen-Gemüse-Spieße aus der Pfanne', 'Brochetas de pollo y verduras a la sartén', 'أسياخ الدجاج بالخضار في المقلاة', '平底锅蔬菜鸡肉串', 'フライパンで焼くチキンと野菜の串'],
  'firinda-somon-kinoa': ['Baked salmon + quinoa', 'Ofenlachs + Quinoa', 'Salmón al horno + quinoa', 'سلمون بالفرن + كينوا', '烤三文鱼 + 藜麦', 'サーモンのオーブン焼き＋キヌア'],
  'tavuklu-makarna': ['Chicken & vegetable pasta', 'Nudeln mit Hähnchen und Gemüse', 'Pasta con pollo y verduras', 'معكرونة بالدجاج والخضار', '鸡肉蔬菜意面', 'チキンと野菜のパスタ'],
  'mercimek-corbasi-ogun': ['Lentil soup + rye bread', 'Linsensuppe + Roggenbrot', 'Sopa de lentejas + pan de centeno', 'شوربة العدس + خبز الجاودار', '扁豆汤 + 黑麦面包', 'レンズ豆のスープ＋ライ麦パン'],
  'nohutlu-kinoa-salata': ['Chickpea quinoa salad', 'Quinoasalat mit Kichererbsen', 'Ensalada de quinoa con garbanzos', 'سلطة الكينوا بالحمص', '鹰嘴豆藜麦沙拉', 'ひよこ豆とキヌアのサラダ'],
  'firin-kofte-patates': ['Baked meatballs + potatoes', 'Köfte aus dem Ofen + Kartoffeln', 'Albóndigas al horno + patatas', 'كفتة بالفرن + بطاطس', '烤肉丸 + 土豆', 'キョフテのオーブン焼き＋じゃがいも'],
  'ton-balikli-salata': ['Tuna salad', 'Thunfischsalat', 'Ensalada de atún', 'سلطة التونة', '金枪鱼沙拉', 'ツナサラダ'],
  'karidesli-esmer-pirinc': ['Shrimp with brown rice', 'Garnelen mit Naturreis', 'Gambas con arroz integral', 'روبيان مع أرز بني', '虾仁糙米饭', 'エビと玄米'],
  'firinda-levrek': ['Baked sea bass + vegetables', 'Wolfsbarsch aus dem Ofen + Gemüse', 'Lubina al horno + verduras', 'قاروص بالفرن + خضار', '烤鲈鱼 + 蔬菜', 'スズキのオーブン焼き＋野菜'],
  'tavuklu-patlicanli-bulgur': ['Bulgur with chicken & eggplant', 'Bulgur mit Hähnchen und Aubergine', 'Bulgur con pollo y berenjena', 'برغل بالدجاج والباذنجان', '鸡肉茄子布格麦', '鶏肉となすのブルグル'],
  'fit-nugget': ['Baked chicken nuggets', 'Chicken Nuggets aus dem Ofen', 'Nuggets de pollo al horno', 'ناغتس دجاج بالفرن', '烤箱鸡块', 'オーブンで焼くヘルシーナゲット'],
  'kuru-fasulye-pilav': ['White bean stew + rice', 'Weiße-Bohnen-Eintopf + Reis', 'Alubias guisadas + arroz', 'فاصوليا بيضاء + أرز', '炖白芸豆 + 米饭', '白いんげん豆の煮込み＋ピラフ'],
  'hindi-tatli-patates': ['Grilled turkey + sweet potato', 'Gegrillte Pute + Süßkartoffel', 'Pavo a la parrilla + boniato', 'ديك رومي مشوي + بطاطا حلوة', '烤火鸡 + 红薯', 'グリルターキー＋さつまいも'],
  'tofu-sote': ['Tofu & vegetable stir-fry', 'Tofu-Gemüse-Pfanne', 'Salteado de tofu y verduras', 'سوتيه التوفو بالخضار', '豆腐炒蔬菜', '豆腐と野菜の炒め物'],
  'etli-sebze-guvec': ['Beef & vegetable casserole (güveç)', 'Rindfleisch-Gemüse-Schmortopf', 'Cazuela de ternera y verduras', 'طاجن اللحم بالخضار', '牛肉蔬菜砂锅', '牛肉と野菜の土鍋煮（ギュヴェチ）'],
  'tavuklu-yogurtlu-salata': ['Chicken salad with yogurt dressing', 'Hähnchensalat mit Joghurtdressing', 'Ensalada de pollo con salsa de yogur', 'سلطة الدجاج بصلصة الزبادي', '鸡肉沙拉配酸奶酱', 'チキンサラダ ヨーグルトソース'],
  'karnabahar-tavuk-firin': ['Baked chicken with cauliflower', 'Hähnchen mit Blumenkohl aus dem Ofen', 'Pollo al horno con coliflor', 'دجاج بالقرنبيط في الفرن', '烤鸡肉花椰菜', '鶏肉とカリフラワーのオーブン焼き'],
  'barbunya-pilaki': ['Borlotti beans in olive oil (pilaki)', 'Borlotti-Bohnen in Olivenöl (Pilaki)', 'Judías borlotti en aceite de oliva (pilaki)', 'فاصوليا بورلوتي بزيت الزيتون', '橄榄油炖花豆', 'ボルロッティ豆のオリーブオイル煮（ピラキ）'],
  'somonlu-avokado-salata': ['Salmon avocado salad', 'Lachs-Avocado-Salat', 'Ensalada de salmón y aguacate', 'سلطة السلمون والأفوكادو', '三文鱼牛油果沙拉', 'サーモンとアボカドのサラダ'],
  'ev-tavuk-durum': ['Homemade chicken wrap', 'Hausgemachter Hähnchen-Wrap', 'Wrap de pollo casero', 'لفافة دجاج منزلية', '自制鸡肉卷', '手作りチキンラップ'],
  'ev-protein-bar': ['Homemade protein bars', 'Selbst gemachte Proteinriegel', 'Barritas de proteínas caseras', 'ألواح بروتين منزلية', '自制蛋白棒', '手作りプロテインバー'],
  'muzlu-yogurt-tatlisi': ['Banana yogurt dessert', 'Bananen-Joghurt-Dessert', 'Postre de yogur y plátano', 'حلى الزبادي بالموز', '香蕉酸奶甜品', 'バナナヨーグルトのデザート'],
  'elma-fistik-ezmesi': ['Apple + peanut butter', 'Apfel + Erdnussbutter', 'Manzana + crema de cacahuete', 'تفاح + زبدة الفول السوداني', '苹果 + 花生酱', 'りんご＋ピーナッツバター'],
  'yogurtlu-meyve-kase': ['Yogurt fruit bowl', 'Joghurt-Obst-Bowl', 'Bol de yogur con fruta', 'وعاء الزبادي بالفواكه', '酸奶水果碗', 'ヨーグルトフルーツボウル'],
  'humuslu-havuc': ['Carrot sticks with hummus', 'Karottensticks mit Hummus', 'Palitos de zanahoria con hummus', 'أصابع الجزر مع الحمص', '胡萝卜条配鹰嘴豆泥', 'にんじんスティックとフムス'],
  'lor-toplari': ['Lor cheese balls', 'Lor-Bällchen', 'Bolitas de requesón', 'كرات الجبن القريش', '乳清奶酪球', 'ロルチーズボール'],
  'kefirli-smoothie': ['Kefir banana smoothie', 'Kefir-Bananen-Smoothie', 'Batido de kéfir y plátano', 'سموذي الكفير والموز', '开菲尔香蕉奶昔', 'ケフィアのバナナスムージー'],
  'yulafli-havuclu-tatli': ['Oat & carrot energy bites', 'Hafer-Karotten-Bällchen', 'Bocaditos de avena y zanahoria', 'حلى الشوفان والجزر الصحي', '燕麦胡萝卜健康甜点', 'オートミールとにんじんのヘルシースイーツ'],
  'peynirli-gevrek': ['Crispbread with lor cheese', 'Knäckebrot mit Lor', 'Pan crujiente con requesón', 'خبز مقرمش بالجبن القريش', '乳清奶酪脆饼', 'ロルチーズのクリスプブレッド'],
  'fit-muffin': ['Healthy chocolate muffins', 'Leichte Schoko-Muffins', 'Muffins de chocolate ligeros', 'مافن الشوكولاتة الصحي', '健康巧克力玛芬', 'ヘルシーチョコマフィン'],
};

// Tekrar eden adımlar
const BOWL_YOGURT: L6 = ['Put the yogurt in a bowl.', 'Joghurt in eine Schüssel geben.', 'Pon el yogur en un bol.', 'ضع الزبادي في وعاء.', '把酸奶倒入碗中。', 'ヨーグルトをボウルに入れます。'];
const LEMON_OIL: L6 = ['Dress with lemon and oil.', 'Mit Zitrone und Öl anmachen.', 'Aliña con limón y aceite.', 'أضف الليمون والزيت.', '淋上柠檬汁和油。', 'レモンとオイルで和えます。'];
const BAKE_200_25: L6 = ['Bake at 200 °C for 25 minutes.', 'Bei 200 °C 25 Minuten backen.', 'Hornea a 200 °C durante 25 minutos.', 'اخبزه على 200 درجة لمدة 25 دقيقة.', '200°C烤25分钟。', '200℃で25分焼きます。'];
const SERVE_BULGUR: L6 = ['Serve with bulgur pilaf.', 'Mit Bulgur-Pilaw servieren.', 'Sirve con pilaf de bulgur.', 'قدّمه مع البرغل.', '配布格麦饭。', 'ブルグルピラフを添えます。'];

/** Adımlar satır satır yazılır: her satır bir adımın altı dildeki karşılığı. */
const STEP_ROWS: Record<string, L6[]> = {
  'protein-pankek': [
    ['Blitz the oats into flour in a food processor.', 'Die Haferflocken im Mixer zu Mehl mahlen.', 'Tritura la avena hasta obtener harina.', 'اطحن الشوفان في محضّرة الطعام حتى يصبح دقيقًا.', '用料理机把燕麦打成粉。', 'オートミールをフードプロセッサーで粉にします。'],
    ['Mash the banana and whisk it with the egg, egg whites and lor cheese.', 'Banane zerdrücken und mit Ei, Eiklar und Lor verquirlen.', 'Machaca el plátano y bátelo con el huevo, las claras y el requesón.', 'اهرس الموز واخفقه مع البيضة وبياض البيض والجبن القريش.', '香蕉压成泥，与鸡蛋、蛋白和乳清奶酪一起搅匀。', 'バナナをつぶし、卵・卵白・ロルチーズと混ぜ合わせます。'],
    ['Add the oat flour to make a pourable batter.', 'Hafermehl unterrühren, bis ein flüssiger Teig entsteht.', 'Añade la harina de avena hasta lograr una masa fluida.', 'أضف دقيق الشوفان حتى تحصل على خليط سائل.', '加入燕麦粉，调成可流动的面糊。', 'オート粉を加え、とろりとした生地にします。'],
    ['Cook each side for 2–3 minutes in a non-stick pan.', 'In einer beschichteten Pfanne jede Seite 2–3 Minuten backen.', 'Cocina cada lado 2–3 minutos en una sartén antiadherente.', 'اطهُ كل جانب 2–3 دقائق في مقلاة غير لاصقة.', '用不粘锅每面煎2–3分钟。', 'フッ素加工のフライパンで両面を2〜3分ずつ焼きます。'],
  ],
  'yulafli-omlet': [
    ['Soak the oats in 2 tablespoons of water for 2 minutes.', 'Haferflocken mit 2 EL Wasser 2 Minuten quellen lassen.', 'Remoja la avena con 2 cucharadas de agua durante 2 minutos.', 'انقع الشوفان في ملعقتين من الماء لمدة دقيقتين.', '燕麦加2勺水浸泡2分钟。', 'オートミールを大さじ2の水に2分浸します。'],
    ['Whisk the eggs and add the oats, chopped peppers and cheese.', 'Eier verquirlen, Haferflocken, gehackte Paprika und Käse dazugeben.', 'Bate los huevos y añade la avena, el pimiento picado y el queso.', 'اخفق البيض وأضف الشوفان والفلفل المقطع والجبن.', '打散鸡蛋，加入燕麦、切碎的甜椒和奶酪。', '卵を溶き、オートミール・刻んだパプリカ・チーズを加えます。'],
    ['Cook covered over low heat for 5–6 minutes.', 'Zugedeckt bei schwacher Hitze 5–6 Minuten garen.', 'Cocina tapado a fuego lento 5–6 minutos.', 'اطهُ على نار هادئة مع الغطاء 5–6 دقائق.', '盖上锅盖小火煎5–6分钟。', 'ふたをして弱火で5〜6分焼きます。'],
  ],
  'fit-menemen': [
    ['Sauté the peppers in olive oil for 3 minutes.', 'Paprika in Olivenöl 3 Minuten anbraten.', 'Sofríe los pimientos en aceite de oliva 3 minutos.', 'قلّب الفلفل في زيت الزيتون 3 دقائق.', '用橄榄油将甜椒翻炒3分钟。', 'オリーブオイルでパプリカを3分炒めます。'],
    ['Add grated tomato and cook until the liquid reduces.', 'Geriebene Tomate dazugeben und einkochen lassen.', 'Añade el tomate rallado y cocina hasta que se evapore el líquido.', 'أضف الطماطم المبشورة واطهها حتى يتبخر سائلها.', '加入擦碎的番茄，煮至汤汁收干。', 'すりおろしたトマトを加え、水分がなくなるまで煮ます。'],
    ['Crack in the eggs and cook, stirring gently.', 'Eier hineinschlagen und unter leichtem Rühren stocken lassen.', 'Casca los huevos y cocina removiendo suavemente.', 'اكسر البيض واطهه مع التقليب برفق.', '打入鸡蛋，轻轻翻炒至熟。', '卵を割り入れ、軽く混ぜながら火を通します。'],
  ],
  'lorlu-kase': [
    ['Put the lor cheese in a bowl.', 'Lor in eine Schüssel geben.', 'Pon el requesón en un bol.', 'ضع الجبن القريش في وعاء.', '把乳清奶酪放入碗中。', 'ロルチーズをボウルに入れます。'],
    ['Top with the berries, almonds and chia.', 'Beeren, Mandeln und Chia darüberstreuen.', 'Añade por encima la fruta, las almendras y la chía.', 'رُشّ فوقه التوت واللوز والشيا.', '撒上蓝莓、杏仁和奇亚籽。', 'ブルーベリー・アーモンド・チアシードをのせます。'],
    ['Sprinkle with cinnamon.', 'Mit Zimt bestreuen.', 'Espolvorea canela.', 'أضف القرفة.', '撒上肉桂粉。', 'シナモンをふります。'],
  ],
  'granola-kase': [
    BOWL_YOGURT,
    ['Add the granola and strawberries.', 'Granola und Erdbeeren dazugeben.', 'Añade la granola y las fresas.', 'أضف الجرانولا والفراولة.', '加入格兰诺拉和草莓。', 'グラノーラといちごを加えます。'],
    ['Drizzle with honey.', 'Mit Honig beträufeln.', 'Riega con miel.', 'زيّنه برذاذ من العسل.', '淋上蜂蜜。', 'はちみつをかけます。'],
  ],
  'fistik-ezmeli-tost': [
    ['Toast the bread.', 'Brot toasten.', 'Tuesta el pan.', 'حمّص الخبز.', '烤面包片。', 'パンをトーストします。'],
    ['Spread the peanut butter.', 'Erdnussbutter aufstreichen.', 'Unta la crema de cacahuete.', 'ادهن زبدة الفول السوداني.', '抹上花生酱。', 'ピーナッツバターを塗ります。'],
    ['Top with banana slices.', 'Bananenscheiben darauflegen.', 'Coloca las rodajas de plátano.', 'رتّب شرائح الموز فوقه.', '铺上香蕉片。', 'バナナの輪切りを並べます。'],
  ],
  'avokadolu-tost': [
    ['Boil or pan-fry the eggs.', 'Eier kochen oder in der Pfanne braten.', 'Cuece los huevos o hazlos a la plancha.', 'اسلق البيض أو اطهه في المقلاة.', '鸡蛋煮熟或用平底锅煎熟。', '卵をゆでるか、フライパンで焼きます。'],
    ['Mash the avocado with lemon and chili flakes.', 'Avocado zerdrücken und mit Zitrone und Chiliflocken mischen.', 'Machaca el aguacate con limón y guindilla en copos.', 'اهرس الأفوكادو واخلطه بالليمون ورقائق الفلفل الحار.', '牛油果压成泥，拌入柠檬汁和辣椒碎。', 'アボカドをつぶし、レモンと粗挽き唐辛子を混ぜます。'],
    ['Spread on the bread and top with the egg.', 'Aufs Brot streichen und das Ei darauflegen.', 'Úntalo en el pan y pon el huevo encima.', 'ادهنه على الخبز وضع البيض فوقه.', '抹在面包上，再放上鸡蛋。', 'パンに塗り、卵をのせます。'],
  ],
  'klasik-kahvalti-tabagi': [
    ['Boil the eggs.', 'Eier kochen.', 'Cuece los huevos.', 'اسلق البيض.', '把鸡蛋煮熟。', '卵をゆでます。'],
    ['Chop the vegetables.', 'Gemüse schneiden.', 'Corta las verduras.', 'قطّع الخضار.', '把蔬菜切好。', '野菜を切ります。'],
    ['Arrange on a plate and serve with bread.', 'Auf einem Teller anrichten und mit Brot servieren.', 'Emplata y sirve con pan.', 'رتّبها في طبق وقدّمها مع الخبز.', '装盘，配面包食用。', 'お皿に盛り、パンを添えます。'],
  ],
  'yulaf-lapasi': [
    ['Simmer the oats in the milk over low heat for 5 minutes.', 'Haferflocken in der Milch bei schwacher Hitze 5 Minuten köcheln lassen.', 'Cuece la avena en la leche a fuego lento 5 minutos.', 'اطهُ الشوفان في الحليب على نار هادئة 5 دقائق.', '燕麦加牛奶小火煮5分钟。', 'オートミールを牛乳で弱火5分煮ます。'],
    ['Take off the heat and add the banana and walnuts.', 'Vom Herd nehmen, Banane und Walnüsse dazugeben.', 'Retira del fuego y añade el plátano y las nueces.', 'ارفعه عن النار وأضف الموز والجوز.', '离火，加入香蕉和核桃。', '火を止め、バナナとくるみを加えます。'],
  ],
  'protein-smoothie': [
    ['Blend everything together.', 'Alles im Mixer pürieren.', 'Tritura todo en la batidora.', 'اخلط جميع المكونات في الخلاط.', '全部放入搅拌机打匀。', 'すべてをミキサーにかけます。'],
    ['Serve with ice.', 'Mit Eis servieren.', 'Sirve con hielo.', 'قدّمه مع الثلج.', '加冰饮用。', '氷を入れて仕上げます。'],
  ],
  'chia-puding': [
    ['Mix the chia with the milk and chill for at least 2 hours.', 'Chia mit der Milch verrühren und mindestens 2 Stunden kühl stellen.', 'Mezcla la chía con la leche y refrigera al menos 2 horas.', 'اخلط الشيا مع الحليب واتركه في الثلاجة ساعتين على الأقل.', '奇亚籽与牛奶混合，冷藏至少2小时。', 'チアシードと牛乳を混ぜ、冷蔵庫で2時間以上置きます。'],
    ['Top with the berries and honey.', 'Mit Beeren und Honig toppen.', 'Añade la fruta y la miel por encima.', 'أضف التوت والعسل فوقه.', '铺上水果，淋上蜂蜜。', 'フルーツとはちみつをのせます。'],
  ],
  'hindili-durum': [
    ['Spread the cream cheese on the lavash.', 'Frischkäse auf das Lavash streichen.', 'Unta el queso crema en el lavash.', 'ادهن الجبن الكريمي على خبز اللافاش.', '在薄饼上抹奶油奶酪。', 'ラバシュにクリームチーズを塗ります。'],
    ['Layer the turkey and lettuce.', 'Pute und Salat darauflegen.', 'Coloca el pavo y la lechuga.', 'رتّب الديك الرومي والخس.', '铺上火鸡肉和生菜。', 'ターキーとレタスを並べます。'],
    ['Roll up tightly and cut in half.', 'Fest aufrollen und halbieren.', 'Enrolla bien y corta por la mitad.', 'لفّها بإحكام واقطعها نصفين.', '卷紧后切成两半。', 'きつく巻いて半分に切ります。'],
  ],
  'cilekli-protein-yogurt': [
    ['Mix and enjoy.', 'Verrühren und genießen.', 'Mezcla y a disfrutar.', 'اخلط وتناول.', '拌匀即可食用。', '混ぜていただきます。'],
  ],
  'izgara-tavuk-bulgur': [
    ['Marinate the chicken with thyme, lemon and garlic for 15 minutes.', 'Hähnchen 15 Minuten mit Thymian, Zitrone und Knoblauch marinieren.', 'Marina el pollo con tomillo, limón y ajo durante 15 minutos.', 'تبّل الدجاج بالزعتر والليمون والثوم لمدة 15 دقيقة.', '鸡肉用百里香、柠檬和大蒜腌15分钟。', '鶏肉をタイム・レモン・にんにくで15分マリネします。'],
    ['Grill each side for 5–6 minutes.', 'Jede Seite 5–6 Minuten grillen.', 'Asa cada lado 5–6 minutos.', 'اشوِ كل جانب 5–6 دقائق.', '每面烤5–6分钟。', 'グリルで両面を5〜6分ずつ焼きます。'],
    ['Serve with bulgur pilaf and salad.', 'Mit Bulgur-Pilaw und Salat servieren.', 'Sirve con pilaf de bulgur y ensalada.', 'قدّمه مع البرغل والسلطة.', '配布格麦饭和沙拉。', 'ブルグルピラフとサラダを添えます。'],
  ],
  'sebzeli-tavuk-sis': [
    ['Cube the chicken and marinate it with the spices.', 'Hähnchen würfeln und mit den Gewürzen marinieren.', 'Corta el pollo en dados y marínalo con las especias.', 'قطّع الدجاج مكعبات وتبّله بالبهارات.', '鸡肉切丁，用香料腌制。', '鶏肉を角切りにし、スパイスでマリネします。'],
    ['Thread onto skewers with the vegetables.', 'Zusammen mit dem Gemüse auf Spieße stecken.', 'Ensártalo en brochetas con las verduras.', 'اشبكه في الأسياخ مع الخضار.', '与蔬菜一起串在签子上。', '野菜と一緒に串に刺します。'],
    ['Cook in a hot pan for 12–15 minutes, turning often.', 'In einer heißen Pfanne unter Wenden 12–15 Minuten braten.', 'Cocina en una sartén caliente 12–15 minutos, dándoles la vuelta.', 'اطهها في مقلاة ساخنة 12–15 دقيقة مع التقليب.', '在热锅中翻面煎12–15分钟。', '熱したフライパンで転がしながら12〜15分焼きます。'],
    SERVE_BULGUR,
  ],
  'firinda-somon-kinoa': [
    ['Rub the salmon with lemon and spices.', 'Lachs mit Zitrone und Gewürzen einreiben.', 'Frota el salmón con limón y especias.', 'افرك السلمون بالليمون والبهارات.', '用柠檬和香料抹匀三文鱼。', 'サーモンにレモンとスパイスをすり込みます。'],
    ['Bake at 200 °C for 15–18 minutes.', 'Bei 200 °C 15–18 Minuten backen.', 'Hornea a 200 °C durante 15–18 minutos.', 'اخبزه في فرن 200 درجة لمدة 15–18 دقيقة.', '200°C烤15–18分钟。', '200℃のオーブンで15〜18分焼きます。'],
    ['Plate with steamed broccoli and quinoa.', 'Mit gedämpftem Brokkoli und Quinoa anrichten.', 'Emplata con brócoli al vapor y quinoa.', 'قدّمه مع البروكلي على البخار والكينوا.', '搭配清蒸西兰花和藜麦装盘。', '蒸しブロッコリーとキヌアと一緒に盛り付けます。'],
  ],
  'tavuklu-makarna': [
    ['Boil the pasta.', 'Nudeln kochen.', 'Cuece la pasta.', 'اسلق المعكرونة.', '把意面煮熟。', 'パスタをゆでます。'],
    ['Sauté the chicken and mushrooms in olive oil.', 'Hähnchen und Pilze in Olivenöl anbraten.', 'Saltea el pollo y los champiñones en aceite de oliva.', 'قلّب الدجاج والفطر في زيت الزيتون.', '用橄榄油炒鸡肉和蘑菇。', '鶏肉ときのこをオリーブオイルで炒めます。'],
    ['Add the tomato paste, cook for 2 minutes and toss with the pasta.', 'Tomatenmark dazugeben, 2 Minuten mitbraten und mit den Nudeln mischen.', 'Añade el concentrado de tomate, sofríe 2 minutos y mezcla con la pasta.', 'أضف معجون الطماطم وقلّب دقيقتين ثم اخلطه مع المعكرونة.', '加入番茄膏炒2分钟，再与意面拌匀。', 'トマトペーストを加えて2分炒め、パスタと和えます。'],
  ],
  'mercimek-corbasi-ogun': [
    ['Heat the soup.', 'Suppe erwärmen.', 'Calienta la sopa.', 'سخّن الشوربة.', '把汤加热。', 'スープを温めます。'],
    ['Squeeze in some lemon and enjoy with bread.', 'Mit etwas Zitrone beträufeln und mit Brot genießen.', 'Exprime un poco de limón y acompáñala con pan.', 'اعصر عليها الليمون وتناولها مع الخبز.', '挤入柠檬汁，配面包食用。', 'レモンを搾り、パンと一緒にいただきます。'],
  ],
  'nohutlu-kinoa-salata': [
    ['Cook the quinoa and let it cool.', 'Quinoa kochen und abkühlen lassen.', 'Cuece la quinoa y déjala enfriar.', 'اسلق الكينوا واتركها تبرد.', '藜麦煮熟后放凉。', 'キヌアをゆでて冷まします。'],
    ['Mix with the chickpeas and vegetables.', 'Mit Kichererbsen und Gemüse mischen.', 'Mézclala con los garbanzos y las verduras.', 'اخلطها مع الحمص والخضار.', '与鹰嘴豆和蔬菜拌匀。', 'ひよこ豆と野菜を混ぜます。'],
    LEMON_OIL,
  ],
  'firin-kofte-patates': [
    ['Shape the meatballs and place them on a tray.', 'Köfte formen und aufs Blech legen.', 'Forma las albóndigas y colócalas en una bandeja.', 'شكّل الكفتة ورتّبها في صينية.', '把肉丸搓圆，摆在烤盘上。', 'キョフテを丸めて天板に並べます。'],
    ['Slice the potatoes and arrange them alongside.', 'Kartoffeln in Scheiben schneiden und danebenlegen.', 'Corta las patatas en rodajas y colócalas al lado.', 'قطّع البطاطس شرائح وضعها بجانبها.', '土豆切片，摆在旁边。', 'じゃがいもを薄切りにして横に並べます。'],
    ['Bake at 200 °C for 25–30 minutes.', 'Bei 200 °C 25–30 Minuten backen.', 'Hornea a 200 °C durante 25–30 minutos.', 'اخبزها على 200 درجة لمدة 25–30 دقيقة.', '200°C烤25–30分钟。', '200℃で25〜30分焼きます。'],
  ],
  'ton-balikli-salata': [
    ['Drain the tuna.', 'Thunfisch abtropfen lassen.', 'Escurre el atún.', 'صفِّ التونة من الماء.', '沥干金枪鱼。', 'ツナの水気を切ります。'],
    ['Mix with the vegetables.', 'Mit dem Gemüse mischen.', 'Mézclalo con las verduras.', 'اخلطها مع الخضار.', '与蔬菜拌匀。', '野菜と混ぜます。'],
    LEMON_OIL,
  ],
  'karidesli-esmer-pirinc': [
    ['Sauté the shrimp with garlic for 3–4 minutes.', 'Garnelen mit Knoblauch 3–4 Minuten anbraten.', 'Saltea las gambas con ajo 3–4 minutos.', 'قلّب الروبيان مع الثوم 3–4 دقائق.', '虾仁加大蒜炒3–4分钟。', 'エビをにんにくと3〜4分炒めます。'],
    ['Steam the broccoli.', 'Brokkoli dämpfen.', 'Cuece el brócoli al vapor.', 'اطهُ البروكلي على البخار.', '西兰花蒸熟。', 'ブロッコリーを蒸します。'],
    ['Plate with the brown rice.', 'Mit dem Naturreis anrichten.', 'Emplata con el arroz integral.', 'قدّمه مع الأرز البني.', '配糙米饭装盘。', '玄米と一緒に盛り付けます。'],
  ],
  'firinda-levrek': [
    ['Chop the vegetables and spread them on a tray.', 'Gemüse schneiden und auf dem Blech verteilen.', 'Corta las verduras y repártelas en una bandeja.', 'قطّع الخضار وافردها في صينية.', '蔬菜切好，铺在烤盘上。', '野菜を切って天板に広げます。'],
    ['Lay the fish on top and drizzle with oil and lemon.', 'Fisch darauflegen, mit Öl und Zitrone beträufeln.', 'Pon el pescado encima y riega con aceite y limón.', 'ضع السمك فوقها ورشّ عليه الزيت والليمون.', '放上鱼，淋上油和柠檬汁。', '魚をのせ、オイルとレモンをかけます。'],
    ['Bake at 190 °C for 25 minutes.', 'Bei 190 °C 25 Minuten backen.', 'Hornea a 190 °C durante 25 minutos.', 'اخبزه على 190 درجة لمدة 25 دقيقة.', '190°C烤25分钟。', '190℃で25分焼きます。'],
  ],
  'tavuklu-patlicanli-bulgur': [
    ['Soak the eggplant in salted water, then drain.', 'Aubergine in Salzwasser einlegen, dann abtropfen lassen.', 'Deja la berenjena en agua con sal y escúrrela.', 'انقع الباذنجان في ماء مملح ثم صفّه.', '茄子用盐水泡一下，沥干。', 'なすを塩水にさらし、水気を切ります。'],
    ['Brown the chicken, then add the eggplant and tomato paste.', 'Hähnchen anbraten, Aubergine und Tomatenmark dazugeben.', 'Dora el pollo y añade la berenjena y el concentrado de tomate.', 'حمّر الدجاج ثم أضف الباذنجان ومعجون الطماطم.', '鸡肉炒香，加入茄子和番茄膏。', '鶏肉を炒め、なすとトマトペーストを加えます。'],
    ['Add the bulgur and cook until the liquid is absorbed.', 'Bulgur dazugeben und garen, bis die Flüssigkeit aufgesogen ist.', 'Añade el bulgur y cocina hasta que absorba el líquido.', 'أضف البرغل واطهه حتى يمتص السائل.', '加入布格麦，煮至水分吸收。', 'ブルグルを加え、水分がなくなるまで煮ます。'],
  ],
  'fit-nugget': [
    ['Cut the chicken into strips.', 'Hähnchen in Streifen schneiden.', 'Corta el pollo en tiras.', 'قطّع الدجاج أصابع.', '鸡肉切成条。', '鶏肉をスティック状に切ります。'],
    ['Dip in egg and coat in ground oats.', 'In Ei tauchen und in gemahlenen Haferflocken wälzen.', 'Pásalo por huevo y rebózalo en avena molida.', 'اغمسه في البيض ثم غلّفه بالشوفان المطحون.', '蘸蛋液，裹上燕麦粉。', '溶き卵にくぐらせ、粉にしたオートミールをまぶします。'],
    BAKE_200_25,
  ],
  'kuru-fasulye-pilav': [
    ['Cook the beans.', 'Bohnen kochen.', 'Cocina las alubias.', 'اطهُ الفاصوليا.', '把豆子煮熟。', '豆を煮ます。'],
    ['Cook the rice.', 'Reis garen.', 'Prepara el arroz.', 'حضّر الأرز.', '焖好米饭。', 'ピラフを炊きます。'],
    ['Serve with pickles.', 'Mit eingelegtem Gemüse servieren.', 'Sirve con encurtidos.', 'قدّمه مع المخلل.', '配腌菜食用。', 'ピクルスを添えます。'],
  ],
  'hindi-tatli-patates': [
    ['Bake the sweet potato for 25 minutes.', 'Süßkartoffel 25 Minuten im Ofen backen.', 'Hornea el boniato 25 minutos.', 'اخبز البطاطا الحلوة في الفرن 25 دقيقة.', '红薯放入烤箱烤25分钟。', 'さつまいもをオーブンで25分焼きます。'],
    ['Grill the turkey.', 'Pute grillen.', 'Asa el pavo a la parrilla.', 'اشوِ الديك الرومي.', '烤火鸡肉。', 'ターキーをグリルで焼きます。'],
    ['Sauté the spinach and plate everything together.', 'Spinat anbraten und alles zusammen anrichten.', 'Saltea las espinacas y emplata todo junto.', 'قلّب السبانخ وقدّم الكل معًا.', '炒菠菜，一起装盘。', 'ほうれん草を炒め、一緒に盛り付けます。'],
  ],
  'tofu-sote': [
    ['Cube the tofu and fry until golden.', 'Tofu würfeln und goldbraun braten.', 'Corta el tofu en dados y dóralo.', 'قطّع التوفو مكعبات وحمّره.', '豆腐切块煎至金黄。', '豆腐を角切りにして焼き色をつけます。'],
    ['Add the vegetables and stir-fry for 5 minutes.', 'Gemüse dazugeben und 5 Minuten braten.', 'Añade las verduras y saltea 5 minutos.', 'أضف الخضار وقلّبها 5 دقائق.', '加入蔬菜炒5分钟。', '野菜を加えて5分炒めます。'],
    ['Serve with rice.', 'Mit Reis servieren.', 'Sirve con arroz.', 'قدّمه مع الأرز.', '配米饭食用。', 'ご飯を添えます。'],
  ],
  'etli-sebze-guvec': [
    ['Sear the meat.', 'Fleisch scharf anbraten.', 'Sella la carne.', 'حمّر اللحم على نار عالية.', '将牛肉煎至表面变色。', '肉の表面を焼き固めます。'],
    ['Add the vegetables and tomato paste, then some water.', 'Gemüse und Tomatenmark dazugeben, Wasser angießen.', 'Añade las verduras, el concentrado de tomate y agua.', 'أضف الخضار ومعجون الطماطم ثم الماء.', '加入蔬菜和番茄膏，再加水。', '野菜とトマトペーストを加え、水を足します。'],
    ['Bake at 180 °C for 45 minutes.', 'Bei 180 °C 45 Minuten im Ofen garen.', 'Hornea a 180 °C durante 45 minutos.', 'اخبزه على 180 درجة لمدة 45 دقيقة.', '180°C烤45分钟。', '180℃のオーブンで45分焼きます。'],
  ],
  'tavuklu-yogurtlu-salata': [
    ['Grill the chicken and slice it.', 'Hähnchen grillen und in Scheiben schneiden.', 'Asa el pollo y córtalo en lonchas.', 'اشوِ الدجاج وقطّعه شرائح.', '鸡肉烤熟后切片。', '鶏肉をグリルで焼いて薄切りにします。'],
    ['Mix the yogurt with garlic and lemon to make the dressing.', 'Joghurt mit Knoblauch und Zitrone zu einem Dressing verrühren.', 'Mezcla el yogur con ajo y limón para hacer la salsa.', 'اخلط الزبادي مع الثوم والليمون لتحضير الصلصة.', '酸奶加大蒜和柠檬汁调成酱汁。', 'ヨーグルトににんにくとレモンを加えてソースを作ります。'],
    ['Toss with the lettuce, croutons and cheese.', 'Mit Salat, Croûtons und Käse mischen.', 'Mezcla con la lechuga, los picatostes y el queso.', 'اخلطه مع الخس والخبز المحمص والجبن.', '与生菜、面包丁和奶酪拌匀。', 'レタス・クルトン・チーズと混ぜます。'],
  ],
  'karnabahar-tavuk-firin': [
    ['Marinate the chicken in the yogurt sauce.', 'Hähnchen in der Joghurtsoße marinieren.', 'Marina el pollo en la salsa de yogur.', 'تبّل الدجاج بصلصة الزبادي.', '鸡肉用酸奶酱腌制。', '鶏肉をヨーグルトソースでマリネします。'],
    ['Arrange on a tray with the cauliflower.', 'Mit dem Blumenkohl aufs Blech legen.', 'Colócalo en una bandeja con la coliflor.', 'رتّبه في صينية مع القرنبيط.', '与花椰菜一起摆在烤盘上。', 'カリフラワーと一緒に天板に並べます。'],
    ['Bake at 200 °C for 30 minutes.', 'Bei 200 °C 30 Minuten backen.', 'Hornea a 200 °C durante 30 minutos.', 'اخبزه على 200 درجة لمدة 30 دقيقة.', '200°C烤30分钟。', '200℃で30分焼きます。'],
  ],
  'barbunya-pilaki': [
    ['Sauté the vegetables in olive oil.', 'Gemüse in Olivenöl anbraten.', 'Sofríe las verduras en aceite de oliva.', 'قلّب الخضار في زيت الزيتون.', '用橄榄油炒蔬菜。', '野菜をオリーブオイルで炒めます。'],
    ['Add the beans and cook.', 'Bohnen dazugeben und garen.', 'Añade las judías y cocina.', 'أضف الفاصوليا واطهها.', '加入花豆煮熟。', '豆を加えて煮ます。'],
    ['Once cool, enjoy with lemon.', 'Abgekühlt mit Zitrone genießen.', 'Cuando se enfríe, tómalo con limón.', 'تناولها باردة مع الليمون.', '放凉后配柠檬食用。', '冷めたらレモンを搾っていただきます。'],
  ],
  'somonlu-avokado-salata': [
    ['Pan-fry the salmon.', 'Lachs in der Pfanne braten.', 'Cocina el salmón a la sartén.', 'اطهُ السلمون في المقلاة.', '用平底锅煎三文鱼。', 'サーモンをフライパンで焼きます。'],
    ['Plate the arugula and avocado.', 'Rucola und Avocado anrichten.', 'Emplata la rúcula y el aguacate.', 'ضع الجرجير والأفوكادو في الطبق.', '将芝麻菜和牛油果装盘。', 'ルッコラとアボカドを盛り付けます。'],
    ['Drizzle with lemon.', 'Mit Zitrone beträufeln.', 'Riega con limón.', 'رشّ عليها الليمون.', '淋上柠檬汁。', 'レモンをかけます。'],
  ],
  'ev-tavuk-durum': [
    ['Season the chicken and cook it in a pan.', 'Hähnchen würzen und in der Pfanne braten.', 'Sazona el pollo y cocínalo a la sartén.', 'تبّل الدجاج واطهه في المقلاة.', '鸡肉调味后用平底锅煎熟。', '鶏肉に下味をつけてフライパンで焼きます。'],
    ['Mix the yogurt with garlic.', 'Joghurt mit Knoblauch verrühren.', 'Mezcla el yogur con ajo.', 'اخلط الزبادي مع الثوم.', '酸奶与大蒜拌匀。', 'ヨーグルトとにんにくを混ぜます。'],
    ['Spread the sauce on the lavash, add the fillings and roll up.', 'Soße auf das Lavash streichen, Zutaten darauflegen und einrollen.', 'Unta la salsa en el lavash, añade los ingredientes y enrolla.', 'ادهن الصلصة على اللافاش ورتّب المكونات ثم لفّها.', '在薄饼上抹酱，铺上食材后卷起。', 'ラバシュにソースを塗り、具材を並べて巻きます。'],
  ],
  'ev-protein-bar': [
    ['Mix everything into a dough.', 'Alles zu einem Teig verkneten.', 'Mezcla todo hasta formar una masa.', 'اخلط كل المكونات حتى تصبح عجينة.', '全部混合成面团状。', 'すべてを混ぜて生地状にします。'],
    ['Press into a tin and chill for 1 hour.', 'In eine Form drücken und 1 Stunde kühlen.', 'Presiona en un molde y refrigera 1 hora.', 'اضغطها في قالب واتركها في الثلاجة ساعة.', '压入模具，冷藏1小时。', '型に押し込み、冷蔵庫で1時間冷やします。'],
    ['Slice into bars.', 'In Riegel schneiden.', 'Corta en barritas.', 'قطّعها ألواحًا.', '切成条。', '棒状に切ります。'],
  ],
  'muzlu-yogurt-tatlisi': [
    BOWL_YOGURT,
    ['Slice the banana and lay it on top.', 'Banane in Scheiben schneiden und darauflegen.', 'Corta el plátano y colócalo encima.', 'قطّع الموز شرائح ورتّبه فوقه.', '香蕉切片铺在上面。', 'バナナを切ってのせます。'],
    ['Sprinkle with walnuts and chocolate.', 'Mit Walnüssen und Schokolade bestreuen.', 'Espolvorea nueces y chocolate.', 'رُشّ الجوز والشوكولاتة.', '撒上核桃和巧克力。', 'くるみとチョコレートを散らします。'],
  ],
  'elma-fistik-ezmesi': [
    ['Slice the apple.', 'Apfel in Spalten schneiden.', 'Corta la manzana en gajos.', 'قطّع التفاحة شرائح.', '苹果切片。', 'りんごを切ります。'],
    ['Dip into the peanut butter and enjoy.', 'In die Erdnussbutter dippen und genießen.', 'Mójala en la crema de cacahuete.', 'اغمسها في زبدة الفول السوداني وتناولها.', '蘸花生酱食用。', 'ピーナッツバターをつけていただきます。'],
  ],
  'yogurtlu-meyve-kase': [
    ['Mix together.', 'Alles verrühren.', 'Mezcla todo.', 'اخلط المكونات.', '拌匀即可。', '混ぜ合わせます。'],
  ],
  'humuslu-havuc': [
    ['Cut the carrots into sticks.', 'Karotten in Stifte schneiden.', 'Corta las zanahorias en bastones.', 'قطّع الجزر أصابع.', '胡萝卜切成条。', 'にんじんをスティック状に切ります。'],
    ['Dip into the hummus and enjoy.', 'In den Hummus dippen und genießen.', 'Mójalos en el hummus.', 'اغمسها في الحمص وتناولها.', '蘸鹰嘴豆泥食用。', 'フムスをつけていただきます。'],
  ],
  'lor-toplari': [
    ['Blitz the dates and walnuts in a food processor.', 'Datteln und Walnüsse im Mixer zerkleinern.', 'Tritura los dátiles y las nueces.', 'اطحن التمر والجوز في محضّرة الطعام.', '椰枣和核桃用料理机打碎。', 'デーツとくるみをフードプロセッサーにかけます。'],
    ['Knead with the lor cheese and roll into balls.', 'Mit dem Lor verkneten und zu Bällchen formen.', 'Amasa con el requesón y forma bolitas.', 'اعجنها مع الجبن القريش وشكّلها كرات.', '与乳清奶酪揉匀，搓成球。', 'ロルチーズとこねて丸めます。'],
    ['Let them rest in the fridge.', 'Im Kühlschrank ruhen lassen.', 'Déjalas reposar en la nevera.', 'اتركها ترتاح في الثلاجة.', '放入冰箱冷藏。', '冷蔵庫で休ませます。'],
  ],
  'kefirli-smoothie': [
    ['Blend until smooth.', 'Im Mixer pürieren.', 'Tritura en la batidora.', 'اخلطها في الخلاط.', '用搅拌机打匀。', 'ミキサーにかけます。'],
  ],
  'yulafli-havuclu-tatli': [
    ['Grate the carrot.', 'Karotte raspeln.', 'Ralla la zanahoria.', 'ابشر الجزر.', '胡萝卜擦丝。', 'にんじんをすりおろします。'],
    ['Knead with the dates and oats.', 'Mit Datteln und Haferflocken verkneten.', 'Amasa con los dátiles y la avena.', 'اعجنه مع التمر والشوفان.', '与椰枣和燕麦揉匀。', 'デーツとオートミールとこね合わせます。'],
    ['Shape into balls and chill.', 'Zu Bällchen formen und kühlen.', 'Forma bolitas y refrigéralas.', 'شكّلها كرات واتركها في الثلاجة.', '搓成团后冷藏。', '丸めて冷蔵庫で冷やします。'],
  ],
  'peynirli-gevrek': [
    ['Spread the lor cheese on the crispbread.', 'Lor auf das Knäckebrot streichen.', 'Unta el requesón en el pan crujiente.', 'ادهن الجبن القريش على الخبز المقرمش.', '在脆饼上抹乳清奶酪。', 'クリスプブレッドにロルチーズを塗ります。'],
    ['Top with tomato slices.', 'Tomatenscheiben darauflegen.', 'Coloca las rodajas de tomate.', 'رتّب شرائح الطماطم فوقه.', '铺上番茄片。', 'トマトの薄切りを並べます。'],
  ],
  'fit-muffin': [
    ['Mash the banana and whisk with the egg.', 'Banane zerdrücken und mit dem Ei verquirlen.', 'Machaca el plátano y bátelo con el huevo.', 'اهرس الموز واخفقه مع البيضة.', '香蕉压泥，与鸡蛋搅匀。', 'バナナをつぶして卵と混ぜます。'],
    ['Add the oat flour, protein powder and cocoa.', 'Hafermehl, Proteinpulver und Kakao dazugeben.', 'Añade la harina de avena, la proteína en polvo y el cacao.', 'أضف دقيق الشوفان ومسحوق البروتين والكاكاو.', '加入燕麦粉、蛋白粉和可可粉。', 'オート粉・プロテイン・ココアを加えます。'],
    ['Fold in the chocolate and bake at 180 °C for 18 minutes.', 'Schokolade unterheben und bei 180 °C 18 Minuten backen.', 'Incorpora el chocolate y hornea a 180 °C durante 18 minutos.', 'أضف الشوكولاتة واخبزها على 180 درجة لمدة 18 دقيقة.', '拌入巧克力，180°C烤18分钟。', 'チョコレートを加え、180℃で18分焼きます。'],
  ],
};

/** Kaloriye katılmayan eser malzemeler — Türkçe yazımıyla anahtarlanır. */
const EXTRAS: Record<string, L6> = {
  'tarçın': ['cinnamon', 'Zimt', 'canela', 'قرفة', '肉桂', 'シナモン'],
  'kabartma tozu': ['baking powder', 'Backpulver', 'levadura química', 'بيكنج باودر', '泡打粉', 'ベーキングパウダー'],
  'tatlandırıcı': ['sweetener', 'Süßstoff', 'edulcorante', 'محلٍّ صناعي', '代糖', '甘味料'],
  'maydanoz': ['parsley', 'Petersilie', 'perejil', 'بقدونس', '欧芹', 'パセリ'],
  'karabiber': ['black pepper', 'schwarzer Pfeffer', 'pimienta negra', 'فلفل أسود', '黑胡椒', '黒こしょう'],
  'pul biber': ['chili flakes', 'Chiliflocken', 'guindilla en copos', 'رقائق الفلفل الحار', '辣椒碎', '粗挽き唐辛子'],
  'tuz': ['salt', 'Salz', 'sal', 'ملح', '盐', '塩'],
  'limon suyu': ['lemon juice', 'Zitronensaft', 'zumo de limón', 'عصير الليمون', '柠檬汁', 'レモン汁'],
  'kekik': ['thyme', 'Thymian', 'tomillo', 'زعتر', '百里香', 'タイム'],
  'limon': ['lemon', 'Zitrone', 'limón', 'ليمون', '柠檬', 'レモン'],
  'sarımsak': ['garlic', 'Knoblauch', 'ajo', 'ثوم', '大蒜', 'にんにく'],
  'mor soğan': ['red onion', 'rote Zwiebel', 'cebolla morada', 'بصل أحمر', '紫洋葱', '紫玉ねぎ'],
  'dereotu': ['dill', 'Dill', 'eneldo', 'شبت', '莳萝', 'ディル'],
  'fesleğen': ['basil', 'Basilikum', 'albahaca', 'ريحان', '罗勒', 'バジル'],
  'nane': ['mint', 'Minze', 'hierbabuena', 'نعناع', '薄荷', 'ミント'],
  'soğan': ['onion', 'Zwiebel', 'cebolla', 'بصل', '洋葱', '玉ねぎ'],
  'kimyon': ['cumin', 'Kreuzkümmel', 'comino', 'كمون', '孜然', 'クミン'],
  'soya sosu': ['soy sauce', 'Sojasoße', 'salsa de soja', 'صلصة الصويا', '酱油', '醤油'],
  'salça': ['tomato paste', 'Tomatenmark', 'concentrado de tomate', 'معجون الطماطم', '番茄膏', 'トマトペースト'],
  'zencefil': ['ginger', 'Ingwer', 'jengibre', 'زنجبيل', '姜', 'しょうが'],
  'defne yaprağı': ['bay leaf', 'Lorbeerblatt', 'hoja de laurel', 'ورق الغار', '月桂叶', 'ローリエ'],
  'patates': ['potato', 'Kartoffel', 'patata', 'بطاطس', '土豆', 'じゃがいも'],
  'hindistan cevizi rendesi': ['desiccated coconut', 'Kokosraspeln', 'coco rallado', 'جوز الهند المبشور', '椰蓉', 'ココナッツファイン'],
  'kakao': ['cocoa', 'Kakao', 'cacao', 'كاكاو', '可可粉', 'ココア'],
};

function build(): Bundle {
  const out: Bundle = { tr: {}, en: {}, de: {}, es: {}, ar: {}, zh: {}, ja: {} };
  LANG_COLS.forEach((l, i) => {
    for (const [id, row] of Object.entries(NAMES)) out[l][`dietData.recipe.${id}.name`] = row[i];
    for (const [id, steps] of Object.entries(STEP_ROWS)) {
      steps.forEach((row, n) => {
        out[l][`dietData.recipe.${id}.s${n}`] = row[i];
      });
    }
    for (const [word, row] of Object.entries(EXTRAS)) out[l][`dietData.extra.${word}`] = row[i];
  });
  return out;
}

const recipeText: Bundle = build();

export default recipeText;

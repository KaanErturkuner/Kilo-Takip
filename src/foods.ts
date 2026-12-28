/**
 * Besin veritabanı. Değerler `per` alanındaki miktar içindir (çoğunlukla 100 g).
 * Menü üretici porsiyonları bu değerlerden ölçekleyerek hedefi tutturur;
 * diyet düzenleyici de aynı havuzdan ekleme yapar.
 *
 * Dil: `FoodDef.name` Türkçe kalır ve anahtardır — öğün satırlarına
 * ("Tavuk göğsü (ızgara) 170 g") yazılır, `findPoolFood`, alışveriş listesi ve
 * tarif eşleşmesi bu adla çalışır. Ekranda gösterirken `foodName()` /
 * `foodLine()` kullanılır; böylece dil değişince eski kayıtlar da çevrilir.
 */

import { MEAT_FOODS } from './foodsMeat';
import { USDA_FOODS } from './foodsUsda';
import { formatNumber, getLang, hasKey, Lang, t } from './i18n';
import { aliasesOf } from './foodAliases';
import { parsePortion } from './portion';
import { matchScore } from './search';

export type FoodKind =
  | 'protein'
  | 'carb'
  | 'fat'
  | 'veg'
  | 'fruit'
  | 'dairy'
  | 'drink'
  | 'treat'
  | 'free';

export const KIND_ORDER: FoodKind[] = [
  'protein',
  'carb',
  'veg',
  'fruit',
  'dairy',
  'fat',
  'drink',
  'treat',
  'free',
];

/**
 * Menü üreticisinin kendiliğinden seçebileceği kategoriler. İçecekler ve
 * dışarıda yenen klasikler havuzda var ama kişi elle eklesin diye üretime
 * karışmıyor.
 */
export const GENERATED_KINDS: FoodKind[] = ['protein', 'carb', 'fat', 'veg', 'fruit', 'dairy'];

export type Slot = 'breakfast' | 'snack' | 'main';

export type FoodDef = {
  id: string;
  name: string;
  kind: FoodKind;
  /** Ölçü birimi: gram, ml ya da adet/dilim gibi sabit porsiyon. */
  unit: 'g' | 'ml' | 'adet';
  /** Değerlerin karşılık geldiği miktar. */
  per: number;
  kcal: number;
  p: number;
  c: number;
  f: number;
  /** Porsiyon yuvarlama adımı. */
  step?: number;
  min?: number;
  max?: number;
  /** Hangi öğünlerde kullanılabilir. */
  slots: Slot[];
  /**
   * Hazırlık süresi: 0 hazır (pişirme yok), 1 kısa (15 dakikaya kadar),
   * 2 uzun (fırın, uzun haşlama). "Pratik olsun" seçeneği 0 ve 1'i bırakır.
   */
  prep: 0 | 1 | 2;
  /** Tatlı tadı olan sağlıklı seçenekler. */
  sweet?: boolean;
  red?: boolean;
  meat?: boolean;
  fish?: boolean;
  egg?: boolean;
  lactose?: boolean;
  gluten?: boolean;
  nut?: boolean;
  /** Yalnızca bu dillerde görünür (yoksa her dilde). Kayıttaki ad bu dilde yazılır. */
  only?: Lang[];
};

const BASE_FOODS: FoodDef[] = [
  // --- Genişletme: ev yemekleri, kahvaltılıklar, sebze ve meyve ---
  { id: 'kuru_bakla', name: 'Kuru bakla (haşlanmış)', kind: 'protein', unit: 'g', per: 100, kcal: 110, p: 8, c: 17, f: 0.4, step: 10, min: 80, max: 250, slots: ['main'], prep: 0 },
  { id: 'nohut_konserve', name: 'Nohut (konserve)', kind: 'protein', unit: 'g', per: 100, kcal: 120, p: 7, c: 17, f: 2.4, step: 10, min: 80, max: 250, slots: ['main'], prep: 0 },
  { id: 'ton_konserve', name: 'Ton balığı (yağlı, konserve)', kind: 'protein', unit: 'g', per: 100, kcal: 180, p: 24, c: 0, f: 9, step: 10, min: 60, max: 150, slots: ['main', 'snack'], fish: true, prep: 0 },
  { id: 'kavurma', name: 'Dana kavurma', kind: 'protein', unit: 'g', per: 100, kcal: 260, p: 25, c: 0, f: 18, step: 10, min: 80, max: 200, slots: ['main'], meat: true, red: true, prep: 1, only: ['tr'] },
  { id: 'kiyma_kuzu', name: 'Kuzu kıyma (yağlı)', kind: 'protein', unit: 'g', per: 100, kcal: 280, p: 17, c: 0, f: 23, step: 10, min: 80, max: 200, slots: ['main'], meat: true, red: true, prep: 1 },
  { id: 'tavuk_sis', name: 'Tavuk şiş (ızgara)', kind: 'protein', unit: 'g', per: 100, kcal: 175, p: 26, c: 2, f: 7, step: 10, min: 100, max: 250, slots: ['main'], meat: true, prep: 1 },
  { id: 'et_sis', name: 'Et şiş (dana, ızgara)', kind: 'protein', unit: 'g', per: 100, kcal: 220, p: 26, c: 0, f: 12, step: 10, min: 100, max: 220, slots: ['main'], meat: true, red: true, prep: 1 },
  { id: 'hindi_sucuk', name: 'Hindi sucuğu', kind: 'protein', unit: 'g', per: 100, kcal: 230, p: 22, c: 2, f: 15, step: 10, min: 30, max: 100, slots: ['breakfast', 'main', 'snack'], meat: true, prep: 0, only: ['tr'] },
  { id: 'ev_kofte', name: 'Ev köftesi (fırın)', kind: 'protein', unit: 'g', per: 100, kcal: 230, p: 20, c: 7, f: 13, step: 10, min: 80, max: 220, slots: ['main'], meat: true, red: true, prep: 1, only: ['tr'] },
  { id: 'beyaz_peynir_tam', name: 'Beyaz peynir (tam yağlı)', kind: 'dairy', unit: 'g', per: 100, kcal: 265, p: 14, c: 4, f: 21, step: 10, min: 30, max: 100, slots: ['breakfast', 'main'], lactose: true, prep: 0 },
  { id: 'kasar_tam', name: 'Kaşar peyniri (tam yağlı)', kind: 'dairy', unit: 'g', per: 100, kcal: 390, p: 25, c: 2, f: 31, step: 10, min: 20, max: 80, slots: ['breakfast', 'main'], lactose: true, prep: 0 },
  { id: 'ezine', name: 'Ezine peyniri', kind: 'dairy', unit: 'g', per: 100, kcal: 300, p: 20, c: 2, f: 25, step: 10, min: 30, max: 90, slots: ['breakfast', 'main'], lactose: true, prep: 0, only: ['tr'] },
  { id: 'lor_yagli', name: 'Lor peyniri (yağlı)', kind: 'dairy', unit: 'g', per: 100, kcal: 120, p: 12, c: 3, f: 6, step: 10, min: 50, max: 200, slots: ['breakfast', 'main'], lactose: true, prep: 0 },
  { id: 'makarna_beyaz', name: 'Makarna (pişmiş, beyaz)', kind: 'carb', unit: 'g', per: 100, kcal: 158, p: 5.8, c: 31, f: 0.9, step: 10, min: 80, max: 300, slots: ['main'], gluten: true, prep: 0 },
  { id: 'ekmek_beyaz', name: 'Ekmek dilimi (beyaz)', kind: 'carb', unit: 'adet', per: 1, kcal: 80, p: 2.5, c: 15, f: 1, step: 1, min: 1, max: 4, slots: ['breakfast', 'snack'], gluten: true, prep: 0 },
  { id: 'patates_firin', name: 'Fırın patates', kind: 'carb', unit: 'g', per: 100, kcal: 110, p: 2.5, c: 22, f: 2, step: 50, min: 100, max: 300, slots: ['main'], prep: 1 },
  { id: 'patlican_firin', name: 'Patlıcan (fırında)', kind: 'veg', unit: 'g', per: 100, kcal: 40, p: 1, c: 6, f: 1.5, step: 50, min: 80, max: 250, slots: ['main'], prep: 1 },
  { id: 'kabak_haslanmis', name: 'Kabak (haşlanmış)', kind: 'veg', unit: 'g', per: 100, kcal: 17, p: 1.2, c: 3, f: 0.2, step: 50, min: 100, max: 300, slots: ['main'], prep: 0 },
  { id: 'kereviz', name: 'Kereviz sapı', kind: 'veg', unit: 'g', per: 100, kcal: 16, p: 0.7, c: 3, f: 0.2, step: 50, min: 50, max: 200, slots: ['breakfast', 'main', 'snack'], prep: 0 },
  { id: 'kirmizi_lahana', name: 'Kırmızı lahana', kind: 'veg', unit: 'g', per: 100, kcal: 31, p: 1.4, c: 7, f: 0.2, step: 50, min: 50, max: 200, slots: ['main'], prep: 0 },
  { id: 'yesil_biber', name: 'Yeşil biber', kind: 'veg', unit: 'g', per: 100, kcal: 20, p: 0.9, c: 4.6, f: 0.2, step: 10, min: 20, max: 150, slots: ['breakfast', 'main', 'snack'], prep: 0 },
  { id: 'sogan', name: 'Soğan (kuru)', kind: 'veg', unit: 'g', per: 100, kcal: 40, p: 1.1, c: 9, f: 0.1, step: 10, min: 20, max: 100, slots: ['main'], prep: 0 },
  { id: 'taze_sogan', name: 'Taze soğan', kind: 'veg', unit: 'g', per: 100, kcal: 32, p: 1.8, c: 7, f: 0.2, step: 10, min: 10, max: 60, slots: ['breakfast', 'main'], prep: 0 },
  { id: 'enginar_yeni', name: 'Enginar (haşlanmış)', kind: 'veg', unit: 'g', per: 100, kcal: 47, p: 3.3, c: 10.5, f: 0.2, step: 50, min: 100, max: 250, slots: ['main'], prep: 1 },
  { id: 'maydanoz', name: 'Maydanoz', kind: 'free', unit: 'g', per: 100, kcal: 36, p: 3, c: 6, f: 0.8, step: 5, min: 5, max: 30, slots: ['main'], prep: 0 },
  { id: 'kavun', name: 'Kavun', kind: 'fruit', unit: 'g', per: 100, kcal: 34, p: 0.8, c: 8.2, f: 0.2, step: 50, min: 100, max: 300, slots: ['breakfast', 'snack'], sweet: true, prep: 0 },
  { id: 'dut', name: 'Dut', kind: 'fruit', unit: 'g', per: 100, kcal: 43, p: 1.4, c: 9.8, f: 0.4, step: 50, min: 50, max: 200, slots: ['breakfast', 'snack'], sweet: true, prep: 0 },
  { id: 'ahududu', name: 'Ahududu', kind: 'fruit', unit: 'g', per: 100, kcal: 52, p: 1.2, c: 12, f: 0.7, step: 50, min: 50, max: 200, slots: ['breakfast', 'snack'], sweet: true, prep: 0 },
  { id: 'bogurtlen', name: 'Böğürtlen', kind: 'fruit', unit: 'g', per: 100, kcal: 43, p: 1.4, c: 9.6, f: 0.5, step: 50, min: 50, max: 200, slots: ['breakfast', 'snack'], sweet: true, prep: 0 },
  { id: 'trabzon_hurmasi', name: 'Trabzon hurması', kind: 'fruit', unit: 'adet', per: 1, kcal: 118, p: 0.8, c: 31, f: 0.4, step: 1, min: 1, max: 2, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'hurma_taze', name: 'Taze hurma', kind: 'fruit', unit: 'adet', per: 1, kcal: 66, p: 0.4, c: 18, f: 0.2, step: 1, min: 1, max: 3, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'meyve_suyu', name: 'Meyve suyu (kutu, şekerli)', kind: 'drink', unit: 'ml', per: 200, kcal: 90, p: 0.4, c: 22, f: 0.1, step: 50, min: 200, max: 400, slots: ['snack', 'main'], sweet: true, prep: 0 },
  { id: 'nescafe', name: 'Nescafe (sütlü, şekersiz)', kind: 'drink', unit: 'ml', per: 200, kcal: 60, p: 3.5, c: 5, f: 3, step: 50, min: 150, max: 300, slots: ['breakfast', 'snack'], lactose: true, prep: 0 },
  { id: 'espresso', name: 'Espresso', kind: 'drink', unit: 'ml', per: 30, kcal: 2, p: 0.1, c: 0.3, f: 0, step: 15, min: 30, max: 60, slots: ['breakfast', 'snack'], prep: 0 },
  { id: 'soguk_cay', name: 'Soğuk çay (şekersiz)', kind: 'drink', unit: 'ml', per: 200, kcal: 1, p: 0, c: 0.3, f: 0, step: 50, min: 200, max: 500, slots: ['snack', 'main'], prep: 0 },
  { id: 'aycicek_yagi', name: 'Ayçiçek yağı', kind: 'fat', unit: 'g', per: 10, kcal: 88, p: 0, c: 0, f: 10, step: 5, min: 5, max: 30, slots: ['main'], prep: 1 },
  { id: 'badem_ezmesi', name: 'Badem ezmesi', kind: 'fat', unit: 'g', per: 10, kcal: 58, p: 2, c: 2, f: 5, step: 5, min: 5, max: 30, slots: ['breakfast', 'snack'], prep: 0 },
  { id: 'susam', name: 'Susam', kind: 'fat', unit: 'g', per: 10, kcal: 58, p: 1.8, c: 2.3, f: 5, step: 5, min: 5, max: 30, slots: ['breakfast', 'snack'], prep: 0 },
  { id: 'kakao', name: 'Kakao tozu (şekersiz)', kind: 'free', unit: 'g', per: 10, kcal: 23, p: 2, c: 4, f: 1.4, step: 5, min: 5, max: 20, slots: ['breakfast'], prep: 0 },
  { id: 'gozleme', name: 'Gözleme (peynirli)', kind: 'treat', unit: 'adet', per: 1, kcal: 280, p: 10, c: 36, f: 11, step: 1, min: 1, max: 2, slots: ['breakfast', 'main'], gluten: true, lactose: true, prep: 0 },
  { id: 'borek_peynir', name: 'Peynirli börek (dilim)', kind: 'treat', unit: 'adet', per: 1, kcal: 330, p: 11, c: 30, f: 19, step: 1, min: 1, max: 2, slots: ['breakfast', 'snack'], gluten: true, lactose: true, prep: 0 },
  { id: 'krep', name: 'Krep (çikolatalı)', kind: 'treat', unit: 'adet', per: 1, kcal: 260, p: 5, c: 35, f: 11, step: 1, min: 1, max: 2, slots: ['snack'], gluten: true, lactose: true, sweet: true, prep: 0 },
  { id: 'kek', name: 'Kek (dilim)', kind: 'treat', unit: 'adet', per: 1, kcal: 300, p: 4, c: 45, f: 12, step: 1, min: 1, max: 2, slots: ['snack'], gluten: true, sweet: true, prep: 0 },
  { id: 'biskuvi', name: 'Sade bisküvi (2 adet)', kind: 'treat', unit: 'adet', per: 1, kcal: 45, p: 0.7, c: 7, f: 1.5, step: 1, min: 1, max: 6, slots: ['snack'], gluten: true, sweet: true, prep: 0 },
  { id: 'pizza_margarita', name: 'Pizza margarita (dilim)', kind: 'treat', unit: 'adet', per: 1, kcal: 250, p: 10, c: 32, f: 9, step: 1, min: 1, max: 3, slots: ['main'], gluten: true, lactose: true, prep: 0 },
  { id: 'pizza_tavuk', name: 'Tavuklu pizza (dilim)', kind: 'treat', unit: 'adet', per: 1, kcal: 270, p: 12, c: 32, f: 10, step: 1, min: 1, max: 3, slots: ['main'], meat: true, gluten: true, lactose: true, prep: 0 },
  { id: 'adana_kebap', name: 'Adana kebap (porsiyon)', kind: 'treat', unit: 'adet', per: 1, kcal: 480, p: 30, c: 8, f: 36, step: 1, min: 1, max: 2, slots: ['main'], meat: true, red: true, prep: 0 },
  { id: 'doner_ekmek', name: 'Döner ekmek arası (et)', kind: 'treat', unit: 'adet', per: 1, kcal: 600, p: 28, c: 60, f: 26, step: 1, min: 1, max: 1, slots: ['main'], meat: true, red: true, gluten: true, prep: 0 },
  { id: 'tost_sucuk', name: 'Sucuklu tost', kind: 'treat', unit: 'adet', per: 1, kcal: 420, p: 17, c: 40, f: 21, step: 1, min: 1, max: 2, slots: ['breakfast', 'snack'], meat: true, gluten: true, lactose: true, prep: 0 },
  // --- Protein: et & tavuk -------------------------------------------------
  { id: 'tavuk', name: 'Tavuk göğsü (ızgara)', kind: 'protein', unit: 'g', per: 100, kcal: 165, p: 31, c: 0, f: 3.6, step: 10, min: 80, max: 250, slots: ['main'], meat: true, prep: 1 },
  { id: 'tavukbut', name: 'Tavuk but (derisiz)', kind: 'protein', unit: 'g', per: 100, kcal: 177, p: 24, c: 0, f: 8.5, step: 10, min: 80, max: 250, slots: ['main'], meat: true, prep: 1 },
  { id: 'hindi', name: 'Hindi göğsü', kind: 'protein', unit: 'g', per: 100, kcal: 150, p: 29, c: 0, f: 3, step: 10, min: 80, max: 250, slots: ['main'], meat: true, prep: 1 },
  { id: 'dana', name: 'Yağsız dana eti', kind: 'protein', unit: 'g', per: 100, kcal: 190, p: 27, c: 0, f: 9, step: 10, min: 80, max: 220, slots: ['main'], meat: true, red: true, prep: 1 },
  { id: 'bonfile', name: 'Dana bonfile', kind: 'protein', unit: 'g', per: 100, kcal: 180, p: 28, c: 0, f: 7.5, step: 10, min: 80, max: 220, slots: ['main'], meat: true, red: true, prep: 1 },
  { id: 'kofte', name: 'Izgara köfte (yağsız kıyma)', kind: 'protein', unit: 'g', per: 100, kcal: 210, p: 26, c: 2, f: 11, step: 10, min: 80, max: 220, slots: ['main'], meat: true, red: true, prep: 1 },
  { id: 'kuzu', name: 'Kuzu eti (yağsız)', kind: 'protein', unit: 'g', per: 100, kcal: 230, p: 25, c: 0, f: 14, step: 10, min: 80, max: 200, slots: ['main'], meat: true, red: true, prep: 2 },
  { id: 'tavukdoner', name: 'Tavuk döner (evde, yağsız)', kind: 'protein', unit: 'g', per: 100, kcal: 190, p: 25, c: 2, f: 9, step: 10, min: 80, max: 220, slots: ['main'], meat: true, prep: 1 },

  // --- Protein: balık ------------------------------------------------------
  { id: 'somon', name: 'Somon', kind: 'protein', unit: 'g', per: 100, kcal: 208, p: 20, c: 0, f: 13, step: 10, min: 80, max: 220, slots: ['main'], fish: true, prep: 1 },
  { id: 'levrek', name: 'Levrek / çipura', kind: 'protein', unit: 'g', per: 100, kcal: 124, p: 24, c: 0, f: 3, step: 10, min: 90, max: 250, slots: ['main'], fish: true, prep: 1 },
  { id: 'hamsi', name: 'Hamsi (fırında)', kind: 'protein', unit: 'g', per: 100, kcal: 131, p: 20, c: 0, f: 5, step: 10, min: 90, max: 250, slots: ['main'], fish: true, prep: 2 },
  { id: 'tonbalik', name: 'Ton balığı (suda)', kind: 'protein', unit: 'g', per: 100, kcal: 116, p: 26, c: 0, f: 1, step: 10, min: 60, max: 180, slots: ['main', 'snack'], fish: true, prep: 0 },
  { id: 'uskumru', name: 'Uskumru', kind: 'protein', unit: 'g', per: 100, kcal: 205, p: 19, c: 0, f: 14, step: 10, min: 80, max: 200, slots: ['main'], fish: true, prep: 1 },

  // --- Protein: yumurta & bitkisel ----------------------------------------
  { id: 'yumurta', name: 'Yumurta', kind: 'protein', unit: 'adet', per: 1, kcal: 72, p: 6.3, c: 0.4, f: 5, step: 1, min: 1, max: 5, slots: ['breakfast', 'main', 'snack'], egg: true, prep: 1 },
  { id: 'yumurtabeyaz', name: 'Yumurta beyazı', kind: 'protein', unit: 'adet', per: 1, kcal: 17, p: 3.6, c: 0.2, f: 0.1, step: 1, min: 1, max: 8, slots: ['breakfast', 'main'], egg: true, prep: 1 },
  { id: 'mercimek', name: 'Haşlanmış mercimek', kind: 'protein', unit: 'g', per: 100, kcal: 116, p: 9, c: 20, f: 0.4, step: 10, min: 100, max: 300, slots: ['main'], prep: 1 },
  { id: 'nohut', name: 'Haşlanmış nohut', kind: 'protein', unit: 'g', per: 100, kcal: 164, p: 8.9, c: 27, f: 2.6, step: 10, min: 80, max: 250, slots: ['main'], prep: 1 },
  { id: 'kurufasulye', name: 'Kuru fasulye (haşlanmış)', kind: 'protein', unit: 'g', per: 100, kcal: 127, p: 8.7, c: 23, f: 0.5, step: 10, min: 100, max: 280, slots: ['main'], prep: 2 },
  { id: 'barbunya', name: 'Barbunya', kind: 'protein', unit: 'g', per: 100, kcal: 127, p: 9, c: 22, f: 0.5, step: 10, min: 100, max: 280, slots: ['main'], prep: 2 },
  { id: 'tofu', name: 'Tofu', kind: 'protein', unit: 'g', per: 100, kcal: 144, p: 15, c: 3, f: 9, step: 10, min: 80, max: 250, slots: ['main'], prep: 1 },
  { id: 'proteintozu', name: 'Whey protein tozu', kind: 'protein', unit: 'g', per: 30, kcal: 120, p: 24, c: 2, f: 1.5, step: 5, min: 15, max: 60, slots: ['snack', 'breakfast'], lactose: true, prep: 0 },

  // --- Süt ürünleri --------------------------------------------------------
  { id: 'lor', name: 'Lor peyniri', kind: 'dairy', unit: 'g', per: 100, kcal: 98, p: 11, c: 3.4, f: 4.3, step: 10, min: 50, max: 200, slots: ['breakfast', 'snack'], lactose: true, prep: 0 },
  { id: 'beyazpeynir', name: 'Beyaz peynir (light)', kind: 'dairy', unit: 'g', per: 100, kcal: 180, p: 17, c: 2, f: 11, step: 10, min: 30, max: 120, slots: ['breakfast', 'snack'], lactose: true, prep: 0 },
  { id: 'kasar', name: 'Kaşar peyniri (light)', kind: 'dairy', unit: 'g', per: 100, kcal: 280, p: 24, c: 2, f: 20, step: 10, min: 20, max: 80, slots: ['breakfast', 'snack'], lactose: true, prep: 0 },
  { id: 'suzme', name: 'Süzme yoğurt (yağsız)', kind: 'dairy', unit: 'g', per: 100, kcal: 59, p: 10, c: 3.6, f: 0.4, step: 10, min: 100, max: 300, slots: ['breakfast', 'snack', 'main'], lactose: true, prep: 0 },
  { id: 'yogurt', name: 'Yoğurt (yarım yağlı)', kind: 'dairy', unit: 'g', per: 100, kcal: 61, p: 3.5, c: 4.7, f: 3.3, step: 10, min: 100, max: 300, slots: ['main', 'snack'], lactose: true, prep: 0 },
  { id: 'ayran', name: 'Ayran', kind: 'dairy', unit: 'ml', per: 200, kcal: 76, p: 4, c: 6, f: 4, step: 50, min: 200, max: 400, slots: ['main', 'snack'], lactose: true, prep: 0, only: ['tr'] },
  { id: 'sut', name: 'Süt (yarım yağlı)', kind: 'dairy', unit: 'ml', per: 200, kcal: 100, p: 7, c: 10, f: 3.6, step: 50, min: 150, max: 400, slots: ['breakfast', 'snack'], lactose: true, prep: 0 },
  { id: 'kefir', name: 'Kefir', kind: 'dairy', unit: 'ml', per: 200, kcal: 84, p: 7, c: 9, f: 2, step: 50, min: 150, max: 400, slots: ['breakfast', 'snack'], lactose: true, prep: 0 },

  // --- Karbonhidrat --------------------------------------------------------
  { id: 'pirinc', name: 'Pilav (pişmiş)', kind: 'carb', unit: 'g', per: 100, kcal: 130, p: 2.7, c: 28, f: 0.3, step: 10, min: 50, max: 350, slots: ['main'], prep: 1 },
  { id: 'bulgur', name: 'Bulgur pilavı', kind: 'carb', unit: 'g', per: 100, kcal: 120, p: 3.1, c: 25, f: 0.4, step: 10, min: 50, max: 350, slots: ['main'], prep: 1 },
  { id: 'makarna', name: 'Tam buğday makarna (pişmiş)', kind: 'carb', unit: 'g', per: 100, kcal: 124, p: 5, c: 26, f: 0.6, step: 10, min: 50, max: 350, slots: ['main'], gluten: true, prep: 1 },
  { id: 'patates', name: 'Haşlanmış patates', kind: 'carb', unit: 'g', per: 100, kcal: 87, p: 2, c: 20, f: 0.1, step: 10, min: 80, max: 400, slots: ['main'], prep: 1 },
  { id: 'tatlipatates', name: 'Tatlı patates (fırında)', kind: 'carb', unit: 'g', per: 100, kcal: 90, p: 2, c: 21, f: 0.1, step: 10, min: 80, max: 350, slots: ['main'], sweet: true, prep: 2 },
  { id: 'ekmek', name: 'Tam tahıllı ekmek', kind: 'carb', unit: 'g', per: 100, kcal: 247, p: 9, c: 41, f: 3.4, step: 5, min: 25, max: 150, slots: ['breakfast', 'main'], gluten: true, prep: 0 },
  { id: 'cavdar', name: 'Çavdar ekmeği', kind: 'carb', unit: 'g', per: 100, kcal: 230, p: 8, c: 44, f: 1.5, step: 5, min: 25, max: 150, slots: ['breakfast', 'main'], gluten: true, prep: 0 },
  { id: 'yulaf', name: 'Yulaf ezmesi', kind: 'carb', unit: 'g', per: 100, kcal: 379, p: 13, c: 67, f: 7, step: 5, min: 30, max: 120, slots: ['breakfast', 'snack'], gluten: true, prep: 0 },
  { id: 'kinoa', name: 'Kinoa (pişmiş)', kind: 'carb', unit: 'g', per: 100, kcal: 120, p: 4.4, c: 21, f: 1.9, step: 10, min: 60, max: 300, slots: ['main'], prep: 1 },
  { id: 'kuskus', name: 'Tam buğday kuskus', kind: 'carb', unit: 'g', per: 100, kcal: 112, p: 3.8, c: 23, f: 0.2, step: 10, min: 60, max: 300, slots: ['main'], gluten: true, prep: 1 },
  { id: 'misir', name: 'Haşlanmış mısır', kind: 'carb', unit: 'g', per: 100, kcal: 96, p: 3.4, c: 21, f: 1.5, step: 10, min: 80, max: 250, slots: ['main', 'snack'], sweet: true, prep: 1 },
  { id: 'galeta', name: 'Tam tahıllı gevrek ekmek', kind: 'carb', unit: 'g', per: 10, kcal: 37, p: 1.2, c: 7, f: 0.3, step: 10, min: 10, max: 50, slots: ['breakfast', 'snack'], gluten: true, prep: 0 },
  { id: 'lavas', name: 'Tam buğday lavaş', kind: 'carb', unit: 'g', per: 100, kcal: 265, p: 8.5, c: 52, f: 1.5, step: 10, min: 30, max: 120, slots: ['main'], gluten: true, prep: 0 },

  // --- Yağ -----------------------------------------------------------------
  { id: 'zeytinyagi', name: 'Zeytinyağı', kind: 'fat', unit: 'g', per: 10, kcal: 88, p: 0, c: 0, f: 10, step: 5, min: 5, max: 30, slots: ['main', 'breakfast'], prep: 0 },
  { id: 'ceviz', name: 'Ceviz içi', kind: 'fat', unit: 'g', per: 10, kcal: 65, p: 1.5, c: 1.4, f: 6.5, step: 5, min: 10, max: 40, slots: ['breakfast', 'snack'], nut: true, prep: 0 },
  { id: 'badem', name: 'Badem', kind: 'fat', unit: 'g', per: 10, kcal: 58, p: 2.1, c: 2.2, f: 5, step: 5, min: 10, max: 40, slots: ['snack', 'breakfast'], nut: true, prep: 0 },
  { id: 'findik', name: 'Fındık', kind: 'fat', unit: 'g', per: 10, kcal: 63, p: 1.5, c: 1.7, f: 6, step: 5, min: 10, max: 40, slots: ['snack', 'breakfast'], nut: true, prep: 0 },
  { id: 'antepfistigi', name: 'Antep fıstığı', kind: 'fat', unit: 'g', per: 10, kcal: 56, p: 2, c: 2.8, f: 4.5, step: 5, min: 10, max: 40, slots: ['snack'], nut: true, prep: 0 },
  { id: 'avokado', name: 'Avokado', kind: 'fat', unit: 'g', per: 100, kcal: 160, p: 2, c: 9, f: 15, step: 10, min: 40, max: 150, slots: ['breakfast', 'main'], prep: 0 },
  { id: 'fistikezmesi', name: 'Fıstık ezmesi', kind: 'fat', unit: 'g', per: 10, kcal: 59, p: 2.5, c: 2, f: 5, step: 5, min: 10, max: 30, slots: ['breakfast', 'snack'], nut: true, sweet: true, prep: 0 },
  { id: 'zeytin', name: 'Siyah zeytin', kind: 'fat', unit: 'g', per: 10, kcal: 15, p: 0.1, c: 0.4, f: 1.5, step: 10, min: 10, max: 50, slots: ['breakfast'], prep: 0 },
  { id: 'chia', name: 'Chia tohumu', kind: 'fat', unit: 'g', per: 10, kcal: 49, p: 1.7, c: 4.2, f: 3.1, step: 5, min: 5, max: 25, slots: ['breakfast', 'snack'], prep: 0 },
  { id: 'keten', name: 'Öğütülmüş keten tohumu', kind: 'fat', unit: 'g', per: 10, kcal: 53, p: 1.8, c: 2.9, f: 4.2, step: 5, min: 5, max: 25, slots: ['breakfast', 'snack'], prep: 0 },
  { id: 'tahin', name: 'Tahin', kind: 'fat', unit: 'g', per: 10, kcal: 60, p: 1.7, c: 2.1, f: 5.4, step: 5, min: 5, max: 30, slots: ['breakfast', 'snack'], prep: 0 },

  // --- Sebze ---------------------------------------------------------------
  { id: 'salata', name: 'Mevsim salata (yağsız)', kind: 'veg', unit: 'g', per: 100, kcal: 20, p: 1.2, c: 3.5, f: 0.2, step: 50, min: 100, max: 350, slots: ['main'], prep: 0 },
  { id: 'brokoli', name: 'Buharda brokoli', kind: 'veg', unit: 'g', per: 100, kcal: 35, p: 2.4, c: 7, f: 0.4, step: 50, min: 100, max: 300, slots: ['main'], prep: 1 },
  { id: 'ispanak', name: 'Ispanak (haşlanmış)', kind: 'veg', unit: 'g', per: 100, kcal: 23, p: 2.9, c: 3.6, f: 0.4, step: 50, min: 100, max: 300, slots: ['main'], prep: 1 },
  { id: 'kabak', name: 'Izgara kabak', kind: 'veg', unit: 'g', per: 100, kcal: 20, p: 1.2, c: 3.9, f: 0.3, step: 50, min: 100, max: 300, slots: ['main'], prep: 1 },
  { id: 'karnabahar', name: 'Karnabahar', kind: 'veg', unit: 'g', per: 100, kcal: 25, p: 1.9, c: 5, f: 0.3, step: 50, min: 100, max: 300, slots: ['main'], prep: 1 },
  { id: 'sebzeyemegi', name: 'Zeytinyağlı sebze yemeği', kind: 'veg', unit: 'g', per: 100, kcal: 70, p: 2, c: 8, f: 3.5, step: 50, min: 100, max: 300, slots: ['main'], prep: 2 },
  { id: 'domates', name: 'Domates', kind: 'veg', unit: 'g', per: 100, kcal: 18, p: 0.9, c: 3.9, f: 0.2, step: 50, min: 50, max: 250, slots: ['breakfast', 'main'], prep: 0 },
  { id: 'salatalik', name: 'Salatalık', kind: 'veg', unit: 'g', per: 100, kcal: 15, p: 0.7, c: 3.6, f: 0.1, step: 50, min: 50, max: 250, slots: ['breakfast', 'main'], prep: 0 },
  { id: 'biber', name: 'Közlenmiş biber', kind: 'veg', unit: 'g', per: 100, kcal: 31, p: 1, c: 6, f: 0.3, step: 50, min: 100, max: 250, slots: ['main', 'breakfast'], prep: 1 },
  { id: 'corba', name: 'Sebze çorbası (yağsız)', kind: 'veg', unit: 'ml', per: 200, kcal: 70, p: 3, c: 11, f: 1.5, step: 50, min: 200, max: 400, slots: ['main'], prep: 2 },

  // --- Meyve ---------------------------------------------------------------
  { id: 'elma', name: 'Elma', kind: 'fruit', unit: 'adet', per: 1, kcal: 80, p: 0.4, c: 21, f: 0.3, step: 1, min: 1, max: 2, slots: ['snack', 'breakfast'], sweet: true, prep: 0 },
  { id: 'muz', name: 'Muz', kind: 'fruit', unit: 'adet', per: 1, kcal: 105, p: 1.3, c: 27, f: 0.4, step: 1, min: 1, max: 2, slots: ['snack', 'breakfast'], sweet: true, prep: 0 },
  { id: 'portakal', name: 'Portakal', kind: 'fruit', unit: 'adet', per: 1, kcal: 62, p: 1.2, c: 15, f: 0.2, step: 1, min: 1, max: 2, slots: ['snack', 'breakfast'], sweet: true, prep: 0 },
  { id: 'armut', name: 'Armut', kind: 'fruit', unit: 'adet', per: 1, kcal: 96, p: 0.6, c: 26, f: 0.2, step: 1, min: 1, max: 2, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'cilek', name: 'Çilek', kind: 'fruit', unit: 'g', per: 100, kcal: 33, p: 0.7, c: 8, f: 0.3, step: 50, min: 100, max: 250, slots: ['snack', 'breakfast'], sweet: true, prep: 0 },
  { id: 'yabanmersini', name: 'Yaban mersini', kind: 'fruit', unit: 'g', per: 100, kcal: 57, p: 0.7, c: 14, f: 0.3, step: 50, min: 50, max: 150, slots: ['snack', 'breakfast'], sweet: true, prep: 0 },
  { id: 'karpuz', name: 'Karpuz', kind: 'fruit', unit: 'g', per: 100, kcal: 30, p: 0.6, c: 7.6, f: 0.2, step: 50, min: 150, max: 400, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'uzum', name: 'Üzüm', kind: 'fruit', unit: 'g', per: 100, kcal: 69, p: 0.7, c: 18, f: 0.2, step: 50, min: 100, max: 200, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'kivi', name: 'Kivi', kind: 'fruit', unit: 'adet', per: 1, kcal: 42, p: 0.8, c: 10, f: 0.4, step: 1, min: 1, max: 3, slots: ['snack', 'breakfast'], sweet: true, prep: 0 },
  { id: 'kurualma', name: 'Kuru kayısı', kind: 'fruit', unit: 'g', per: 10, kcal: 24, p: 0.3, c: 6, f: 0.1, step: 10, min: 10, max: 40, slots: ['snack'], sweet: true, prep: 0 },

  // --- Protein: deniz ürünleri --------------------------------------------
  { id: 'karides', name: 'Karides', kind: 'protein', unit: 'g', per: 100, kcal: 99, p: 24, c: 0.2, f: 0.3, step: 10, min: 80, max: 220, slots: ['main'], fish: true, prep: 1 },
  { id: 'midye', name: 'Midye (haşlanmış)', kind: 'protein', unit: 'g', per: 100, kcal: 86, p: 12, c: 4, f: 2.2, step: 10, min: 80, max: 200, slots: ['main'], fish: true, prep: 1 },
  { id: 'alabalik', name: 'Alabalık', kind: 'protein', unit: 'g', per: 100, kcal: 148, p: 21, c: 0, f: 7, step: 10, min: 90, max: 250, slots: ['main'], fish: true, prep: 1 },
  { id: 'sardalya', name: 'Sardalya', kind: 'protein', unit: 'g', per: 100, kcal: 208, p: 25, c: 0, f: 11, step: 10, min: 80, max: 200, slots: ['main'], fish: true, prep: 1 },
  { id: 'palamut', name: 'Palamut', kind: 'protein', unit: 'g', per: 100, kcal: 190, p: 24, c: 0, f: 10, step: 10, min: 80, max: 220, slots: ['main'], fish: true, prep: 1 },
  { id: 'kalamar', name: 'Kalamar (ızgara)', kind: 'protein', unit: 'g', per: 100, kcal: 92, p: 16, c: 3, f: 1.4, step: 10, min: 80, max: 200, slots: ['main'], fish: true, prep: 1 },

  // --- Protein: et & şarküteri --------------------------------------------
  { id: 'kiyma', name: 'Dana kıyma (yağlı)', kind: 'protein', unit: 'g', per: 100, kcal: 250, p: 26, c: 0, f: 17, step: 10, min: 80, max: 220, slots: ['main'], meat: true, red: true, prep: 1 },
  { id: 'sinitzel', name: 'Tavuk şinitzel (fırında)', kind: 'protein', unit: 'g', per: 100, kcal: 220, p: 24, c: 10, f: 9, step: 10, min: 80, max: 250, slots: ['main'], meat: true, gluten: true, prep: 2 },
  { id: 'tavukkanat', name: 'Tavuk kanat (fırın)', kind: 'protein', unit: 'g', per: 100, kcal: 203, p: 21, c: 0, f: 13, step: 10, min: 80, max: 250, slots: ['main'], meat: true, prep: 2 },
  { id: 'ciger', name: 'Dana ciğeri', kind: 'protein', unit: 'g', per: 100, kcal: 135, p: 20, c: 4, f: 4, step: 10, min: 80, max: 200, slots: ['main'], meat: true, red: true, prep: 1 },
  { id: 'hindifume', name: 'Hindi füme', kind: 'protein', unit: 'g', per: 100, kcal: 110, p: 19, c: 2, f: 3, step: 10, min: 30, max: 120, slots: ['breakfast', 'snack'], meat: true, prep: 0 },
  { id: 'tavuksosis', name: 'Tavuk sosis', kind: 'protein', unit: 'g', per: 100, kcal: 170, p: 14, c: 3, f: 11, step: 10, min: 50, max: 150, slots: ['breakfast', 'main'], meat: true, prep: 1 },
  { id: 'sucuk', name: 'Sucuk', kind: 'protein', unit: 'g', per: 100, kcal: 430, p: 23, c: 2, f: 37, step: 10, min: 20, max: 100, slots: ['breakfast'], meat: true, red: true, prep: 1 },
  { id: 'pastirma', name: 'Pastırma', kind: 'protein', unit: 'g', per: 100, kcal: 240, p: 35, c: 1, f: 11, step: 10, min: 20, max: 80, slots: ['breakfast'], meat: true, red: true, prep: 0 },
  { id: 'salam', name: 'Dana salam', kind: 'protein', unit: 'g', per: 100, kcal: 300, p: 15, c: 3, f: 25, step: 10, min: 20, max: 100, slots: ['breakfast'], meat: true, red: true, prep: 0 },

  // --- Protein: bitkisel ---------------------------------------------------
  { id: 'edamame', name: 'Edamame', kind: 'protein', unit: 'g', per: 100, kcal: 121, p: 11, c: 9, f: 5, step: 10, min: 80, max: 200, slots: ['main', 'snack'], prep: 1 },
  { id: 'bezelye', name: 'Bezelye', kind: 'protein', unit: 'g', per: 100, kcal: 81, p: 5, c: 14, f: 0.4, step: 10, min: 80, max: 250, slots: ['main'], prep: 1 },
  { id: 'borulce', name: 'Börülce', kind: 'protein', unit: 'g', per: 100, kcal: 115, p: 8, c: 20, f: 0.5, step: 10, min: 100, max: 280, slots: ['main'], prep: 2 },
  { id: 'soyakiyma', name: 'Soya kıyma (kuru)', kind: 'protein', unit: 'g', per: 50, kcal: 170, p: 25, c: 10, f: 2, step: 10, min: 30, max: 100, slots: ['main'], prep: 1 },
  { id: 'seitan', name: 'Seitan', kind: 'protein', unit: 'g', per: 100, kcal: 141, p: 25, c: 14, f: 2, step: 10, min: 80, max: 200, slots: ['main'], gluten: true, prep: 1 },
  { id: 'humus', name: 'Humus', kind: 'protein', unit: 'g', per: 100, kcal: 170, p: 8, c: 14, f: 10, step: 10, min: 40, max: 150, slots: ['breakfast', 'snack', 'main'], prep: 1 },

  // --- Süt ürünleri (devam) ------------------------------------------------
  { id: 'cokelek', name: 'Çökelek', kind: 'dairy', unit: 'g', per: 100, kcal: 85, p: 15, c: 2, f: 2, step: 10, min: 40, max: 180, slots: ['breakfast', 'snack'], lactose: true, prep: 0 },
  { id: 'tulum', name: 'Tulum peyniri', kind: 'dairy', unit: 'g', per: 100, kcal: 330, p: 22, c: 1, f: 27, step: 10, min: 20, max: 80, slots: ['breakfast'], lactose: true, prep: 0 },
  { id: 'labne', name: 'Labne', kind: 'dairy', unit: 'g', per: 100, kcal: 230, p: 7, c: 4, f: 21, step: 10, min: 20, max: 80, slots: ['breakfast'], lactose: true, prep: 0 },
  { id: 'krempeynir', name: 'Krem peynir (light)', kind: 'dairy', unit: 'g', per: 100, kcal: 150, p: 8, c: 5, f: 11, step: 10, min: 20, max: 80, slots: ['breakfast', 'snack'], lactose: true, prep: 0 },
  { id: 'mozzarella', name: 'Mozzarella', kind: 'dairy', unit: 'g', per: 100, kcal: 280, p: 22, c: 2, f: 21, step: 10, min: 20, max: 100, slots: ['breakfast', 'main'], lactose: true, prep: 0 },
  { id: 'cheddar', name: 'Cheddar', kind: 'dairy', unit: 'g', per: 100, kcal: 400, p: 25, c: 1.3, f: 33, step: 10, min: 15, max: 70, slots: ['breakfast', 'main'], lactose: true, prep: 0 },
  { id: 'ricotta', name: 'Ricotta', kind: 'dairy', unit: 'g', per: 100, kcal: 174, p: 11, c: 3, f: 13, step: 10, min: 40, max: 150, slots: ['breakfast', 'snack'], lactose: true, prep: 0 },
  { id: 'proteinyogurt', name: 'Protein yoğurt', kind: 'dairy', unit: 'g', per: 170, kcal: 120, p: 15, c: 10, f: 2, step: 10, min: 100, max: 340, slots: ['breakfast', 'snack'], lactose: true, sweet: true, prep: 0 },
  { id: 'yogurttam', name: 'Yoğurt (tam yağlı)', kind: 'dairy', unit: 'g', per: 100, kcal: 85, p: 3.5, c: 4.7, f: 5, step: 10, min: 100, max: 300, slots: ['main', 'snack'], lactose: true, prep: 0 },
  { id: 'meyveliyogurt', name: 'Meyveli yoğurt (light)', kind: 'dairy', unit: 'g', per: 100, kcal: 60, p: 3.5, c: 9, f: 0.5, step: 10, min: 100, max: 250, slots: ['snack'], lactose: true, sweet: true, prep: 0 },
  { id: 'suttam', name: 'Süt (tam yağlı)', kind: 'dairy', unit: 'ml', per: 200, kcal: 124, p: 6.6, c: 9.6, f: 6.6, step: 50, min: 150, max: 400, slots: ['breakfast', 'snack'], lactose: true, prep: 0 },
  { id: 'sutyagsiz', name: 'Süt (yağsız)', kind: 'dairy', unit: 'ml', per: 200, kcal: 70, p: 7, c: 10, f: 0.3, step: 50, min: 150, max: 400, slots: ['breakfast', 'snack'], lactose: true, prep: 0 },
  { id: 'bademsutu', name: 'Badem sütü (şekersiz)', kind: 'dairy', unit: 'ml', per: 200, kcal: 30, p: 1, c: 1, f: 2.5, step: 50, min: 150, max: 400, slots: ['breakfast', 'snack'], nut: true, prep: 0 },
  { id: 'yulafsutu', name: 'Yulaf sütü', kind: 'dairy', unit: 'ml', per: 200, kcal: 90, p: 2, c: 13, f: 3, step: 50, min: 150, max: 400, slots: ['breakfast', 'snack'], gluten: true, prep: 0 },

  // --- Karbonhidrat (devam) ------------------------------------------------
  { id: 'esmerpirinc', name: 'Esmer pirinç (pişmiş)', kind: 'carb', unit: 'g', per: 100, kcal: 112, p: 2.6, c: 23, f: 0.9, step: 10, min: 50, max: 350, slots: ['main'], prep: 1 },
  { id: 'eriste', name: 'Erişte (pişmiş)', kind: 'carb', unit: 'g', per: 100, kcal: 140, p: 5, c: 27, f: 1.5, step: 10, min: 50, max: 300, slots: ['main'], gluten: true, prep: 1 },
  { id: 'sehriye', name: 'Arpa şehriye pilavı', kind: 'carb', unit: 'g', per: 100, kcal: 135, p: 4, c: 27, f: 1.2, step: 10, min: 50, max: 300, slots: ['main'], gluten: true, prep: 1 },
  { id: 'misirgevregi', name: 'Mısır gevreği (şekersiz)', kind: 'carb', unit: 'g', per: 30, kcal: 110, p: 2, c: 25, f: 0.5, step: 10, min: 20, max: 80, slots: ['breakfast', 'snack'], prep: 0 },
  { id: 'granola', name: 'Granola', kind: 'carb', unit: 'g', per: 40, kcal: 180, p: 4, c: 25, f: 7, step: 10, min: 20, max: 80, slots: ['breakfast', 'snack'], gluten: true, sweet: true, prep: 0 },
  { id: 'musli', name: 'Müsli (şekersiz)', kind: 'carb', unit: 'g', per: 40, kcal: 150, p: 4.5, c: 27, f: 2.5, step: 10, min: 20, max: 80, slots: ['breakfast'], gluten: true, prep: 0 },
  { id: 'tostekmek', name: 'Tam tahıllı tost ekmeği', kind: 'carb', unit: 'adet', per: 1, kcal: 75, p: 3, c: 13, f: 1, step: 1, min: 1, max: 4, slots: ['breakfast', 'main'], gluten: true, prep: 0 },
  { id: 'bazlama', name: 'Bazlama', kind: 'carb', unit: 'g', per: 100, kcal: 270, p: 8, c: 52, f: 3, step: 10, min: 30, max: 120, slots: ['breakfast'], gluten: true, prep: 0 },
  { id: 'yufka', name: 'Yufka', kind: 'carb', unit: 'g', per: 50, kcal: 150, p: 4.5, c: 30, f: 1, step: 10, min: 30, max: 100, slots: ['main'], gluten: true, prep: 0 },
  { id: 'patatespure', name: 'Patates püresi', kind: 'carb', unit: 'g', per: 100, kcal: 110, p: 2, c: 15, f: 4, step: 10, min: 80, max: 300, slots: ['main'], lactose: true, prep: 1 },
  { id: 'kestane', name: 'Kestane (haşlanmış)', kind: 'carb', unit: 'g', per: 100, kcal: 196, p: 2, c: 44, f: 1.3, step: 10, min: 50, max: 150, slots: ['snack'], sweet: true, prep: 2 },
  { id: 'bal', name: 'Bal', kind: 'carb', unit: 'g', per: 10, kcal: 30, p: 0, c: 8, f: 0, step: 5, min: 5, max: 30, slots: ['breakfast'], sweet: true, prep: 0 },
  { id: 'recel', name: 'Reçel', kind: 'carb', unit: 'g', per: 20, kcal: 50, p: 0, c: 13, f: 0, step: 10, min: 10, max: 40, slots: ['breakfast'], sweet: true, prep: 0 },
  { id: 'pekmez', name: 'Üzüm pekmezi', kind: 'carb', unit: 'g', per: 20, kcal: 60, p: 0.3, c: 15, f: 0, step: 10, min: 10, max: 40, slots: ['breakfast'], sweet: true, prep: 0 },

  // --- Yağ (devam) ---------------------------------------------------------
  { id: 'kaju', name: 'Kaju', kind: 'fat', unit: 'g', per: 10, kcal: 55, p: 1.8, c: 3, f: 4.4, step: 5, min: 10, max: 40, slots: ['snack'], nut: true, prep: 0 },
  { id: 'yerfistigi', name: 'Yer fıstığı', kind: 'fat', unit: 'g', per: 10, kcal: 57, p: 2.6, c: 1.6, f: 4.9, step: 5, min: 10, max: 40, slots: ['snack'], nut: true, prep: 0 },
  { id: 'aycekirdegi', name: 'Ay çekirdeği (iç)', kind: 'fat', unit: 'g', per: 10, kcal: 58, p: 2, c: 2, f: 5, step: 5, min: 10, max: 40, slots: ['snack'], prep: 0 },
  { id: 'kabakcekirdegi', name: 'Kabak çekirdeği (iç)', kind: 'fat', unit: 'g', per: 10, kcal: 55, p: 3, c: 1.5, f: 4.6, step: 5, min: 10, max: 40, slots: ['snack'], prep: 0 },
  { id: 'tereyagi', name: 'Tereyağı', kind: 'fat', unit: 'g', per: 10, kcal: 75, p: 0.1, c: 0.1, f: 8.3, step: 5, min: 5, max: 25, slots: ['breakfast', 'main'], lactose: true, prep: 0 },
  { id: 'kaymak', name: 'Kaymak', kind: 'fat', unit: 'g', per: 10, kcal: 60, p: 0.8, c: 0.5, f: 6.2, step: 5, min: 5, max: 30, slots: ['breakfast'], lactose: true, prep: 0 },
  { id: 'mayonez', name: 'Mayonez', kind: 'fat', unit: 'g', per: 10, kcal: 70, p: 0.1, c: 0.3, f: 7.5, step: 5, min: 5, max: 30, slots: ['main'], egg: true, prep: 0 },
  { id: 'yesilzeytin', name: 'Yeşil zeytin', kind: 'fat', unit: 'g', per: 10, kcal: 15, p: 0.1, c: 0.4, f: 1.5, step: 10, min: 10, max: 50, slots: ['breakfast'], prep: 0 },

  // --- Sebze (devam) -------------------------------------------------------
  { id: 'patlican', name: 'Közlenmiş patlıcan', kind: 'veg', unit: 'g', per: 100, kcal: 35, p: 1, c: 6, f: 0.5, step: 50, min: 100, max: 300, slots: ['main'], prep: 1 },
  { id: 'tazefasulye', name: 'Taze fasulye', kind: 'veg', unit: 'g', per: 100, kcal: 35, p: 2, c: 7, f: 0.2, step: 50, min: 100, max: 300, slots: ['main'], prep: 1 },
  { id: 'bamya', name: 'Bamya', kind: 'veg', unit: 'g', per: 100, kcal: 33, p: 1.9, c: 7, f: 0.2, step: 50, min: 100, max: 250, slots: ['main'], prep: 1 },
  { id: 'pirasa', name: 'Pırasa yemeği', kind: 'veg', unit: 'g', per: 100, kcal: 61, p: 1.5, c: 10, f: 2, step: 50, min: 100, max: 300, slots: ['main'], prep: 2 },
  { id: 'lahana', name: 'Lahana', kind: 'veg', unit: 'g', per: 100, kcal: 25, p: 1.3, c: 5.8, f: 0.1, step: 50, min: 100, max: 300, slots: ['main'], prep: 1 },
  { id: 'mantar', name: 'Mantar (sote)', kind: 'veg', unit: 'g', per: 100, kcal: 35, p: 3, c: 3, f: 1.5, step: 50, min: 100, max: 250, slots: ['main', 'breakfast'], prep: 1 },
  { id: 'roka', name: 'Roka', kind: 'veg', unit: 'g', per: 100, kcal: 25, p: 2.6, c: 3.7, f: 0.7, step: 50, min: 50, max: 200, slots: ['main'], prep: 0 },
  { id: 'marul', name: 'Marul', kind: 'veg', unit: 'g', per: 100, kcal: 15, p: 1.4, c: 2.9, f: 0.2, step: 50, min: 100, max: 300, slots: ['main'], prep: 0 },
  { id: 'havuc', name: 'Havuç', kind: 'veg', unit: 'g', per: 100, kcal: 41, p: 0.9, c: 10, f: 0.2, step: 50, min: 50, max: 250, slots: ['main', 'snack'], sweet: true, prep: 0 },
  { id: 'tursu', name: 'Turşu', kind: 'veg', unit: 'g', per: 100, kcal: 12, p: 0.5, c: 2.2, f: 0.1, step: 50, min: 50, max: 200, slots: ['main'], prep: 0 },
  { id: 'enginar', name: 'Zeytinyağlı enginar', kind: 'veg', unit: 'g', per: 100, kcal: 75, p: 2, c: 9, f: 4, step: 50, min: 100, max: 250, slots: ['main'], prep: 2 },
  { id: 'cacik', name: 'Cacık', kind: 'veg', unit: 'g', per: 200, kcal: 90, p: 4, c: 6, f: 5, step: 50, min: 150, max: 400, slots: ['main'], lactose: true, prep: 0 },
  { id: 'cobansalata', name: 'Çoban salata (zeytinyağlı)', kind: 'veg', unit: 'g', per: 200, kcal: 110, p: 2, c: 9, f: 7, step: 50, min: 150, max: 400, slots: ['main'], prep: 0 },
  { id: 'mercimekcorba', name: 'Mercimek çorbası', kind: 'veg', unit: 'ml', per: 250, kcal: 160, p: 7, c: 22, f: 5, step: 50, min: 200, max: 400, slots: ['main'], prep: 2 },
  { id: 'ezogelin', name: 'Ezogelin çorbası', kind: 'veg', unit: 'ml', per: 250, kcal: 150, p: 6, c: 24, f: 3.5, step: 50, min: 200, max: 400, slots: ['main'], prep: 2 },

  // --- Meyve (devam) -------------------------------------------------------
  { id: 'seftali', name: 'Şeftali', kind: 'fruit', unit: 'adet', per: 1, kcal: 60, p: 1.4, c: 14, f: 0.4, step: 1, min: 1, max: 3, slots: ['snack', 'breakfast'], sweet: true, prep: 0 },
  { id: 'kayisi', name: 'Kayısı', kind: 'fruit', unit: 'adet', per: 1, kcal: 17, p: 0.5, c: 4, f: 0.1, step: 1, min: 2, max: 8, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'erik', name: 'Erik', kind: 'fruit', unit: 'adet', per: 1, kcal: 30, p: 0.5, c: 8, f: 0.2, step: 1, min: 1, max: 5, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'nar', name: 'Nar', kind: 'fruit', unit: 'g', per: 100, kcal: 83, p: 1.7, c: 19, f: 1.2, step: 50, min: 100, max: 250, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'ananas', name: 'Ananas', kind: 'fruit', unit: 'g', per: 100, kcal: 50, p: 0.5, c: 13, f: 0.1, step: 50, min: 100, max: 250, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'mango', name: 'Mango', kind: 'fruit', unit: 'g', per: 100, kcal: 60, p: 0.8, c: 15, f: 0.4, step: 50, min: 100, max: 250, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'incir', name: 'İncir', kind: 'fruit', unit: 'adet', per: 1, kcal: 40, p: 0.4, c: 10, f: 0.2, step: 1, min: 1, max: 4, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'kiraz', name: 'Kiraz', kind: 'fruit', unit: 'g', per: 100, kcal: 63, p: 1, c: 16, f: 0.2, step: 50, min: 100, max: 250, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'mandalina', name: 'Mandalina', kind: 'fruit', unit: 'adet', per: 1, kcal: 45, p: 0.7, c: 11, f: 0.3, step: 1, min: 1, max: 4, slots: ['snack', 'breakfast'], sweet: true, prep: 0 },
  { id: 'greyfurt', name: 'Greyfurt (yarım)', kind: 'fruit', unit: 'adet', per: 1, kcal: 40, p: 0.8, c: 10, f: 0.1, step: 1, min: 1, max: 2, slots: ['snack', 'breakfast'], sweet: true, prep: 0 },
  { id: 'hurma', name: 'Kuru hurma', kind: 'fruit', unit: 'adet', per: 1, kcal: 66, p: 0.4, c: 18, f: 0.1, step: 1, min: 1, max: 5, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'kuruuzum', name: 'Kuru üzüm', kind: 'fruit', unit: 'g', per: 10, kcal: 30, p: 0.3, c: 8, f: 0, step: 10, min: 10, max: 40, slots: ['snack'], sweet: true, prep: 0 },

  // --- İçecekler -----------------------------------------------------------
  { id: 'icsu', name: 'Su', kind: 'drink', unit: 'ml', per: 250, kcal: 0, p: 0, c: 0, f: 0, step: 50, min: 100, max: 1000, slots: ['breakfast', 'snack', 'main'], prep: 0 },
  { id: 'sodasade', name: 'Maden suyu (sade)', kind: 'drink', unit: 'ml', per: 200, kcal: 0, p: 0, c: 0, f: 0, step: 50, min: 200, max: 600, slots: ['breakfast', 'snack', 'main'], prep: 0 },
  { id: 'sodameyveli', name: 'Meyveli soda', kind: 'drink', unit: 'ml', per: 200, kcal: 40, p: 0, c: 10, f: 0, step: 50, min: 200, max: 600, slots: ['snack', 'main'], sweet: true, prep: 0 },
  { id: 'kola', name: 'Kola', kind: 'drink', unit: 'ml', per: 330, kcal: 139, p: 0, c: 35, f: 0, step: 50, min: 200, max: 1000, slots: ['snack', 'main'], sweet: true, prep: 0 },
  { id: 'kolazero', name: 'Kola (şekersiz)', kind: 'drink', unit: 'ml', per: 330, kcal: 1, p: 0, c: 0, f: 0, step: 50, min: 200, max: 1000, slots: ['snack', 'main'], prep: 0 },
  { id: 'gazoz', name: 'Gazoz', kind: 'drink', unit: 'ml', per: 330, kcal: 130, p: 0, c: 32, f: 0, step: 50, min: 200, max: 1000, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'icelatte', name: 'Ice latte (yarım yağlı süt)', kind: 'drink', unit: 'ml', per: 300, kcal: 120, p: 8, c: 12, f: 4.5, step: 50, min: 200, max: 500, slots: ['breakfast', 'snack'], lactose: true, prep: 0 },
  { id: 'iceamericano', name: 'Ice americano', kind: 'drink', unit: 'ml', per: 300, kcal: 5, p: 0.3, c: 1, f: 0, step: 50, min: 200, max: 500, slots: ['breakfast', 'snack'], prep: 0 },
  { id: 'latte', name: 'Latte (tam yağlı süt)', kind: 'drink', unit: 'ml', per: 330, kcal: 190, p: 10, c: 15, f: 10, step: 50, min: 200, max: 500, slots: ['breakfast', 'snack'], lactose: true, prep: 0 },
  { id: 'cappuccino', name: 'Cappuccino', kind: 'drink', unit: 'ml', per: 180, kcal: 110, p: 6, c: 9, f: 6, step: 30, min: 150, max: 400, slots: ['breakfast', 'snack'], lactose: true, prep: 0 },
  { id: 'filtrekahve', name: 'Filtre kahve (sade)', kind: 'drink', unit: 'ml', per: 250, kcal: 5, p: 0.3, c: 1, f: 0, step: 50, min: 150, max: 500, slots: ['breakfast', 'snack'], prep: 0 },
  { id: 'turkkahve', name: 'Türk kahvesi (sade)', kind: 'drink', unit: 'ml', per: 70, kcal: 5, p: 0.2, c: 1, f: 0, step: 10, min: 70, max: 140, slots: ['snack'], prep: 1 },
  { id: 'turkkahveorta', name: 'Türk kahvesi (orta şekerli)', kind: 'drink', unit: 'ml', per: 70, kcal: 25, p: 0.2, c: 6, f: 0, step: 10, min: 70, max: 140, slots: ['snack'], sweet: true, prep: 1 },
  { id: 'cay', name: 'Çay (sade)', kind: 'drink', unit: 'ml', per: 200, kcal: 2, p: 0, c: 0.3, f: 0, step: 50, min: 100, max: 600, slots: ['breakfast', 'snack', 'main'], prep: 0 },
  { id: 'caysekerli', name: 'Çay (1 şeker)', kind: 'drink', unit: 'ml', per: 200, kcal: 22, p: 0, c: 5, f: 0, step: 50, min: 100, max: 600, slots: ['breakfast', 'snack'], sweet: true, prep: 0 },
  { id: 'yesilcay', name: 'Yeşil çay', kind: 'drink', unit: 'ml', per: 200, kcal: 1, p: 0, c: 0, f: 0, step: 50, min: 100, max: 600, slots: ['breakfast', 'snack'], prep: 0 },
  { id: 'bitkicay', name: 'Bitki çayı', kind: 'drink', unit: 'ml', per: 200, kcal: 2, p: 0, c: 0.4, f: 0, step: 50, min: 100, max: 600, slots: ['snack'], prep: 0 },
  { id: 'limonata', name: 'Limonata (ev yapımı)', kind: 'drink', unit: 'ml', per: 250, kcal: 110, p: 0.2, c: 27, f: 0, step: 50, min: 200, max: 500, slots: ['snack'], sweet: true, prep: 1 },
  { id: 'portakalsuyu', name: 'Portakal suyu', kind: 'drink', unit: 'ml', per: 250, kcal: 110, p: 1.7, c: 26, f: 0.2, step: 50, min: 150, max: 500, slots: ['breakfast', 'snack'], sweet: true, prep: 0 },
  { id: 'visnesuyu', name: 'Vişne suyu', kind: 'drink', unit: 'ml', per: 200, kcal: 90, p: 0.5, c: 22, f: 0, step: 50, min: 150, max: 400, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'smoothie', name: 'Smoothie (muzlu, sütlü)', kind: 'drink', unit: 'ml', per: 300, kcal: 220, p: 8, c: 38, f: 4, step: 50, min: 200, max: 500, slots: ['breakfast', 'snack'], lactose: true, sweet: true, prep: 1 },
  { id: 'proteinshake', name: 'Protein shake (suyla)', kind: 'drink', unit: 'ml', per: 300, kcal: 125, p: 24, c: 3, f: 1.5, step: 50, min: 250, max: 500, slots: ['snack', 'breakfast'], lactose: true, prep: 0 },
  { id: 'enerjiicecegi', name: 'Enerji içeceği', kind: 'drink', unit: 'ml', per: 250, kcal: 110, p: 0, c: 28, f: 0, step: 50, min: 250, max: 500, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'enerjizero', name: 'Enerji içeceği (şekersiz)', kind: 'drink', unit: 'ml', per: 250, kcal: 10, p: 0, c: 2, f: 0, step: 50, min: 250, max: 500, slots: ['snack'], prep: 0 },
  { id: 'salgam', name: 'Şalgam suyu', kind: 'drink', unit: 'ml', per: 200, kcal: 20, p: 0.5, c: 4, f: 0, step: 50, min: 200, max: 400, slots: ['main'], prep: 0 },
  { id: 'sicakcikolata', name: 'Sıcak çikolata', kind: 'drink', unit: 'ml', per: 250, kcal: 190, p: 6, c: 30, f: 6, step: 50, min: 200, max: 400, slots: ['snack'], lactose: true, sweet: true, prep: 0 },
  { id: 'bira', name: 'Bira', kind: 'drink', unit: 'ml', per: 330, kcal: 140, p: 1.6, c: 11, f: 0, step: 50, min: 200, max: 1000, slots: ['main'], gluten: true, prep: 0 },
  { id: 'sarap', name: 'Şarap (kırmızı)', kind: 'drink', unit: 'ml', per: 150, kcal: 125, p: 0.1, c: 4, f: 0, step: 50, min: 100, max: 500, slots: ['main'], prep: 0 },
  { id: 'raki', name: 'Rakı', kind: 'drink', unit: 'ml', per: 50, kcal: 110, p: 0, c: 0, f: 0, step: 10, min: 30, max: 200, slots: ['main'], prep: 0 },

  // --- Dışarıda yenenler ---------------------------------------------------
  { id: 'tavukdurum', name: 'Tavuk döner dürüm', kind: 'treat', unit: 'adet', per: 1, kcal: 450, p: 25, c: 45, f: 18, step: 1, min: 1, max: 2, slots: ['main'], meat: true, gluten: true, prep: 0 },
  { id: 'etdoner', name: 'Et döner (porsiyon)', kind: 'treat', unit: 'g', per: 150, kcal: 400, p: 28, c: 2, f: 30, step: 10, min: 100, max: 300, slots: ['main'], meat: true, red: true, prep: 0 },
  { id: 'lahmacun', name: 'Lahmacun', kind: 'treat', unit: 'adet', per: 1, kcal: 300, p: 13, c: 40, f: 9, step: 1, min: 1, max: 3, slots: ['main'], meat: true, red: true, gluten: true, prep: 0, only: ['tr'] },
  { id: 'kiymalipide', name: 'Kıymalı pide', kind: 'treat', unit: 'adet', per: 1, kcal: 600, p: 25, c: 70, f: 22, step: 1, min: 1, max: 2, slots: ['main'], meat: true, red: true, gluten: true, prep: 0 },
  { id: 'pizzadilim', name: 'Karışık pizza (dilim)', kind: 'treat', unit: 'adet', per: 1, kcal: 285, p: 12, c: 36, f: 10, step: 1, min: 1, max: 4, slots: ['main'], gluten: true, lactose: true, prep: 0 },
  { id: 'hamburger', name: 'Hamburger', kind: 'treat', unit: 'adet', per: 1, kcal: 500, p: 25, c: 40, f: 25, step: 1, min: 1, max: 2, slots: ['main'], meat: true, red: true, gluten: true, prep: 0 },
  { id: 'patateskizartma', name: 'Patates kızartması (orta)', kind: 'treat', unit: 'g', per: 120, kcal: 380, p: 4, c: 48, f: 19, step: 10, min: 60, max: 250, slots: ['main'], prep: 0 },
  { id: 'kasarlitost', name: 'Kaşarlı tost', kind: 'treat', unit: 'adet', per: 1, kcal: 350, p: 15, c: 35, f: 16, step: 1, min: 1, max: 2, slots: ['breakfast', 'main'], gluten: true, lactose: true, prep: 1 },
  { id: 'simit', name: 'Simit', kind: 'treat', unit: 'adet', per: 1, kcal: 270, p: 8, c: 50, f: 4, step: 1, min: 1, max: 2, slots: ['breakfast', 'snack'], gluten: true, prep: 0 },
  { id: 'pogaca', name: 'Peynirli poğaça', kind: 'treat', unit: 'adet', per: 1, kcal: 280, p: 7, c: 32, f: 13, step: 1, min: 1, max: 3, slots: ['breakfast', 'snack'], gluten: true, lactose: true, prep: 0 },
  { id: 'acma', name: 'Açma', kind: 'treat', unit: 'adet', per: 1, kcal: 260, p: 6, c: 36, f: 10, step: 1, min: 1, max: 3, slots: ['breakfast', 'snack'], gluten: true, prep: 0 },
  { id: 'suboregi', name: 'Su böreği', kind: 'treat', unit: 'g', per: 100, kcal: 280, p: 8, c: 30, f: 14, step: 10, min: 80, max: 250, slots: ['breakfast', 'main'], gluten: true, lactose: true, egg: true, prep: 0 },
  { id: 'manti', name: 'Mantı (porsiyon)', kind: 'treat', unit: 'g', per: 250, kcal: 480, p: 20, c: 55, f: 20, step: 10, min: 150, max: 400, slots: ['main'], meat: true, red: true, gluten: true, lactose: true, prep: 0 },
  { id: 'cigkofte', name: 'Çiğ köfte dürüm', kind: 'treat', unit: 'adet', per: 1, kcal: 350, p: 8, c: 60, f: 8, step: 1, min: 1, max: 2, slots: ['main', 'snack'], gluten: true, prep: 0 },
  { id: 'kumpir', name: 'Kumpir', kind: 'treat', unit: 'adet', per: 1, kcal: 700, p: 15, c: 85, f: 32, step: 1, min: 1, max: 1, slots: ['main'], lactose: true, prep: 0 },
  { id: 'menemen', name: 'Menemen (porsiyon)', kind: 'treat', unit: 'g', per: 250, kcal: 280, p: 14, c: 8, f: 21, step: 10, min: 150, max: 400, slots: ['breakfast'], egg: true, prep: 1, only: ['tr'] },
  { id: 'sucukluyumurta', name: 'Sucuklu yumurta', kind: 'treat', unit: 'g', per: 200, kcal: 420, p: 22, c: 3, f: 35, step: 10, min: 120, max: 300, slots: ['breakfast'], egg: true, meat: true, red: true, prep: 1 },
  { id: 'waffle', name: 'Waffle (meyveli)', kind: 'treat', unit: 'adet', per: 1, kcal: 550, p: 8, c: 70, f: 26, step: 1, min: 1, max: 1, slots: ['snack'], gluten: true, sweet: true, prep: 0 },
  { id: 'dondurma', name: 'Dondurma (2 top)', kind: 'treat', unit: 'adet', per: 1, kcal: 200, p: 4, c: 25, f: 10, step: 1, min: 1, max: 3, slots: ['snack'], lactose: true, sweet: true, prep: 0 },
  { id: 'baklava', name: 'Baklava (1 dilim)', kind: 'treat', unit: 'adet', per: 1, kcal: 180, p: 3, c: 22, f: 9, step: 1, min: 1, max: 4, slots: ['snack'], gluten: true, nut: true, sweet: true, prep: 0 },
  { id: 'sutlac', name: 'Sütlaç (1 kase)', kind: 'treat', unit: 'adet', per: 1, kcal: 250, p: 7, c: 42, f: 6, step: 1, min: 1, max: 2, slots: ['snack'], lactose: true, sweet: true, prep: 0 },
  { id: 'kunefe', name: 'Künefe (porsiyon)', kind: 'treat', unit: 'adet', per: 1, kcal: 500, p: 12, c: 55, f: 25, step: 1, min: 1, max: 1, slots: ['snack'], gluten: true, lactose: true, sweet: true, prep: 0 },
  { id: 'tiramisu', name: 'Tiramisu (porsiyon)', kind: 'treat', unit: 'adet', per: 1, kcal: 350, p: 6, c: 38, f: 19, step: 1, min: 1, max: 1, slots: ['snack'], gluten: true, lactose: true, sweet: true, prep: 0 },
  { id: 'cheesecake', name: 'Cheesecake (dilim)', kind: 'treat', unit: 'adet', per: 1, kcal: 400, p: 7, c: 38, f: 25, step: 1, min: 1, max: 1, slots: ['snack'], gluten: true, lactose: true, sweet: true, prep: 0 },
  { id: 'brownie', name: 'Brownie', kind: 'treat', unit: 'adet', per: 1, kcal: 250, p: 3, c: 32, f: 13, step: 1, min: 1, max: 2, slots: ['snack'], gluten: true, sweet: true, prep: 0 },
  { id: 'kurabiye', name: 'Kurabiye', kind: 'treat', unit: 'adet', per: 1, kcal: 60, p: 0.8, c: 8, f: 3, step: 1, min: 1, max: 6, slots: ['snack'], gluten: true, sweet: true, prep: 0 },
  { id: 'bittercikolata', name: 'Bitter çikolata', kind: 'treat', unit: 'g', per: 10, kcal: 55, p: 0.8, c: 4.5, f: 3.5, step: 5, min: 10, max: 50, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'sutlucikolata', name: 'Sütlü çikolata', kind: 'treat', unit: 'g', per: 10, kcal: 55, p: 0.8, c: 6, f: 3, step: 5, min: 10, max: 50, slots: ['snack'], lactose: true, sweet: true, prep: 0 },
  { id: 'proteinbar', name: 'Protein bar', kind: 'treat', unit: 'adet', per: 1, kcal: 200, p: 20, c: 20, f: 6, step: 1, min: 1, max: 2, slots: ['snack'], lactose: true, sweet: true, prep: 0 },
  { id: 'cips', name: 'Patates cipsi', kind: 'treat', unit: 'g', per: 30, kcal: 160, p: 2, c: 15, f: 10, step: 10, min: 20, max: 100, slots: ['snack'], prep: 0 },
  { id: 'popcorn', name: 'Patlamış mısır (yağsız)', kind: 'treat', unit: 'g', per: 30, kcal: 110, p: 3, c: 22, f: 1.3, step: 10, min: 20, max: 80, slots: ['snack'], prep: 1 },
  { id: 'jelibon', name: 'Jelibon', kind: 'treat', unit: 'g', per: 30, kcal: 100, p: 1, c: 25, f: 0, step: 10, min: 20, max: 80, slots: ['snack'], sweet: true, prep: 0 },
  { id: 'helva', name: 'Tahin helvası', kind: 'treat', unit: 'g', per: 30, kcal: 160, p: 4, c: 15, f: 9, step: 10, min: 20, max: 80, slots: ['snack'], nut: true, sweet: true, prep: 0 },
  { id: 'lokum', name: 'Lokum', kind: 'treat', unit: 'adet', per: 1, kcal: 50, p: 0.1, c: 12, f: 0.1, step: 1, min: 1, max: 6, slots: ['snack'], sweet: true, prep: 0 },

  // --- Serbest / katkılar --------------------------------------------------
  { id: 'limon', name: 'Limon suyu', kind: 'free', unit: 'ml', per: 10, kcal: 2, p: 0, c: 0.7, f: 0, step: 5, min: 5, max: 50, slots: ['breakfast', 'snack', 'main'], prep: 0 },
  { id: 'sirke', name: 'Sirke', kind: 'free', unit: 'ml', per: 10, kcal: 2, p: 0, c: 0.1, f: 0, step: 5, min: 5, max: 30, slots: ['main'], prep: 0 },
  { id: 'hardal', name: 'Hardal', kind: 'free', unit: 'g', per: 10, kcal: 7, p: 0.4, c: 0.6, f: 0.4, step: 5, min: 5, max: 30, slots: ['main'], prep: 0 },
  { id: 'ketcap', name: 'Ketçap', kind: 'free', unit: 'g', per: 10, kcal: 20, p: 0.1, c: 5, f: 0, step: 5, min: 5, max: 40, slots: ['main'], sweet: true, prep: 0 },
  { id: 'salca', name: 'Domates salçası', kind: 'free', unit: 'g', per: 10, kcal: 8, p: 0.4, c: 1.7, f: 0.1, step: 5, min: 5, max: 40, slots: ['main'], prep: 0 },
  { id: 'baharat', name: 'Baharat / yeşillik', kind: 'free', unit: 'g', per: 5, kcal: 3, p: 0.1, c: 0.5, f: 0.1, step: 5, min: 5, max: 20, slots: ['breakfast', 'main'], prep: 0 },
  { id: 'tatlandirici', name: 'Tatlandırıcı', kind: 'free', unit: 'adet', per: 1, kcal: 0, p: 0, c: 0, f: 0, step: 1, min: 1, max: 6, slots: ['breakfast', 'snack', 'main'], sweet: true, prep: 0 },
];

/** Yalnızca belirli dillerde görünen besinler. `only` dışındaki dillerde listelenmez. */
const LOCAL_FOODS: FoodDef[] = [
  { id: 'yuvarlama', name: 'Yuvarlama', kind: 'protein', unit: 'g', per: 100, kcal: 110, p: 6, c: 13, f: 3.5, step: 50, min: 50, max: 300, slots: ['main'], meat: true, prep: 1, only: ['tr'] },
  { id: 'mercimek_kofte', name: 'Mercimek köftesi', kind: 'protein', unit: 'g', per: 100, kcal: 160, p: 6, c: 25, f: 4, step: 50, min: 50, max: 300, slots: ['main', 'snack'], gluten: true, prep: 1, only: ['tr'] },
  { id: 'pide_kiymali', name: 'Kıymalı pide', kind: 'carb', unit: 'g', per: 100, kcal: 240, p: 10, c: 35, f: 7, step: 50, min: 50, max: 300, slots: ['main'], gluten: true, meat: true, prep: 1, only: ['tr'] },
  { id: 'bulgur_pilavi', name: 'Bulgur pilavı', kind: 'carb', unit: 'g', per: 100, kcal: 130, p: 3, c: 25, f: 2, step: 50, min: 50, max: 300, slots: ['main'], gluten: true, prep: 0, only: ['tr'] },
  { id: 'paella', name: 'Paella valenciana', kind: 'carb', unit: 'g', per: 100, kcal: 150, p: 6, c: 20, f: 5, step: 50, min: 50, max: 300, slots: ['main'], prep: 1, only: ['es'] },
  { id: 'gazpacho', name: 'Gazpacho', kind: 'veg', unit: 'ml', per: 100, kcal: 30, p: 1, c: 4, f: 1.5, step: 50, min: 50, max: 300, slots: ['main'], prep: 0, only: ['es'] },
  { id: 'tortilla_espanola', name: 'Tortilla española', kind: 'protein', unit: 'g', per: 100, kcal: 170, p: 9, c: 9, f: 11, step: 50, min: 50, max: 300, slots: ['breakfast', 'main'], egg: true, prep: 1, only: ['es'] },
  { id: 'jamon_serrano', name: 'Jamón serrano', kind: 'protein', unit: 'g', per: 100, kcal: 240, p: 30, c: 0, f: 14, step: 50, min: 50, max: 300, slots: ['breakfast', 'snack'], meat: true, prep: 0, only: ['es'] },
  { id: 'brezel', name: 'Brezel', kind: 'carb', unit: 'g', per: 100, kcal: 300, p: 9, c: 58, f: 3, step: 50, min: 50, max: 300, slots: ['breakfast', 'snack'], gluten: true, prep: 0, only: ['de'] },
  { id: 'quark', name: 'Magerquark', kind: 'dairy', unit: 'g', per: 100, kcal: 70, p: 12, c: 4, f: 0.2, step: 50, min: 50, max: 300, slots: ['breakfast', 'main'], lactose: true, prep: 0, only: ['de'] },
  { id: 'sauerkraut', name: 'Sauerkraut', kind: 'veg', unit: 'g', per: 100, kcal: 20, p: 1, c: 4, f: 0.2, step: 50, min: 50, max: 300, slots: ['main'], prep: 0, only: ['de'] },
  { id: 'bratwurst', name: 'Bratwurst', kind: 'protein', unit: 'g', per: 100, kcal: 300, p: 14, c: 2, f: 27, step: 50, min: 50, max: 300, slots: ['main'], meat: true, red: true, prep: 1, only: ['de'] },
  { id: 'kartoffelsalat', name: 'Kartoffelsalat', kind: 'carb', unit: 'g', per: 100, kcal: 120, p: 2, c: 14, f: 6, step: 50, min: 50, max: 300, slots: ['main'], prep: 0, only: ['de'] },
  { id: 'falafel', name: 'Falafel', kind: 'carb', unit: 'g', per: 100, kcal: 330, p: 13, c: 31, f: 18, step: 50, min: 50, max: 300, slots: ['main', 'snack'], gluten: true, prep: 1, only: ['ar'] },
  { id: 'tabbule', name: 'Tabbule', kind: 'veg', unit: 'g', per: 100, kcal: 85, p: 2, c: 12, f: 3.5, step: 50, min: 50, max: 300, slots: ['main'], gluten: true, prep: 0, only: ['ar'] },
  { id: 'ful_medames', name: 'Ful medames', kind: 'protein', unit: 'g', per: 100, kcal: 110, p: 7, c: 17, f: 0.5, step: 50, min: 50, max: 300, slots: ['breakfast', 'main'], prep: 1, only: ['ar'] },
  { id: 'jiaozi', name: '饺子（猪肉白菜）', kind: 'carb', unit: 'g', per: 100, kcal: 200, p: 8, c: 25, f: 7, step: 50, min: 50, max: 300, slots: ['main'], meat: true, gluten: true, prep: 1, only: ['zh'] },
  { id: 'chaofan', name: '扬州炒饭', kind: 'carb', unit: 'g', per: 100, kcal: 165, p: 4.5, c: 25, f: 5.5, step: 50, min: 50, max: 300, slots: ['main'], egg: true, prep: 1, only: ['zh'] },
  { id: 'mapo_doufu', name: '麻婆豆腐', kind: 'protein', unit: 'g', per: 100, kcal: 110, p: 7, c: 4, f: 8, step: 50, min: 50, max: 300, slots: ['main'], prep: 1, only: ['zh'] },
  { id: 'doujiang', name: '豆浆', kind: 'drink', unit: 'ml', per: 100, kcal: 31, p: 3, c: 1.5, f: 1.6, step: 50, min: 50, max: 300, slots: ['breakfast'], prep: 0, only: ['zh'] },
  { id: 'natto', name: '納豆', kind: 'protein', unit: 'g', per: 100, kcal: 200, p: 17, c: 12, f: 10, step: 50, min: 50, max: 300, slots: ['breakfast', 'main'], prep: 0, only: ['ja'] },
  { id: 'miso_shiru', name: '味噌汁', kind: 'veg', unit: 'ml', per: 100, kcal: 40, p: 3, c: 4, f: 1.5, step: 50, min: 50, max: 300, slots: ['breakfast', 'main'], prep: 0, only: ['ja'] },
  { id: 'onigiri_sake', name: 'おにぎり（鮭）', kind: 'carb', unit: 'g', per: 100, kcal: 170, p: 4, c: 36, f: 1, step: 50, min: 50, max: 300, slots: ['breakfast', 'snack'], fish: true, prep: 0, only: ['ja'] },
  { id: 'shiozake', name: '鮭の塩焼き', kind: 'protein', unit: 'g', per: 100, kcal: 200, p: 22, c: 0, f: 12, step: 50, min: 50, max: 300, slots: ['main'], fish: true, prep: 1, only: ['ja'] },
  { id: 'oatmeal', name: 'Oatmeal (cooked)', kind: 'carb', unit: 'g', per: 100, kcal: 70, p: 2.5, c: 12, f: 1.4, step: 50, min: 50, max: 300, slots: ['breakfast'], prep: 1, only: ['en'] },
  { id: 'bagel', name: 'Bagel', kind: 'carb', unit: 'g', per: 100, kcal: 245, p: 9, c: 49, f: 1.5, step: 50, min: 50, max: 300, slots: ['breakfast', 'snack'], gluten: true, prep: 0, only: ['en'] },
  { id: 'pancakes', name: 'Pancakes', kind: 'carb', unit: 'g', per: 100, kcal: 225, p: 6, c: 30, f: 9, step: 50, min: 50, max: 300, slots: ['breakfast'], gluten: true, egg: true, prep: 1, only: ['en'] },
  { id: 'burrito_bowl', name: 'Chicken burrito bowl', kind: 'carb', unit: 'g', per: 100, kcal: 140, p: 9, c: 16, f: 4.5, step: 50, min: 50, max: 300, slots: ['main'], meat: true, prep: 1, only: ['en'] },
  { id: 'greek_yogurt', name: 'Greek yogurt (plain)', kind: 'dairy', unit: 'g', per: 100, kcal: 60, p: 10, c: 4, f: 0.4, step: 50, min: 50, max: 300, slots: ['breakfast', 'snack'], lactose: true, prep: 0, only: ['en'] },
  { id: 'peanut_butter', name: 'Peanut butter', kind: 'fat', unit: 'g', per: 100, kcal: 590, p: 25, c: 20, f: 50, step: 50, min: 50, max: 300, slots: ['breakfast', 'snack'], nut: true, prep: 0, only: ['en'] },
];

export const FOODS: FoodDef[] = [...BASE_FOODS, ...LOCAL_FOODS, ...USDA_FOODS, ...MEAT_FOODS];

export type Restriction =
  | 'vegetarian'
  | 'vegan'
  | 'noRedMeat'
  | 'noFish'
  | 'lactoseFree'
  | 'glutenFree'
  | 'nutFree';

/**
 * Etiketli seçenek listesi. `label` ve `hint` okundukları anda geçerli dilde
 * çevrilir (getter) — modül yüklenirken sabitlenmez, dil değişince güncel kalır.
 */
function labeled<K extends string>(prefix: string, keys: K[]): { key: K; label: string; hint: string }[] {
  return keys.map((key) => ({
    key,
    get label() {
      return t(`${prefix}.${key}`);
    },
    get hint() {
      return t(`${prefix}.${key}.hint`);
    },
  }));
}

export const RESTRICTIONS: { key: Restriction; label: string; hint: string }[] = labeled(
  'dietData.restriction',
  ['vegetarian', 'vegan', 'noRedMeat', 'noFish', 'lactoseFree', 'glutenFree', 'nutFree']
);

/** Menü üretirken kullanılacak ek tercihler. */
export type DietStyle = 'balanced' | 'highProtein' | 'lowCarb' | 'mediterranean';

export const DIET_STYLES: { key: DietStyle; label: string; hint: string }[] = labeled(
  'dietData.style',
  ['balanced', 'highProtein', 'lowCarb', 'mediterranean']
);

export function allowed(food: FoodDef, restrictions: Restriction[]): boolean {
  if (restrictions.includes('vegan') && (food.meat || food.fish || food.egg || food.lactose)) return false;
  if (restrictions.includes('vegetarian') && (food.meat || food.fish)) return false;
  if (restrictions.includes('noRedMeat') && food.red) return false;
  if (restrictions.includes('noFish') && food.fish) return false;
  if (restrictions.includes('lactoseFree') && food.lactose) return false;
  if (restrictions.includes('glutenFree') && food.gluten) return false;
  if (restrictions.includes('nutFree') && food.nut) return false;
  return true;
}

/** Besin türünün geçerli dildeki adı ("Karbonhidrat" / "Carbs"). */
export function kindLabel(kind: FoodKind): string {
  return t(`dietData.kind.${kind}`);
}

/** Hazırlık süresinin geçerli dildeki kısa adı ("15 dk" / "15 min"). */
export function prepLabel(prep: 0 | 1 | 2): string {
  return t(`dietData.prep.${prep}`);
}

/**
 * Eski kullanım `KIND_LABELS[k]` / `PREP_LABELS[p]` bozulmasın diye nesne
 * hâlinde de veriliyor; değerler okunduğu anda çevrilir (getter).
 */
export const KIND_LABELS = {} as Record<FoodKind, string>;
for (const k of KIND_ORDER) {
  Object.defineProperty(KIND_LABELS, k, { enumerable: true, get: () => kindLabel(k) });
}

export const PREP_LABELS = {} as Record<0 | 1 | 2, string>;
for (const p of [0, 1, 2] as const) {
  Object.defineProperty(PREP_LABELS, p, { enumerable: true, get: () => prepLabel(p) });
}

/** "Pratik olsun" seçildiğinde kalan besinler. */
export function isQuick(food: FoodDef): boolean {
  return food.prep <= 1;
}

/** Geçerli dilde görünen besinler: `only` alanı bu dili içermeyenler gizlenir. */
export function visibleFoods(): FoodDef[] {
  const lang = getLang();
  return FOODS.filter((f) => !f.only || f.only.includes(lang));
}

export function foodById(id: string): FoodDef | undefined {
  return FOODS.find((f) => f.id === id);
}

/* ------------------------------------------------------------------ */
/* Gösterim — kayıtta Türkçe ad, ekranda geçerli dil                    */
/* ------------------------------------------------------------------ */

const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr-TR');

let byName: Map<string, FoodDef> | null = null;

/** Türkçe havuz adından besini bulur (büyük/küçük harf ve boşluk duyarsız). */
export function poolFoodByName(name: string): FoodDef | undefined {
  if (!byName) byName = new Map(FOODS.map((f) => [norm(f.name), f]));
  return byName.get(norm(name));
}

/**
 * Besin adını geçerli dilde döndürür.
 *
 * `FoodDef` ya da saklanan Türkçe havuz adı ("Tavuk göğsü (ızgara)") alır.
 * Havuzda olmayan ad (kullanıcının kendi yazdığı besin) olduğu gibi döner.
 * Türkçede her zaman havuzdaki adı döndürür.
 */
export function foodName(food: FoodDef | string): string {
  // Hızlı kalori satırı (quickLog.ts → QUICK_ADD_NAME) kayıtta Türkçe kalır
  if (food === 'Hızlı ekleme') return getLang() === 'tr' ? food : t('rev.quickName');
  const def = typeof food === 'string' ? poolFoodByName(food) : food;
  if (!def) return typeof food === 'string' ? food : '';
  if (getLang() === 'tr') return def.name;
  const key = `dietData.food.${def.id}`;
  return hasKey(key) ? t(key) : def.name;
}

/** Ölçü biriminin gösterimi: "adet" çevrilir, g / ml aynı kalır. */
export function unitLabel(unit: string): string {
  return unit.toLowerCase() === 'adet' ? t('dietData.unit.adet') : unit;
}

/**
 * Öğün satırını geçerli dilde gösterir:
 * "Tavuk göğsü (ızgara) 170 g" → "Chicken breast (grilled) 170 g",
 * "Yumurta 2 adet" → "Egg 2 pc". Miktarsız ya da havuzda olmayan satır
 * (kullanıcı metni) olduğu gibi kalır. Kayda yazılan ad değişmez.
 */
export function foodLine(line: string): string {
  if (getLang() === 'tr') return line;
  const p = parsePortion(line);
  if (!p) return foodName(line);
  const base = foodName(p.base);
  return `${base} ${formatNumber(p.amount, 1)} ${unitLabel(p.unit)}`;
}

/**
 * Besin seçicideki arama kutusu için. Türkçe havuz adında, geçerli dildeki
 * adında, günlük dildeki karşılıklarında (`foodAliases.ts`) ve tür adında
 * arar. Türkçe karakter yazılmasa da ("tavuk gogsu") ve bir harf kaçsa da
 * bulur; sonuçlar eşleşme gücüne göre sıralanır.
 */
export function searchFoods(query: string, kind?: FoodKind, slot?: Slot): FoodDef[] {
  const pool = visibleFoods().filter((f) => {
    if (kind && f.kind !== kind) return false;
    if (slot && !f.slots.includes(slot)) return false;
    return true;
  });
  if (!query.trim()) return pool;
  return pool
    .map((f) => ({
      f,
      score: Math.max(
        matchScore(query, [f.name, foodName(f), ...aliasesOf(f.id)]),
        // Tür adı ("meyve", "içecek") yalnızca zayıf bir ipucu
        Math.min(5, matchScore(query, [kindLabel(f.kind)]))
      ),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.f);
}

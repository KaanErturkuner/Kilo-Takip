// Bu dosya scripts/et-havuz-uret.mjs ile üretildi; elle düzenlemeyin. Değerler USDA
// FoodData Central (SR Legacy, kamu malı), 100 g başına. Kesim adları en yakın Türkçe
// karşılıktır; knowledge/beslenme.md onayını bekliyor.
import type { FoodDef } from './foods';

export const MEAT_FOODS: FoodDef[] = [
  // USDA 171791: Beef, ground, 95% lean meat / 5% fat, patty, cooked, broiled
  { id: 'et_kiyma5', name: 'Dana kıyma, yağsız %5 (pişmiş)', kind: 'protein', unit: 'g', per: 100, kcal: 174, p: 26.3, c: 0, f: 6.8, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 174031: Beef, ground, 90% lean meat / 10% fat, patty, cooked, broiled
  { id: 'et_kiyma10', name: 'Dana kıyma, az yağlı %10 (pişmiş)', kind: 'protein', unit: 'g', per: 100, kcal: 217, p: 26.1, c: 0, f: 11.8, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 174032: Beef, ground, 85% lean meat / 15% fat, patty, cooked, broiled
  { id: 'et_kiyma15', name: 'Dana kıyma, orta yağlı %15 (pişmiş)', kind: 'protein', unit: 'g', per: 100, kcal: 250, p: 25.9, c: 0, f: 15.4, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 171797: Beef, ground, 80% lean meat / 20% fat, patty, cooked, broiled
  { id: 'et_kiyma20', name: 'Dana kıyma, yağlı %20 (pişmiş)', kind: 'protein', unit: 'g', per: 100, kcal: 270, p: 25.8, c: 0, f: 17.8, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 168651: Beef, ground, 70% lean meat / 30% fat, patty, cooked, broiled
  { id: 'et_kiyma30', name: 'Dana kıyma, tam yağlı %30 (pişmiş)', kind: 'protein', unit: 'g', per: 100, kcal: 277, p: 25.4, c: 0, f: 18.7, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 171790: Beef, ground, 95% lean meat / 5% fat, raw
  { id: 'et_kiyma5c', name: 'Çiğ dana kıyma, yağsız %5', kind: 'protein', unit: 'g', per: 100, kcal: 137, p: 21.4, c: 0, f: 5, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 174030: Beef, ground, 90% lean meat / 10% fat, raw
  { id: 'et_kiyma10c', name: 'Çiğ dana kıyma, az yağlı %10', kind: 'protein', unit: 'g', per: 100, kcal: 176, p: 20, c: 0, f: 10, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 171796: Beef, ground, 85% lean meat / 15% fat, raw (Includes foods for USDA's Food Distribution Program)
  { id: 'et_kiyma15c', name: 'Çiğ dana kıyma, orta yağlı %15', kind: 'protein', unit: 'g', per: 100, kcal: 215, p: 18.6, c: 0, f: 15, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 174036: Beef, ground, 80% lean meat / 20% fat, raw
  { id: 'et_kiyma20c', name: 'Çiğ dana kıyma, yağlı %20', kind: 'protein', unit: 'g', per: 100, kcal: 254, p: 17.2, c: 0, f: 20, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 168652: Beef, ground, 70% lean meat / 30% fat, raw
  { id: 'et_kiyma30c', name: 'Çiğ dana kıyma, tam yağlı %30', kind: 'protein', unit: 'g', per: 100, kcal: 332, p: 14.4, c: 0, f: 30, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 172165: Beef, rib eye steak, boneless, lip off, separable lean and fat, trimmed to 0" fat, choice, cooked, grilled
  { id: 'et_antrikot', name: 'Dana antrikot, yağlı (ızgara)', kind: 'protein', unit: 'g', per: 100, kcal: 285, p: 23.9, c: 0, f: 21.1, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 171237: Beef, rib eye steak, bone-in, lip-on, separable lean only, trimmed to 1/8" fat, choice, cooked, grilled
  { id: 'et_antrikot_az', name: 'Dana antrikot, yağsız (ızgara)', kind: 'protein', unit: 'g', per: 100, kcal: 229, p: 27, c: 0, f: 13.4, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 169539: Beef, loin, top loin, separable lean and fat, trimmed to 1/8" fat, all grades, cooked, grilled
  { id: 'et_kontrfile', name: 'Dana kontrfile, yağlı (ızgara)', kind: 'protein', unit: 'g', per: 100, kcal: 264, p: 26.4, c: 0, f: 16.8, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 171813: Beef, short loin, top loin, steak, separable lean only, trimmed to 1/8" fat, all grades, cooked, broiled
  { id: 'et_kontrfile_az', name: 'Dana kontrfile, yağsız (ızgara)', kind: 'protein', unit: 'g', per: 100, kcal: 189, p: 29.3, c: 0, f: 7.1, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 169464: Beef, short loin, t-bone steak, separable lean and fat, trimmed to 0" fat, all grades, cooked, broiled
  { id: 'et_tbone', name: 'T-bone biftek (ızgara)', kind: 'protein', unit: 'g', per: 100, kcal: 247, p: 24.2, c: 0, f: 15.9, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 169543: Beef, tenderloin, steak, separable lean and fat, trimmed to 1/8" fat, all grades, cooked, broiled
  { id: 'et_bonfile_yagli', name: 'Dana bonfile, yağlı (ızgara)', kind: 'protein', unit: 'g', per: 100, kcal: 267, p: 26.5, c: 0, f: 17.1, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 168727: Beef, top sirloin, steak, separable lean and fat, trimmed to 1/8" fat, all grades, cooked, broiled
  { id: 'et_sirloin_yagli', name: 'Dana biftek, yağlı (ızgara)', kind: 'protein', unit: 'g', per: 100, kcal: 243, p: 27, c: 0, f: 14.2, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 170627: Beef, round, bottom round, roast, separable lean and fat, trimmed to 0" fat, select, cooked, roasted
  { id: 'et_nuar', name: 'Dana but rosto, az yağlı (fırın)', kind: 'protein', unit: 'g', per: 100, kcal: 175, p: 28.1, c: 0, f: 6.1, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true, red: true },
  // USDA 171203: Beef, chuck for stew, separable lean and fat, all grades, cooked, braised
  { id: 'et_dana_kusbasi', name: 'Dana kuşbaşı, az yağlı (haşlama)', kind: 'protein', unit: 'g', per: 100, kcal: 191, p: 32.4, c: 0, f: 6.8, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true, red: true },
  // USDA 170213: Beef, chuck, arm pot roast, separable lean and fat, trimmed to 0" fat, all grades, cooked, braised
  { id: 'et_dana_kol', name: 'Dana kol, yağlı (haşlama)', kind: 'protein', unit: 'g', per: 100, kcal: 297, p: 28.9, c: 0, f: 19.2, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true, red: true },
  // USDA 170611: Beef, brisket, whole, separable lean and fat, trimmed to 0" fat, all grades, cooked, braised
  { id: 'et_dana_gerdan', name: 'Dana döş, yağlı (haşlama)', kind: 'protein', unit: 'g', per: 100, kcal: 291, p: 26.8, c: 0, f: 19.5, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true, red: true },
  // USDA 170612: Beef, brisket, whole, separable lean only, trimmed to 0" fat, all grades, cooked, braised
  { id: 'et_dana_dos_az', name: 'Dana döş, yağsız (haşlama)', kind: 'protein', unit: 'g', per: 100, kcal: 218, p: 29.8, c: 0, f: 10.1, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true, red: true },
  // USDA 169442: Beef, shank crosscuts, separable lean only, trimmed to 1/4" fat, choice, cooked, simmered
  { id: 'et_dana_incik', name: 'Dana incik, yağsız (haşlama)', kind: 'protein', unit: 'g', per: 100, kcal: 201, p: 33.7, c: 0, f: 6.4, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true, red: true },
  // USDA 168613: Beef, rib, shortribs, separable lean and fat, choice, cooked, braised
  { id: 'et_dana_kaburga_yagli', name: 'Dana kaburga, yağlı (haşlama)', kind: 'protein', unit: 'g', per: 100, kcal: 471, p: 21.6, c: 0, f: 42, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true, red: true },
  // USDA 175291: Veal, ground, cooked, broiled
  { id: 'et_sut_dana_kiyma', name: 'Süt danası kıyma (pişmiş)', kind: 'protein', unit: 'g', per: 100, kcal: 172, p: 24.4, c: 0, f: 7.6, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 172644: Veal, loin, chop, separable lean only, cooked, grilled
  { id: 'et_sut_dana_pirzola', name: 'Süt danası pirzola, yağsız (ızgara)', kind: 'protein', unit: 'g', per: 100, kcal: 159, p: 29.8, c: 0.1, f: 4.4, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 174370: Lamb, ground, raw
  { id: 'et_kuzu_kiyma_cig', name: 'Çiğ kuzu kıyma, yağlı', kind: 'protein', unit: 'g', per: 100, kcal: 282, p: 16.6, c: 0, f: 23.4, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 172510: Lamb, cubed for stew or kabob (leg and shoulder), separable lean only, trimmed to 1/4" fat, cooked, broiled
  { id: 'et_kuzu_kusbasi', name: 'Kuzu kuşbaşı, yağsız (ızgara)', kind: 'protein', unit: 'g', per: 100, kcal: 186, p: 28.1, c: 0, f: 7.3, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 174373: Lamb, leg, whole (shank and sirloin), separable lean and fat, trimmed to 1/8" fat, choice, cooked, roasted
  { id: 'et_kuzu_but_yagli', name: 'Kuzu but, yağlı (fırın)', kind: 'protein', unit: 'g', per: 100, kcal: 242, p: 26.2, c: 0, f: 14.4, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true, red: true },
  // USDA 174375: Lamb, loin, separable lean and fat, trimmed to 1/8" fat, choice, cooked, broiled
  { id: 'et_kuzu_bel_pirzola', name: 'Kuzu bel pirzolası, yağlı (ızgara)', kind: 'protein', unit: 'g', per: 100, kcal: 297, p: 26.1, c: 0, f: 20.6, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 174378: Lamb, rib, separable lean and fat, trimmed to 1/8" fat, choice, cooked, broiled
  { id: 'et_kuzu_pirzola_kaburga', name: 'Kuzu pirzola, yağlı (ızgara)', kind: 'protein', unit: 'g', per: 100, kcal: 340, p: 23.1, c: 0, f: 26.8, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 174379: Lamb, shoulder, whole (arm and blade), separable lean and fat, trimmed to 1/8" fat, choice, cooked, roasted
  { id: 'et_kuzu_kol_yagli', name: 'Kuzu kol, yağlı (fırın)', kind: 'protein', unit: 'g', per: 100, kcal: 269, p: 22.7, c: 0, f: 19.1, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true, red: true },
  // USDA 172499: Lamb, shoulder, whole (arm and blade), separable lean only, trimmed to 1/4" fat, choice, cooked, roasted
  { id: 'et_kuzu_kol_az', name: 'Kuzu kol, yağsız (fırın)', kind: 'protein', unit: 'g', per: 100, kcal: 204, p: 24.9, c: 0, f: 10.8, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true, red: true },
  // USDA 172482: Lamb, foreshank, separable lean and fat, trimmed to 1/4" fat, choice, cooked, braised
  { id: 'et_kuzu_incik_yagli', name: 'Kuzu incik, yağlı (haşlama)', kind: 'protein', unit: 'g', per: 100, kcal: 243, p: 28.4, c: 0, f: 13.5, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true, red: true },
  // USDA 172484: Lamb, foreshank, separable lean only, trimmed to 1/4" fat, choice, cooked, braised
  { id: 'et_kuzu_incik_az', name: 'Kuzu incik, yağsız (haşlama)', kind: 'protein', unit: 'g', per: 100, kcal: 187, p: 31, c: 0, f: 6, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true, red: true },
  // USDA 172533: Lamb, variety meats and by-products, liver, cooked, pan-fried
  { id: 'et_kuzu_ciger', name: 'Kuzu ciğeri (tava)', kind: 'protein', unit: 'g', per: 100, kcal: 238, p: 25.5, c: 3.8, f: 12.7, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true, red: true },
  // USDA 174769: Beef, variety meats and by-products, tripe, cooked, simmered
  { id: 'et_dana_iskembe', name: 'Dana işkembe (haşlama)', kind: 'protein', unit: 'g', per: 100, kcal: 94, p: 11.7, c: 2, f: 4.1, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true, red: true },
  // USDA 170598: Beef, variety meats and by-products, tongue, cooked, simmered
  { id: 'et_dana_dil', name: 'Dana dil (haşlama)', kind: 'protein', unit: 'g', per: 100, kcal: 284, p: 19.3, c: 0, f: 22.3, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true, red: true },
  // USDA 169448: Beef, variety meats and by-products, heart, cooked, simmered
  { id: 'et_dana_yurek', name: 'Dana yürek (haşlama)', kind: 'protein', unit: 'g', per: 100, kcal: 165, p: 28.5, c: 0.2, f: 4.7, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true, red: true },
  // USDA 169450: Beef, variety meats and by-products, kidneys, cooked, simmered
  { id: 'et_dana_bobrek', name: 'Dana böbrek (haşlama)', kind: 'protein', unit: 'g', per: 100, kcal: 158, p: 27.3, c: 0, f: 4.7, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true, red: true },
  // USDA 168101: Bologna, beef, low fat
  { id: 'et_dana_salam_az', name: 'Dana salam, az yağlı', kind: 'protein', unit: 'g', per: 100, kcal: 204, p: 11.8, c: 5.2, f: 14.8, step: 10, min: 20, max: 100, slots: ['breakfast', 'snack'], prep: 0, meat: true, red: true },
  // USDA 175304: Game meat, goat, cooked, roasted
  { id: 'et_keci', name: 'Keçi eti (fırın)', kind: 'protein', unit: 'g', per: 100, kcal: 143, p: 27.1, c: 0, f: 3, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true, red: true },
  // USDA 171075: Chicken, broilers or fryers, breast, meat and skin, cooked, roasted
  { id: 'et_tavuk_gogus_derili', name: 'Tavuk göğsü, derili (fırın)', kind: 'protein', unit: 'g', per: 100, kcal: 197, p: 29.8, c: 0, f: 7.8, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true },
  // USDA 171478: Chicken, broilers or fryers, breast, meat only, cooked, stewed
  { id: 'et_tavuk_gogus_haslama', name: 'Tavuk göğsü, derisiz (haşlama)', kind: 'protein', unit: 'g', per: 100, kcal: 151, p: 29, c: 0, f: 3, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true },
  // USDA 171077: Chicken, broiler or fryers, breast, skinless, boneless, meat only, raw
  { id: 'et_tavuk_gogus_cig', name: 'Çiğ tavuk göğsü, derisiz', kind: 'protein', unit: 'g', per: 100, kcal: 120, p: 22.5, c: 0, f: 2.6, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true },
  // USDA 173617: Chicken, broilers or fryers, leg, meat and skin, cooked, roasted
  { id: 'et_tavuk_but_derili', name: 'Tavuk but, derili (fırın)', kind: 'protein', unit: 'g', per: 100, kcal: 184, p: 24, c: 0, f: 9, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true },
  // USDA 173625: Chicken, broilers or fryers, thigh, meat and skin, cooked, roasted
  { id: 'et_tavuk_ust_but_derili', name: 'Tavuk üst but, derili (fırın)', kind: 'protein', unit: 'g', per: 100, kcal: 232, p: 23.3, c: 0, f: 14.7, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true },
  // USDA 173630: Chicken, broilers or fryers, wing, meat and skin, cooked, roasted
  { id: 'et_tavuk_kanat_derili', name: 'Tavuk kanat, derili (fırın)', kind: 'protein', unit: 'g', per: 100, kcal: 254, p: 23.8, c: 0, f: 16.9, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true },
  // USDA 171451: Chicken, broilers or fryers, meat only, cooked, stewed
  { id: 'et_tavuk_butun_haslama', name: 'Bütün tavuk, derisiz (haşlama)', kind: 'protein', unit: 'g', per: 100, kcal: 177, p: 27.3, c: 0, f: 6.7, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true },
  // USDA 171051: Chicken, broilers or fryers, meat and skin, cooked, stewed
  { id: 'et_tavuk_butun_derili', name: 'Bütün tavuk, derili (haşlama)', kind: 'protein', unit: 'g', per: 100, kcal: 219, p: 24.7, c: 0, f: 12.6, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true },
  // USDA 171059: Chicken, heart, all classes, cooked, simmered
  { id: 'et_tavuk_yurek', name: 'Tavuk yüreği (haşlama)', kind: 'protein', unit: 'g', per: 100, kcal: 185, p: 26.4, c: 0.1, f: 7.9, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true },
  // USDA 171492: Turkey, all classes, breast, meat and skin, cooked, roasted
  { id: 'et_hindi_gogus_derili', name: 'Hindi göğsü, derili (fırın)', kind: 'protein', unit: 'g', per: 100, kcal: 189, p: 28.7, c: 0, f: 7.4, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true },
  // USDA 172937: Salami, cooked, turkey
  { id: 'et_hindi_salam', name: 'Hindi salam', kind: 'protein', unit: 'g', per: 100, kcal: 172, p: 19.2, c: 1.6, f: 9.2, step: 10, min: 20, max: 100, slots: ['breakfast', 'snack'], prep: 0, meat: true },
  // USDA 171625: Frankfurter, turkey
  { id: 'et_hindi_sosis', name: 'Hindi sosis', kind: 'protein', unit: 'g', per: 100, kcal: 223, p: 12.2, c: 3.8, f: 17.3, step: 10, min: 20, max: 100, slots: ['breakfast', 'snack'], prep: 0, meat: true },
  // USDA 172411: Duck, domesticated, meat only, cooked, roasted
  { id: 'et_ordek_derisiz', name: 'Ördek eti, derisiz (fırın)', kind: 'protein', unit: 'g', per: 100, kcal: 201, p: 23.5, c: 0, f: 11.2, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true },
  // USDA 172409: Duck, domesticated, meat and skin, cooked, roasted
  { id: 'et_ordek_derili', name: 'Ördek eti, derili (fırın)', kind: 'protein', unit: 'g', per: 100, kcal: 337, p: 19, c: 0, f: 28.4, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true },
  // USDA 172414: Goose, domesticated, meat only, cooked, roasted
  { id: 'et_kaz_derisiz', name: 'Kaz eti, derisiz (fırın)', kind: 'protein', unit: 'g', per: 100, kcal: 238, p: 29, c: 0, f: 12.7, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true },
  // USDA 169902: Quail, cooked, total edible
  { id: 'et_bildircin', name: 'Bıldırcın (pişmiş)', kind: 'protein', unit: 'g', per: 100, kcal: 227, p: 25.1, c: 0, f: 14.1, step: 10, min: 50, max: 300, slots: ['main'], prep: 1, meat: true },
  // USDA 174346: Game meat, rabbit, domesticated, composite of cuts, cooked, stewed
  { id: 'et_tavsan', name: 'Tavşan eti (haşlama)', kind: 'protein', unit: 'g', per: 100, kcal: 206, p: 30.4, c: 0, f: 8.4, step: 10, min: 50, max: 300, slots: ['main'], prep: 2, meat: true },
];

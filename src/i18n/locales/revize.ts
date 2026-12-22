import type { Bundle, Dict } from '..';

/**
 * Aralık 2026 revizyonu: hızlı kayıt, trend, haftalık özet ve paketli ürün
 * araması. Anahtarlar `rev.` ile başlar.
 *
 * Yalnızca tr ve en yazıldı; diğer diller şimdilik İngilizce metni kullanır
 * (çeviri bekliyor). Türkçe karşılığı olmayan anahtar `t()` içinde zaten
 * Türkçeye düşer, bu yüzden en az iki dil eksiksiz tutulmalı.
 */
const tr: Dict = {
  // Besin seçici
  'rev.picker.recent': 'Son kullanılanlar',
  'rev.picker.favorites': 'Favoriler',
  'rev.picker.lastAmount': 'son: {amount} {unit}',
  'rev.picker.favAdd': 'Favorilere ekle',
  'rev.picker.favRemove': 'Favorilerden çıkar',
  'rev.picker.quick': 'Hızlı kalori',
  'rev.picker.quickTitle': 'Hızlı kalori ekle',
  'rev.picker.quickHint': 'Besini aramadan yalnızca kaloriyi gir. Protein isteğe bağlı.',
  'rev.picker.quickKcal': 'Kalori (kcal)',
  'rev.picker.quickProtein': 'Protein (g)',
  'rev.picker.quickAdd': 'Ekle',
  'rev.picker.quickRequired': 'Kalori gir',
  'rev.picker.portions': 'Hızlı miktar',
  'rev.picker.packaged': 'Paketli ürün ara',
  'rev.quickName': 'Hızlı ekleme',
  // Öğün sayfası
  'rev.meal.copy': '{date} tarihindeki öğünü kopyala ({kcal} kcal)',
  'rev.meal.copyYesterday': 'Dünkü öğünü kopyala ({kcal} kcal)',
  // Paketli ürün (Open Food Facts)
  'rev.off.title': 'Paketli ürün',
  'rev.off.hint': 'Barkod numarasını ya da ürün adını yaz. Sonuçlar Open Food Facts topluluk veritabanından gelir; değerleri paketle karşılaştır.',
  'rev.off.placeholder': 'Barkod ya da ürün adı',
  'rev.off.search': 'Ara',
  'rev.off.searching': 'Aranıyor…',
  'rev.off.none': 'Ürün bulunamadı. "Yeni besin" ile kendin ekleyebilirsin.',
  'rev.off.error': 'Şu an aranamıyor. İnternet bağlantını kontrol edip tekrar dene.',
  'rev.off.noNutrition': 'Bu üründe kalori bilgisi yok',
  'rev.off.per100': '100 {unit}: {kcal} kcal',
  'rev.off.attribution': 'Veri: Open Food Facts katkıcıları (ODbL)',
  'rev.off.saved': 'Ürün "Benim besinlerim" listesine eklendi.',
  // Ana ekran: hızlı kilo
  'rev.weight.title': 'Bugünün kilosu',
  'rev.weight.save': 'Kaydet',
  'rev.weight.saved': 'Kaydedildi',
  'rev.weight.update': 'Güncelle',
  'rev.weight.minus': '0,1 kg azalt',
  'rev.weight.plus': '0,1 kg artır',
  'rev.weight.trend': 'Trend {kg} kg',
  'rev.weight.rate': 'haftada {d} kg',
  'rev.weight.eta': 'Bu hızla hedefe {date} civarı',
  'rev.weight.more': 'Kilo kayıtları',
  // Haftalık özet
  'rev.week.title': 'Geçen hafta',
  'rev.week.trend': 'Trend',
  'rev.week.kcal': 'Ort. kalori',
  'rev.week.protein': 'Ort. protein',
  'rev.week.steps': 'Ort. adım',
  'rev.week.workouts': 'Antrenman',
  'rev.week.loggedDays': '{n} günün kaydı var',
  'rev.week.noData': 'Geçen hafta için kayıt yok.',
  // Trend açıklaması
  'rev.trend.explain': 'Trend, günlük iniş çıkışları süzen ağırlıklı ortalamadır; tek bir tartı onu az etkiler.',  // Dışa aktarma ve atıf
  'rev.export.csv': 'Günlük verileri CSV olarak dışa aktar',
  'rev.export.csvTitle': 'Günlük veriler (CSV)',
  'rev.export.failed': 'Dışa aktarılamadı',
  'rev.attr.offl': 'Paketli ürün verisi: Open Food Facts katkıcıları, ODbL lisansı.',
  // Besin ek değerleri (USDA)
  'rev.extra.scaled': 'Lif {fiber} g · Şeker {sugar} g · Sodyum {sodium} mg',
  'rev.extra.per100': '100 g başına: lif {fiber} g · şeker {sugar} g · sodyum {sodium} mg',
  'rev.household.title': 'Ev ölçüsüyle gir (USDA ortalaması):',
  'rev.household.chip': '{amount} {unit} ≈ {grams} g',
};

const en: Dict = {
  'rev.picker.recent': 'Recent',
  'rev.picker.favorites': 'Favorites',
  'rev.picker.lastAmount': 'last: {amount} {unit}',
  'rev.picker.favAdd': 'Add to favorites',
  'rev.picker.favRemove': 'Remove from favorites',
  'rev.picker.quick': 'Quick calories',
  'rev.picker.quickTitle': 'Add quick calories',
  'rev.picker.quickHint': 'Enter just the calories without searching. Protein is optional.',
  'rev.picker.quickKcal': 'Calories (kcal)',
  'rev.picker.quickProtein': 'Protein (g)',
  'rev.picker.quickAdd': 'Add',
  'rev.picker.quickRequired': 'Enter calories',
  'rev.picker.portions': 'Quick amount',
  'rev.picker.packaged': 'Search packaged food',
  'rev.quickName': 'Quick add',
  'rev.meal.copy': 'Copy this meal from {date} ({kcal} kcal)',
  'rev.meal.copyYesterday': "Copy yesterday's meal ({kcal} kcal)",
  'rev.off.title': 'Packaged food',
  'rev.off.hint': 'Type the barcode number or product name. Results come from the Open Food Facts community database; check them against the pack.',
  'rev.off.placeholder': 'Barcode or product name',
  'rev.off.search': 'Search',
  'rev.off.searching': 'Searching…',
  'rev.off.none': 'No product found. You can add it yourself with "New food".',
  'rev.off.error': "Can't search right now. Check your connection and try again.",
  'rev.off.noNutrition': 'No calorie data for this product',
  'rev.off.per100': '100 {unit}: {kcal} kcal',
  'rev.off.attribution': 'Data: Open Food Facts contributors (ODbL)',
  'rev.off.saved': 'Product added to "My foods".',
  'rev.weight.title': "Today's weight",
  'rev.weight.save': 'Save',
  'rev.weight.saved': 'Saved',
  'rev.weight.update': 'Update',
  'rev.weight.minus': 'Decrease by 0.1 kg',
  'rev.weight.plus': 'Increase by 0.1 kg',
  'rev.weight.trend': 'Trend {kg} kg',
  'rev.weight.rate': '{d} kg per week',
  'rev.weight.eta': 'At this pace, goal around {date}',
  'rev.weight.more': 'Weight records',
  'rev.week.title': 'Last week',
  'rev.week.trend': 'Trend',
  'rev.week.kcal': 'Avg. calories',
  'rev.week.protein': 'Avg. protein',
  'rev.week.steps': 'Avg. steps',
  'rev.week.workouts': 'Workouts',
  'rev.week.loggedDays': '{n} days logged',
  'rev.week.noData': 'No records for last week.',
  'rev.trend.explain': 'The trend is a weighted average that smooths out daily ups and downs; a single weigh-in barely moves it.',  'rev.export.csv': 'Export daily data as CSV',
  'rev.export.csvTitle': 'Daily data (CSV)',
  'rev.export.failed': 'Export failed',
  'rev.attr.offl': 'Packaged food data: Open Food Facts contributors, ODbL licence.',
  'rev.extra.scaled': 'Fiber {fiber} g · Sugar {sugar} g · Sodium {sodium} mg',
  'rev.extra.per100': 'Per 100 g: fiber {fiber} g · sugar {sugar} g · sodium {sodium} mg',
  'rev.household.title': 'Enter by household measure (USDA average):',
  'rev.household.chip': '{amount} {unit} ≈ {grams} g',
};

const revize: Bundle = { tr, en, de: en, es: en, ar: en, zh: en, ja: en };

export default revize;

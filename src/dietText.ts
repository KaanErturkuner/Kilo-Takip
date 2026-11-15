import { Meal, MealOption } from './types';
import { uid } from './utils';

const BULLET = /^[-•*·–—]\s*/;
const OPTION = /^(#\s*|men[üu]\s*[-–:]?\s*\d*)/i;

/**
 * Düz metin diyet programını öğünlere çevirir.
 *
 *   SABAH KAHVALTISI (10.00-10.30)
 *   # Menü 1
 *   - açık çay
 *   - 1 haşlanmış yumurta
 *   # Menü 2
 *   - menemen
 *   ÖĞLE YEMEĞİ (13.00)
 *   - yulaf bowl
 *
 * Başında işaret olmayan satır yeni öğün, "#" ile başlayan satır alternatif
 * menü başlığı, "-" / "•" ile başlayan satır o menünün maddesidir.
 */
export function parseProgramText(text: string): Meal[] {
  const meals: Meal[] = [];
  let meal: Meal | null = null;
  let option: MealOption | null = null;

  const pushOption = () => {
    if (meal && option && option.items.length > 0) meal.options.push(option);
    option = null;
  };
  const pushMeal = () => {
    pushOption();
    if (meal && meal.options.length > 0) meals.push(meal);
    meal = null;
  };

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;

    if (BULLET.test(line)) {
      const item = line.replace(BULLET, '').trim();
      if (!item) continue;
      if (!meal) {
        meal = { id: uid(), name: 'Öğün', options: [] };
      }
      if (!option) option = { items: [] };
      option.items.push(item);
      continue;
    }

    if (OPTION.test(line) && meal) {
      pushOption();
      option = { label: line.replace(/^#\s*/, '').trim() || undefined, items: [] };
      continue;
    }

    // Yeni öğün başlığı
    pushMeal();
    const timeMatch = line.match(/\(([^)]*\d[^)]*)\)/);
    const time = timeMatch
      ? timeMatch[1].trim().replace(/\s*-\s*/, ' - ')
      : undefined;
    const name = line.replace(/\([^)]*\)/g, '').replace(/[:：]\s*$/, '').trim();
    meal = { id: uid(), name: titleCase(name) || 'Öğün', time, options: [] };
  }
  pushMeal();
  return meals;
}

function titleCase(s: string): string {
  if (!s) return s;
  const lower = s.toLocaleLowerCase('tr-TR');
  return lower
    .split(/\s+/)
    .map((w) => (w ? w[0].toLocaleUpperCase('tr-TR') + w.slice(1) : w))
    .join(' ');
}

/** Programı düzenlenebilir metne çevirir (düzenleme / kopyalama için). */
export function programToText(meals: Meal[]): string {
  const out: string[] = [];
  for (const m of meals) {
    out.push(m.time ? `${m.name} (${m.time})` : m.name);
    m.options.forEach((o, i) => {
      if (m.options.length > 1 || o.label) out.push(`# ${o.label ?? `Menü ${i + 1}`}`);
      o.items.forEach((it) => out.push(`- ${it}`));
    });
    out.push('');
  }
  return out.join('\n').trim();
}

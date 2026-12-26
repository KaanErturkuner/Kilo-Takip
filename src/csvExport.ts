/**
 * Günlük veri dışa aktarımı (CSV). Tarih başına bir satır: o günün kilosu
 * ve besin toplamları. Saf `buildDailyCsv` ayrı tutuldu ki dosya yazmadan
 * test edilebilsin; paylaşım yalnızca `shareDailyCsv` içinde.
 *
 * Neden: cihaz değişiminde veri kaybı en büyük şikâyetlerden biri; kullanıcı
 * kendi kopyasını elinde tutabilmeli.
 */
import { sumItems } from './dietLog';
import { shareFile } from './shareFile';
import { DietDay, WeightEntry } from './types';

export const CSV_HEADER = ['tarih', 'kilo_kg', 'kalori', 'protein_g', 'karbonhidrat_g', 'yag_g'];

/** CSV hücresi: virgül, tırnak ya da satır sonu içeriyorsa tırnaklanır. */
export function csvCell(v: string | number | null | undefined): string {
  if (v == null) return '';
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Tarih sıralı satırlar. Aynı gün birden çok tartı varsa son giriş alınır. */
export function buildDailyCsv(weights: WeightEntry[], diet: DietDay[]): string {
  const kgByDate = new Map<string, number>();
  for (const w of weights) kgByDate.set(w.date, w.kg);

  const dietByDate = new Map<string, DietDay>();
  for (const d of diet) dietByDate.set(d.date, d);

  const dates = [...new Set([...kgByDate.keys(), ...dietByDate.keys()])].sort();
  const rows = dates.map((date) => {
    const day = dietByDate.get(date);
    const totals = day
      ? sumItems(day.meals.flatMap((m) => m.items ?? []))
      : { kcal: 0, p: 0, c: 0, f: 0 };
    const hasFood = !!day && day.meals.some((m) => (m.items ?? []).length > 0);
    return [
      date,
      kgByDate.get(date) ?? '',
      hasFood ? Math.round(totals.kcal) : '',
      hasFood ? Math.round(totals.p * 10) / 10 : '',
      hasFood ? Math.round(totals.c * 10) / 10 : '',
      hasFood ? Math.round(totals.f * 10) / 10 : '',
    ];
  });

  return [CSV_HEADER, ...rows].map((r) => r.map(csvCell).join(',')).join('\n') + '\n';
}

/** CSV'yi önbelleğe yazar ve sistem paylaşım penceresini açar. */
export async function shareDailyCsv(weights: WeightEntry[], diet: DietDay[], dialogTitle: string): Promise<void> {
  await shareFile('kilo-takip-gunluk.csv', buildDailyCsv(weights, diet), {
    mimeType: 'text/csv',
    UTI: 'public.comma-separated-values-text',
    dialogTitle,
  });
}

/** Bütün kayıtların yedeği (JSON). Tahlil dosyalarının kendisi değil, kayıtları girer. */
export async function shareBackup(snapshot: object, date: string, dialogTitle: string): Promise<void> {
  const body = JSON.stringify({ app: 'kilo-takip', exportedAt: new Date().toISOString(), data: snapshot }, null, 2);
  await shareFile(`kilo-takip-yedek-${date}.json`, body, { mimeType: 'application/json', UTI: 'public.json', dialogTitle });
}

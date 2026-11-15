import { getLang, getLocale, t } from './i18n';

/*
 * AYLAR ve GUNLER Türkçe kalır: GUNLER saklanan gün adlarını ("Pazartesi")
 * tanımak için de kullanılıyor (shortDayName). Türkçe dışındaki dillerde
 * gösterim Intl.DateTimeFormat ile yapılır; Türkçede çıktı eskisiyle birebir aynı.
 */
const AYLAR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

/** Yerel saate göre 'YYYY-MM-DD'. (toISOString UTC'ye kaydırdığı için kullanılmıyor.) */
export function toKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayKey(): string {
  return toKey(new Date());
}

/** Türkçe değilse tarihi geçerli dilde yazar; Intl yoksa Türkçe biçime düşer. */
function intl(d: Date, opts: Intl.DateTimeFormatOptions): string | null {
  if (getLang() === 'tr') return null;
  try {
    return new Intl.DateTimeFormat(getLocale(), opts).format(d);
  } catch {
    return null;
  }
}

export function formatDate(key: string): string {
  const d = fromKey(key);
  return (
    intl(d, { day: 'numeric', month: 'long', year: 'numeric' }) ??
    `${d.getDate()} ${AYLAR[d.getMonth()]} ${d.getFullYear()}`
  );
}

export function formatShort(key: string): string {
  const d = fromKey(key);
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatLong(key: string): string {
  const d = fromKey(key);
  return (
    intl(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) ??
    `${d.getDate()} ${AYLAR[d.getMonth()]} ${d.getFullYear()}, ${GUNLER[d.getDay()]}`
  );
}

/** Gösterim için gün adı — geçerli dilde ("Montag"). */
export function dayName(key: string): string {
  return intl(fromKey(key), { weekday: 'long' }) ?? GUNLER[fromKey(key).getDay()];
}

/**
 * Türkçe gün adı ("Pazartesi") — dilden bağımsız. Gün adını veri olarak
 * saklayan ya da saklı bir adla karşılaştıran kod bunu kullanmalı.
 */
export function dayNameTr(key: string): string {
  return GUNLER[fromKey(key).getDay()];
}

export function daysBetween(a: string, b: string): number {
  const ms = fromKey(b).getTime() - fromKey(a).getTime();
  return Math.round(ms / 86400000);
}

export function addDays(key: string, n: number): string {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

/** Virgüllü girişi de kabul eder: "82,4" -> 82.4 */
export function parseNum(s: string): number | undefined {
  if (s == null) return undefined;
  const cleaned = String(s).replace(',', '.').trim();
  if (cleaned === '') return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Ondalık ayırıcı: Türkçe, Almanca, İspanyolcada virgül, diğerlerinde nokta.
 * Rakamlar her dilde Latin kalır; çıktı bir alana yazılırsa `parseNum` iki
 * ayırıcıyı da okur.
 */
function decimalSep(): string {
  const l = getLang();
  return l === 'tr' || l === 'de' || l === 'es' ? ',' : '.';
}

export function fmt(n: number | undefined, digits = 1): string {
  if (n == null || !Number.isFinite(n)) return '—';
  return n.toFixed(digits).replace('.', decimalSep());
}

export function signed(n: number | undefined, digits = 1): string {
  if (n == null || !Number.isFinite(n)) return '—';
  const s = n.toFixed(digits).replace('.', decimalSep());
  return n > 0 ? `+${s}` : s;
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

const WEEKDAYS_SHORT_TR = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

/** Pazartesiden başlayarak kısa gün adları, geçerli dilde ("Mo", "Di" …). */
export function weekdaysShort(): string[] {
  if (getLang() === 'tr') return WEEKDAYS_SHORT_TR;
  try {
    const f = new Intl.DateTimeFormat(getLocale(), { weekday: 'short' });
    // 2024-01-01 pazartesi
    return WEEKDAYS_SHORT_TR.map((_, i) => f.format(new Date(2024, 0, 1 + i)));
  } catch {
    return WEEKDAYS_SHORT_TR;
  }
}

/**
 * Eski çağıranlar için aynı adlı dizi: modül düzeyinde sabit olduğu hâlde
 * her okunuşta geçerli dilin kısa gün adlarını döner (`WEEKDAYS_SHORT[k]`,
 * `.map`). Türkçede değerler eskisiyle aynı.
 */
export const WEEKDAYS_SHORT: string[] = new Proxy(WEEKDAYS_SHORT_TR, {
  get(target, prop, receiver) {
    if (typeof prop === 'string' && /^\d+$/.test(prop)) return weekdaysShort()[Number(prop)];
    return Reflect.get(target, prop, receiver);
  },
});

/**
 * Saklı Türkçe gün adı ("Cumartesi") → kısa gösterim ("Cmt" / "Sat").
 * Giriş her zaman Türkçe GUNLER ile eşlenir; baş harfleri kesmek
 * Cuma/Cumartesi ve Pazar/Pazartesi'yi karıştırıyor.
 */
export function shortDayName(full: string): string {
  const i = GUNLER.findIndex((g) => g.toLocaleLowerCase('tr-TR') === full.toLocaleLowerCase('tr-TR'));
  if (i < 0) return full.slice(0, 3);
  // GUNLER pazar ile başlıyor, kısa adlar pazartesi ile
  return weekdaysShort()[(i + 6) % 7];
}

export function monthLabel(year: number, month: number): string {
  return intl(new Date(year, month, 1), { month: 'long', year: 'numeric' }) ?? `${AYLAR[month]} ${year}`;
}

/**
 * Ayın haftalara bölünmüş hâli. Haftalar pazartesi başlar;
 * aya ait olmayan hücreler null döner.
 */
export function monthMatrix(year: number, month: number): (string | null)[][] {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7; // pazartesi = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (string | null)[] = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(toKey(new Date(year, month, d)));
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export function shiftMonth(year: number, month: number, delta: number) {
  const d = new Date(year, month + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

/** Haftanın pazartesisi. */
export function weekStart(key: string): string {
  const d = fromKey(key);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return toKey(d);
}

export function bmiOf(weight?: number, heightCm?: number): number | undefined {
  if (!weight || !heightCm) return undefined;
  const m = heightCm / 100;
  return weight / (m * m);
}

export function bmiLabel(bmi?: number): { label: string; tone: 'good' | 'warn' | 'bad' } {
  if (bmi == null) return { label: '—', tone: 'good' };
  if (bmi < 18.5) return { label: t('app.bmi.under'), tone: 'warn' };
  if (bmi < 25) return { label: t('app.bmi.normal'), tone: 'good' };
  if (bmi < 30) return { label: t('app.bmi.over'), tone: 'warn' };
  if (bmi < 35) return { label: t('app.bmi.obese1'), tone: 'bad' };
  if (bmi < 40) return { label: t('app.bmi.obese2'), tone: 'bad' };
  return { label: t('app.bmi.obese3'), tone: 'bad' };
}

// SheetJS'in hazır paket sürümü — React Native'de 'fs' çözümleme hatası vermez.
// @ts-ignore - dist derlemesinin tip tanımı yok
import * as XLSX from 'xlsx/dist/xlsx.full.min.js';
import { exercisesOf, gymType, sessionMinutes, totalVolume } from './gym';
import { hasKey, t } from './i18n';
import { MEASURE_SITES } from './plan';
import { GymSession, MeasureEntry } from './types';
import { dayName, daysBetween, formatLong, todayKey, weekStart } from './utils';

/**
 * Hücre biçimleri. SheetJS'in ücretsiz sürümü renk ve kalın yazı yazamıyor;
 * okunabilirliği sayı biçimi, sütun genişliği, başlık bandı ve filtre kuruyor.
 */
const F = {
  int: '#,##0',
  one: '0.0',
  signed: '+0.0;-0.0;0.0',
  pct: '+0.0%;-0.0%;0.0%',
  time: '@',
} as const;

type Fmt = string | null;
type Row = (string | number | null)[];

function trDate(key: string): string {
  const [y, m, d] = key.split('-');
  return `${d}/${m}/${y}`;
}

/** Aralığın ilk haftasına göre 1'den başlayan hafta numarası. */
function weekIndex(from: string, date: string): number {
  return Math.floor(daysBetween(weekStart(from), weekStart(date)) / 7) + 1;
}

// ---- Görünen etiketler -------------------------------------------------------
// Kayıtta saklanan anahtarlar (bölge, metrik) çevrilmez; yalnızca gösterilirken
// sözlükten etikete eşlenir. Sözlükte yoksa gelen Türkçe etiket olduğu gibi kalır.
// Analiz metrikleri/segmentleri/grupları analysis.ts'de çevriliyor.

/** Mezura bölgesinin görünen adı (`MeasureEntry.values` anahtarı). */
export function siteLabel(site: { key: string; label: string }): string {
  const k = `body.site.${site.key}`;
  return hasKey(k) ? t(k) : site.label;
}

/** Mezura bölgesinin "nasıl ölçülür" açıklaması. */
export function siteHow(site: { key: string; how: string }): string {
  const k = `body.siteHow.${site.key}`;
  return hasKey(k) ? t(k) : site.how;
}

const round = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

function widths(head: string[], rows: Row[]): { wch: number }[] {
  const w: number[] = head.map((h) => String(h).length + 3);
  for (const row of rows) {
    row.forEach((cell, i) => {
      const len = cell == null ? 0 : String(cell).length;
      w[i] = Math.max(w[i] ?? 9, Math.min(34, len + 2));
    });
  }
  return w.map((wch) => ({ wch: Math.max(9, wch) }));
}

type SheetSpec = {
  /** Sayfanın en üstündeki başlık bandı. */
  title: string;
  subtitle?: string;
  head: string[];
  rows: Row[];
  /** Sütun başına sayı biçimi (head ile aynı sırada). */
  formats?: Fmt[];
  /** Başlık satırına filtre oku koyulsun mu. */
  filter?: boolean;
  /** Sayfa sonuna eklenecek açıklama satırları. */
  footer?: string[];
};

/**
 * Başlık bandı + başlık satırı + veri düzeniyle tek bir sayfa kurar.
 * Band iki satır birleştirilerek yazılır, veri 4. satırdan başlar;
 * böylece bütün sayfalar aynı iskelette olur.
 */
function makeSheet(spec: SheetSpec) {
  const HEAD_ROW = 3; // 0 tabanlı: band(0), alt başlık(1), boşluk(2), başlık(3)
  const aoa: Row[] = [[spec.title], [spec.subtitle ?? ''], [], spec.head, ...spec.rows];
  if (spec.footer?.length) {
    aoa.push([]);
    for (const line of spec.footer) aoa.push([line]);
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const cols = Math.max(spec.head.length, 1);

  ws['!cols'] = widths(spec.head, spec.rows);
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: cols - 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: cols - 1 } },
  ];
  ws['!rows'] = [{ hpt: 22 }, { hpt: 15 }];

  if (spec.filter && spec.rows.length > 0) {
    ws['!autofilter'] = {
      ref: XLSX.utils.encode_range(
        { r: HEAD_ROW, c: 0 },
        { r: HEAD_ROW + spec.rows.length, c: cols - 1 }
      ),
    };
  }

  if (spec.formats) {
    spec.formats.forEach((fmt, c) => {
      if (!fmt) return;
      for (let i = 0; i < spec.rows.length; i++) {
        const addr = XLSX.utils.encode_cell({ r: HEAD_ROW + 1 + i, c });
        const cell = ws[addr];
        if (cell && typeof cell.v === 'number') cell.z = fmt;
      }
    });
  }

  return ws;
}

function addSheet(wb: any, ws: any, name: string) {
  // Sayfa adı 31 karakteri geçemez ve bazı işaretleri kabul etmez
  const safe = name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 28).trim() || t('body.xl.sheet.fallback');
  let unique = safe;
  let n = 2;
  while (wb.SheetNames.includes(unique)) unique = `${safe.slice(0, 25)} ${n++}`;
  XLSX.utils.book_append_sheet(wb, ws, unique);
}

/** Kapak sayfası: ne, hangi aralık, hangi sayfalar. */
function coverSheet(opts: {
  title: string;
  from: string;
  to: string;
  facts: [string, string | number][];
  sheets: [string, string][];
}) {
  const rows: Row[] = [];
  rows.push([t('body.xl.range'), `${trDate(opts.from)} — ${trDate(opts.to)}`]);
  rows.push([t('body.xl.created'), formatLong(todayKey())]);
  rows.push([]);
  rows.push([t('body.xl.summaryHead')]);
  for (const [k, v] of opts.facts) rows.push([k, v]);
  rows.push([]);
  rows.push([t('body.xl.sheetsHead')]);
  for (const [k, v] of opts.sheets) rows.push([k, v]);

  const ws = XLSX.utils.aoa_to_sheet([[opts.title], ['Kilo Takip'], [], ...rows]);
  ws['!cols'] = [{ wch: 26 }, { wch: 52 }];
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 1 } },
  ];
  ws['!rows'] = [{ hpt: 26 }, { hpt: 16 }];
  return ws;
}

// ---- Antrenman raporu -------------------------------------------------------

/** Başlıklar fonksiyon: modül düzeyinde sabit olsa dil değişince eski kalırdı. */
const summaryHead = () => [
  t('body.xl.col.date'),
  t('body.xl.col.day'),
  t('body.xl.col.week'),
  t('body.xl.col.type'),
  t('body.xl.col.start'),
  t('body.xl.col.end'),
  t('body.xl.col.durationMin'),
  t('body.xl.col.exercise'),
  t('body.xl.col.set'),
  t('body.xl.col.reps'),
  t('body.xl.col.volumeKg'),
];
const SUMMARY_FMT: Fmt[] = [
  null,
  null,
  F.int,
  null,
  F.time,
  F.time,
  F.int,
  F.int,
  F.int,
  F.int,
  F.int,
];

function summaryRows(sessions: GymSession[], from: string): Row[] {
  return sessions.map((s) => [
    trDate(s.date),
    dayName(s.date),
    weekIndex(from, s.date),
    gymType(s.type).label,
    s.startedAt,
    s.endedAt ?? '',
    sessionMinutes(s) ?? null,
    exercisesOf(s).length,
    s.sets.length,
    s.sets.reduce((t, x) => t + (x.reps ?? 0), 0),
    round(totalVolume(s)),
  ]);
}

const rawHead = () => [
  t('body.xl.col.date'),
  t('body.xl.col.day'),
  t('body.xl.col.week'),
  t('body.xl.col.type'),
  t('body.xl.col.exercise'),
  t('body.xl.col.set'),
  t('body.xl.col.kg'),
  t('body.xl.col.reps'),
  t('body.xl.col.rpe'),
  t('body.xl.col.volumeKg'),
];
const RAW_FMT: Fmt[] = [null, null, F.int, null, null, F.int, F.one, F.int, F.one, F.int];

function rawRows(sessions: GymSession[], from: string): Row[] {
  const rows: Row[] = [];
  for (const s of sessions) {
    const counters = new Map<string, number>();
    for (const set of s.sets) {
      const n = (counters.get(set.exercise) ?? 0) + 1;
      counters.set(set.exercise, n);
      rows.push([
        trDate(s.date),
        dayName(s.date),
        weekIndex(from, s.date),
        gymType(s.type).label,
        set.exercise,
        n,
        set.weight ?? null,
        set.reps ?? null,
        set.rpe ?? null,
        round((set.weight ?? 0) * (set.reps ?? 0)),
      ]);
    }
  }
  return rows;
}

const METRICS = [
  { key: 'max', labelKey: 'body.xl.m.max' },
  { key: 'avg', labelKey: 'body.xl.m.avg' },
  { key: 'reps', labelKey: 'body.xl.m.reps' },
  { key: 'sets', labelKey: 'body.xl.m.sets' },
  { key: 'volume', labelKey: 'body.xl.col.volumeKg' },
  { key: 'rpe', labelKey: 'body.xl.m.rpe' },
] as const;

type Cell = { w: number[]; reps: number; rpe: number[]; vol: number; sets: number };

/** Bir antrenman türünün hareket × hafta kıyas tablosu. */
function typeSheet(sessions: GymSession[], from: string, label: string) {
  const weeks = [...new Set(sessions.map((s) => weekIndex(from, s.date)))].sort((a, b) => a - b);

  const data = new Map<string, Map<number, Cell>>();
  const order: string[] = [];

  for (const s of sessions) {
    const wk = weekIndex(from, s.date);
    for (const set of s.sets) {
      if (!data.has(set.exercise)) {
        data.set(set.exercise, new Map());
        order.push(set.exercise);
      }
      const byWeek = data.get(set.exercise)!;
      if (!byWeek.has(wk)) byWeek.set(wk, { w: [], reps: 0, rpe: [], vol: 0, sets: 0 });
      const cell = byWeek.get(wk)!;
      cell.sets += 1;
      if (set.weight != null) cell.w.push(set.weight);
      if (set.reps != null) cell.reps += set.reps;
      if (set.rpe != null) cell.rpe.push(set.rpe);
      cell.vol += (set.weight ?? 0) * (set.reps ?? 0);
    }
  }

  const head = [
    t('body.xl.col.exercise'),
    t('body.xl.col.metric'),
    ...weeks.map((w) => t('body.xl.col.weekN', { n: w })),
    t('body.xl.col.change'),
    t('body.xl.col.changePct'),
  ];
  const rows: Row[] = [];

  for (const exercise of [...order].sort((a, b) => a.localeCompare(b, 'tr'))) {
    const byWeek = data.get(exercise)!;
    METRICS.forEach((metric, mi) => {
      const values = weeks.map((wk) => {
        const c = byWeek.get(wk);
        if (!c) return null;
        switch (metric.key) {
          case 'max':
            return c.w.length ? round(Math.max(...c.w), 1) : null;
          case 'avg': {
            const a = avg(c.w);
            return a == null ? null : round(a, 1);
          }
          case 'reps':
            return c.reps || null;
          case 'sets':
            return c.sets || null;
          case 'volume':
            return round(c.vol);
          case 'rpe': {
            const a = avg(c.rpe);
            return a == null ? null : round(a, 1);
          }
          default:
            return null;
        }
      });

      const present = values.filter((v): v is number => typeof v === 'number');
      const a = present[0];
      const b = present[present.length - 1];
      const change = present.length >= 2 ? round(b - a, 1) : null;
      const pct = present.length >= 2 && a !== 0 ? round((b - a) / a, 4) : null;

      rows.push([mi === 0 ? exercise : '', t(metric.labelKey), ...values, change, pct]);
    });
    rows.push([]);
  }

  const formats: Fmt[] = [null, null, ...weeks.map(() => F.one as Fmt), F.signed, F.pct];

  return makeSheet({
    title: t('body.xl.type.title', { type: label }),
    subtitle: t('body.xl.type.sub'),
    head,
    rows,
    formats,
    footer: [t('body.xl.type.foot1'), t('body.xl.type.foot2')],
  });
}

/** Haftalık toplamlar — ilerlemeyi tek bakışta görmek için. */
function weeklySheet(sessions: GymSession[], from: string) {
  const byWeek = new Map<
    number,
    { dates: Set<string>; sets: number; reps: number; vol: number; mins: number }
  >();
  for (const s of sessions) {
    const wk = weekIndex(from, s.date);
    if (!byWeek.has(wk)) byWeek.set(wk, { dates: new Set(), sets: 0, reps: 0, vol: 0, mins: 0 });
    const w = byWeek.get(wk)!;
    w.dates.add(s.date);
    w.sets += s.sets.length;
    w.reps += s.sets.reduce((t, x) => t + (x.reps ?? 0), 0);
    w.vol += totalVolume(s);
    w.mins += sessionMinutes(s) ?? 0;
  }

  const weeks = [...byWeek.keys()].sort((a, b) => a - b);
  const rows: Row[] = weeks.map((wk) => {
    const w = byWeek.get(wk)!;
    return [
      t('body.xl.col.weekN', { n: wk }),
      w.dates.size,
      w.sets,
      w.reps,
      round(w.vol),
      w.mins || null,
      w.dates.size ? round(w.vol / w.dates.size) : null,
    ];
  });

  return makeSheet({
    title: t('body.xl.weekly.title'),
    subtitle: t('body.xl.weekly.sub'),
    head: [
      t('body.xl.col.week'),
      t('body.xl.col.workouts'),
      t('body.xl.col.set'),
      t('body.xl.col.reps'),
      t('body.xl.col.volumeKg'),
      t('body.xl.col.durationMin'),
      t('body.xl.col.volPerWorkout'),
    ],
    rows,
    formats: [null, F.int, F.int, F.int, F.int, F.int, F.int],
    filter: true,
  });
}

export type Workbook = { wb: any; name: string; count: number };

/**
 * Seçilen tarih aralığındaki seansların Excel çalışma kitabı: kapak,
 * haftalık toplam, her antrenman türü için hareket × hafta kıyası ve
 * ham veri ayrı sayfalara yazılır. Dosyaya yazma işi report.ts'de.
 */
export function buildReportWorkbook(
  allSessions: GymSession[],
  from: string,
  to: string
): Workbook {
  const sessions = allSessions
    .filter((s) => s.date >= from && s.date <= to)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startedAt.localeCompare(b.startedAt));

  if (sessions.length === 0) throw new Error(t('body.xl.w.noData'));

  const types = [...new Set(sessions.map((s) => s.type))];
  const totalSets = sessions.reduce((t, s) => t + s.sets.length, 0);
  const totalVol = sessions.reduce((t, s) => t + totalVolume(s), 0);
  const totalMins = sessions.reduce((t, s) => t + (sessionMinutes(s) ?? 0), 0);
  const weeks = new Set(sessions.map((s) => weekIndex(from, s.date))).size;

  const wb = XLSX.utils.book_new();

  addSheet(
    wb,
    coverSheet({
      title: t('body.xl.w.cover'),
      from,
      to,
      facts: [
        [t('body.xl.w.fact.workouts'), sessions.length],
        [t('body.xl.w.fact.weeks'), weeks],
        [t('body.xl.w.fact.weeklyAvg'), round(sessions.length / Math.max(1, weeks), 1)],
        [t('body.xl.w.fact.totalSets'), totalSets],
        [t('body.xl.w.fact.totalVol'), round(totalVol)],
        [t('body.xl.w.fact.gymMin'), totalMins],
        [t('body.xl.w.fact.types'), types.map((ty) => gymType(ty).label).join(', ')],
      ],
      sheets: [
        [t('body.xl.sheet.summary'), t('body.xl.w.sheet.summary')],
        [t('body.xl.sheet.weekly'), t('body.xl.w.sheet.weekly')],
        ...types.map((ty) => [gymType(ty).label, t('body.xl.w.sheet.type')] as [string, string]),
        [t('body.xl.sheet.raw'), t('body.xl.w.sheet.raw')],
      ],
    }),
    t('body.xl.sheet.cover')
  );

  addSheet(
    wb,
    makeSheet({
      title: t('body.xl.w.summaryTitle'),
      subtitle: t('body.xl.w.summarySub', { from: trDate(from), to: trDate(to), n: sessions.length }),
      head: summaryHead(),
      rows: summaryRows(sessions, from),
      formats: SUMMARY_FMT,
      filter: true,
    }),
    t('body.xl.sheet.summary')
  );

  addSheet(wb, weeklySheet(sessions, from), t('body.xl.sheet.weekly'));

  for (const type of types) {
    const ofType = sessions.filter((s) => s.type === type);
    addSheet(wb, typeSheet(ofType, from, gymType(type).label), gymType(type).label);
  }

  addSheet(
    wb,
    makeSheet({
      title: t('body.xl.sheet.raw'),
      subtitle: t('body.xl.w.rawSub'),
      head: rawHead(),
      rows: rawRows(sessions, from),
      formats: RAW_FMT,
      filter: true,
    }),
    t('body.xl.sheet.raw')
  );

  return { wb, name: `${t('body.xl.w.file')}-${from}_${to}.xlsx`, count: sessions.length };
}

// ---- Vücut ölçü raporu ------------------------------------------------------

/** Ölçüm kayıtlarında gerçekten değer girilmiş bölgeler, plandaki sırayla. */
function usedSites(entries: MeasureEntry[]) {
  return MEASURE_SITES.filter((s) => entries.some((e) => e.values[s.key] != null));
}

/**
 * Vücut ölçülerinin çalışma kitabı. Antrenman raporuyla aynı iskelet:
 * kapak, ölçüm bazlı özet, bölge × ölçüm gelişim tablosu ve ham veri.
 */
export function buildMeasureWorkbook(
  allEntries: MeasureEntry[],
  from: string,
  to: string
): Workbook {
  const entries = allEntries
    .filter((e) => e.date >= from && e.date <= to)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (entries.length === 0) throw new Error(t('body.xl.m.noData'));

  const sites = usedSites(entries);
  if (sites.length === 0) throw new Error(t('body.xl.m.noSites'));

  const wb = XLSX.utils.book_new();

  const first = entries[0];
  const last = entries[entries.length - 1];
  const waist = sites.find((s) => s.key === 'belgobekhizasi');
  const waistChange =
    waist && first.values[waist.key] != null && last.values[waist.key] != null
      ? round(last.values[waist.key] - first.values[waist.key], 1)
      : null;

  addSheet(
    wb,
    coverSheet({
      title: t('body.xl.m.cover'),
      from,
      to,
      facts: [
        [t('body.xl.m.fact.count'), entries.length],
        [t('body.xl.m.fact.first'), trDate(first.date)],
        [t('body.xl.m.fact.last'), trDate(last.date)],
        [t('body.xl.m.fact.days'), daysBetween(first.date, last.date)],
        [t('body.xl.m.fact.sites'), sites.length],
        [t('body.xl.m.fact.waist'), waistChange ?? '—'],
      ],
      sheets: [
        [t('body.xl.sheet.summary'), t('body.xl.m.sheet.summary')],
        [t('body.xl.sheet.progress'), t('body.xl.m.sheet.progress')],
        [t('body.xl.sheet.raw'), t('body.xl.m.sheet.raw')],
      ],
    }),
    t('body.xl.sheet.cover')
  );

  // Özet: satır = ölçüm, sütun = bölge
  const sumRows: Row[] = entries.map((e) => [
    trDate(e.date),
    dayName(e.date),
    daysBetween(first.date, e.date),
    ...sites.map((s) => e.values[s.key] ?? null),
  ]);
  addSheet(
    wb,
    makeSheet({
      title: t('body.xl.m.summaryTitle'),
      subtitle: t('body.xl.m.summarySub', { from: trDate(from), to: trDate(to), n: entries.length }),
      head: [
        t('body.xl.col.date'),
        t('body.xl.col.day'),
        t('body.xl.col.dayNo'),
        ...sites.map((s) => siteLabel(s)),
      ],
      rows: sumRows,
      formats: [null, null, F.int, ...sites.map(() => F.one as Fmt)],
      filter: true,
    }),
    t('body.xl.sheet.summary')
  );

  // Gelişim: satır = bölge, sütun = her ölçüm tarihi
  const devRows: Row[] = sites.map((s) => {
    const values = entries.map((e) => e.values[s.key] ?? null);
    const present = values.filter((v): v is number => typeof v === 'number');
    const a = present[0];
    const b = present[present.length - 1];
    const change = present.length >= 2 ? round(b - a, 1) : null;
    const pct = present.length >= 2 && a !== 0 ? round((b - a) / a, 4) : null;
    const prev = present.length >= 2 ? present[present.length - 2] : null;
    const step = prev != null ? round(b - prev, 1) : null;
    return [siteLabel(s), ...values, change, pct, step];
  });
  addSheet(
    wb,
    makeSheet({
      title: t('body.xl.m.progressTitle'),
      subtitle: t('body.xl.m.progressSub'),
      head: [
        t('body.xl.col.region'),
        ...entries.map((e) => trDate(e.date)),
        t('body.xl.col.change'),
        t('body.xl.col.changePct'),
        t('body.xl.col.lastStep'),
      ],
      rows: devRows,
      formats: [null, ...entries.map(() => F.one as Fmt), F.signed, F.pct, F.signed],
      footer: [t('body.xl.m.foot1'), t('body.xl.m.foot2')],
    }),
    t('body.xl.sheet.progress')
  );

  // Ham veri
  const rawMeasureRows: Row[] = [];
  for (const e of entries) {
    for (const s of sites) {
      const v = e.values[s.key];
      if (v == null) continue;
      rawMeasureRows.push([trDate(e.date), dayName(e.date), siteLabel(s), v, siteHow(s)]);
    }
  }
  addSheet(
    wb,
    makeSheet({
      title: t('body.xl.sheet.raw'),
      subtitle: t('body.xl.m.rawSub'),
      head: [
        t('body.xl.col.date'),
        t('body.xl.col.day'),
        t('body.xl.col.region'),
        t('body.xl.col.value'),
        t('body.xl.col.how'),
      ],
      rows: rawMeasureRows,
      formats: [null, null, null, F.one, null],
      filter: true,
    }),
    t('body.xl.sheet.raw')
  );

  return { wb, name: `${t('body.xl.m.file')}-${from}_${to}.xlsx`, count: entries.length };
}

import { getLang, getLocale, t } from './i18n';
import { BodyAnalysis, Segments } from './types';

export type Dir = 'down' | 'up' | 'neutral';

/**
 * Grup adı bir anahtardır (ekranlar metrikleri bununla gruplar) — çevrilmez.
 * Ekranda göstermek için `groupLabel(group)` kullanılır.
 */
export type MetricGroup = 'Temel' | 'Vücut Kompozisyonu' | 'Metabolizma' | 'Oranlar ve Ölçüler';

export type MetricDef = {
  key: keyof BodyAnalysis;
  /** Ekrandaki ad — okunduğu anda geçerli dille çevrilir. */
  readonly label: string;
  /** Birim — "yaş" gibi sözcük birimleri okunduğu anda çevrilir. */
  readonly unit: string;
  digits: number;
  /** Değerin hangi yöne gitmesi iyi sayılır. */
  dir: Dir;
  group: MetricGroup;
  /** Referans aralığı (TANITA raporundaki normal aralıklar). */
  range?: [number, number];
  /** Fark bu eşiğin altındaysa "değişmedi" sayılır (ölçüm gürültüsü). */
  noise?: number;
};

type MetricSeed = Omit<MetricDef, 'label' | 'unit'> & { unit: string };

const GROUP_KEYS: Record<MetricGroup, string> = {
  Temel: 'home.metric.group.basic',
  'Vücut Kompozisyonu': 'home.metric.group.composition',
  Metabolizma: 'home.metric.group.metabolism',
  'Oranlar ve Ölçüler': 'home.metric.group.ratios',
};

/** Grup anahtarının ekrandaki adı. */
export function groupLabel(group: MetricGroup | string): string {
  const key = GROUP_KEYS[group as MetricGroup];
  return key ? t(key) : group;
}

/** Referans aralığı durumunun ('altında' | 'içinde' | 'üstünde') ekrandaki adı. */
export function rangeLabel(state: 'altında' | 'içinde' | 'üstünde'): string {
  return t(
    state === 'altında'
      ? 'home.metric.range.below'
      : state === 'üstünde'
      ? 'home.metric.range.above'
      : 'home.metric.range.in'
  );
}

/** Sabit ondalıklı sayı; Türkçede eski çıktı ("1,50") birebir korunur. */
function fixed(n: number, digits: number): string {
  if (getLang() === 'tr') return n.toFixed(digits).replace('.', ',');
  try {
    return new Intl.NumberFormat(getLocale(), {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      useGrouping: false,
    }).format(n);
  } catch {
    return n.toFixed(digits);
  }
}

const METRIC_SEEDS: MetricSeed[] = [
  { key: 'weight', unit: 'kg', digits: 1, dir: 'down', group: 'Temel', noise: 0.15 },
  { key: 'bmi', unit: '', digits: 1, dir: 'down', group: 'Temel', range: [19, 24], noise: 0.05 },
  { key: 'fat', unit: 'kg', digits: 2, dir: 'down', group: 'Vücut Kompozisyonu', noise: 0.1 },
  { key: 'fatPct', unit: '%', digits: 1, dir: 'down', group: 'Vücut Kompozisyonu', range: [10, 20], noise: 0.1 },
  { key: 'muscle', unit: 'kg', digits: 2, dir: 'up', group: 'Vücut Kompozisyonu', noise: 0.1 },
  { key: 'musclePct', unit: '%', digits: 2, dir: 'up', group: 'Vücut Kompozisyonu', range: [76.06, 85.57], noise: 0.1 },
  { key: 'fatFreeMass', unit: 'kg', digits: 2, dir: 'up', group: 'Vücut Kompozisyonu', noise: 0.1 },
  { key: 'water', unit: 'kg', digits: 2, dir: 'up', group: 'Vücut Kompozisyonu', noise: 0.1 },
  { key: 'waterPct', unit: '%', digits: 1, dir: 'up', group: 'Vücut Kompozisyonu', range: [55, 66], noise: 0.1 },
  { key: 'protein', unit: 'kg', digits: 2, dir: 'up', group: 'Vücut Kompozisyonu', range: [17.1, 19.3], noise: 0.05 },
  { key: 'mineral', unit: 'kg', digits: 2, dir: 'up', group: 'Vücut Kompozisyonu', range: [5.96, 6.73], noise: 0.05 },
  { key: 'skeletalMuscle', unit: 'kg', digits: 2, dir: 'up', group: 'Vücut Kompozisyonu', noise: 0.1 },
  { key: 'softLeanMass', unit: 'kg', digits: 2, dir: 'up', group: 'Vücut Kompozisyonu', noise: 0.1 },
  { key: 'visceralFat', unit: '', digits: 1, dir: 'down', group: 'Metabolizma', range: [1, 13], noise: 0.05 },
  { key: 'obesityDegree', unit: '%', digits: 2, dir: 'down', group: 'Metabolizma', noise: 0.1 },
  { key: 'bmr', unit: 'kcal', digits: 0, dir: 'up', group: 'Metabolizma', noise: 5 },
  { key: 'metabolicAge', unit: 'yaş', digits: 0, dir: 'down', group: 'Metabolizma', noise: 0 },
  { key: 'fitScore', unit: '/100', digits: 0, dir: 'up', group: 'Metabolizma', noise: 0 },
  { key: 'icw', unit: 'kg', digits: 2, dir: 'up', group: 'Metabolizma', noise: 0.1 },
  { key: 'ecw', unit: 'kg', digits: 2, dir: 'down', group: 'Metabolizma', noise: 0.1 },
  { key: 'waist', unit: 'cm', digits: 1, dir: 'down', group: 'Oranlar ve Ölçüler', noise: 0.5 },
  { key: 'waistHip', unit: '', digits: 2, dir: 'down', group: 'Oranlar ve Ölçüler', noise: 0.01 },
  { key: 'waistHeight', unit: '', digits: 2, dir: 'down', group: 'Oranlar ve Ölçüler', noise: 0.01 },
  { key: 'bodyDensity', unit: '', digits: 4, dir: 'up', group: 'Oranlar ve Ölçüler', range: [1.053, 1.077], noise: 0.0005 },
  { key: 'hr', unit: 'bpm', digits: 0, dir: 'neutral', group: 'Oranlar ve Ölçüler', noise: 0 },
  { key: 'bmrPerWeight', unit: '', digits: 1, dir: 'up', group: 'Oranlar ve Ölçüler', noise: 0.1 },
];

/**
 * Metrik tanımları. `label` ve `unit` alıcı (getter) olduğu için her okunuşta
 * geçerli dili kullanır; dil değişince modül yeniden yüklenmese de güncel kalır.
 */
export const METRICS: MetricDef[] = METRIC_SEEDS.map((seed) => {
  const { unit, ...rest } = seed;
  return {
    ...rest,
    get label() {
      return t(`home.metric.${seed.key}`);
    },
    get unit() {
      return unit === 'yaş' ? t('home.metric.unit.age') : unit;
    },
  };
});

export type Verdict = 'iyi' | 'kötü' | 'sabit' | 'nötr';

export type MetricDiff = {
  def: MetricDef;
  value?: number;
  prev?: number;
  delta?: number;
  pct?: number;
  verdict: Verdict;
  inRange?: 'altında' | 'içinde' | 'üstünde';
};

function rangeState(v: number | undefined, range?: [number, number]) {
  if (v == null || !range) return undefined;
  if (v < range[0]) return 'altında' as const;
  if (v > range[1]) return 'üstünde' as const;
  return 'içinde' as const;
}

function verdictOf(def: MetricDef, delta?: number): Verdict {
  if (delta == null) return 'nötr';
  const noise = def.noise ?? 0;
  if (Math.abs(delta) <= noise) return 'sabit';
  if (def.dir === 'neutral') return 'nötr';
  const improving = def.dir === 'down' ? delta < 0 : delta > 0;
  return improving ? 'iyi' : 'kötü';
}

/** İki ölçümü karşılaştırır; her iki ölçümde de olan metrikler döner. */
export function compareAnalyses(curr: BodyAnalysis, prev?: BodyAnalysis): MetricDiff[] {
  return METRICS.map((def) => {
    const value = curr[def.key] as number | undefined;
    const prevValue = prev ? (prev[def.key] as number | undefined) : undefined;
    const delta =
      value != null && prevValue != null && Number.isFinite(value) && Number.isFinite(prevValue)
        ? value - prevValue
        : undefined;
    const pct = delta != null && prevValue ? (delta / prevValue) * 100 : undefined;
    return {
      def,
      value,
      prev: prevValue,
      delta,
      pct,
      verdict: verdictOf(def, delta),
      inRange: rangeState(value, def.range),
    };
  }).filter((d) => d.value != null);
}

/** Bölgeler; `label` okunduğu anda geçerli dille çevrilir. */
export const SEGMENT_LABELS: { key: keyof Segments; readonly label: string }[] = (
  ['rightArm', 'leftArm', 'trunk', 'rightLeg', 'leftLeg'] as (keyof Segments)[]
).map((key) => ({
  key,
  get label() {
    return t(`home.segment.${key}`);
  },
}));

export type SegmentDiff = {
  key: keyof Segments;
  label: string;
  fat?: number;
  fatDelta?: number;
  muscle?: number;
  muscleDelta?: number;
  fatPct?: number;
  fatPctDelta?: number;
};

export function compareSegments(curr: BodyAnalysis, prev?: BodyAnalysis): SegmentDiff[] {
  if (!curr.segments) return [];
  return SEGMENT_LABELS.map(({ key, label }) => {
    const c = curr.segments![key] ?? {};
    const p = prev?.segments?.[key] ?? {};
    const d = (a?: number, b?: number) => (a != null && b != null ? a - b : undefined);
    return {
      key,
      label,
      fat: c.fat,
      fatDelta: d(c.fat, p.fat),
      muscle: c.muscle,
      muscleDelta: d(c.muscle, p.muscle),
      fatPct: c.fatPct,
      fatPctDelta: d(c.fatPct, p.fatPct),
    };
  });
}

/** Kıyaslamadan okunabilir başlıklar üretir. */
export function highlights(diffs: MetricDiff[]): { good: string[]; bad: string[]; flat: string[] } {
  const good: string[] = [];
  const bad: string[] = [];
  const flat: string[] = [];
  const priority = [
    'fat',
    'fatPct',
    'muscle',
    'water',
    'weight',
    'visceralFat',
    'metabolicAge',
    'fitScore',
    'waist',
    'bmi',
  ];
  const sorted = [...diffs].sort(
    (a, b) => priority.indexOf(a.def.key as string) - priority.indexOf(b.def.key as string)
  );
  for (const d of sorted) {
    if (d.delta == null) continue;
    if (!priority.includes(d.def.key as string)) continue;
    const txt = `${d.def.label} ${d.delta > 0 ? '+' : ''}${fixed(d.delta, d.def.digits)} ${
      d.def.unit
    }`.trim();
    if (d.verdict === 'iyi') good.push(txt);
    else if (d.verdict === 'kötü') bad.push(txt);
    else if (d.verdict === 'sabit') flat.push(d.def.label);
  }
  return { good, bad, flat };
}

/** En anlamlı tek cümlelik özet. */
export function summarize(diffs: MetricDiff[], days: number): string {
  const fat = diffs.find((d) => d.def.key === 'fat');
  const muscle = diffs.find((d) => d.def.key === 'muscle');
  const weight = diffs.find((d) => d.def.key === 'weight');
  const parts: string[] = [];

  if (weight?.delta != null) {
    const v = fixed(Math.abs(weight.delta), 1);
    parts.push(
      weight.verdict === 'sabit'
        ? t('home.analysis.weightFlat')
        : weight.delta < 0
        ? t('home.analysis.lost', { v })
        : t('home.analysis.gained', { v })
    );
  }
  if (fat?.delta != null && fat.verdict !== 'sabit') {
    const v = fixed(Math.abs(fat.delta), 2);
    parts.push(t(fat.delta < 0 ? 'home.analysis.fatDown' : 'home.analysis.fatUp', { v }));
  }
  if (muscle?.delta != null && muscle.verdict !== 'sabit') {
    const v = fixed(Math.abs(muscle.delta), 2);
    parts.push(t(muscle.delta > 0 ? 'home.analysis.muscleUp' : 'home.analysis.muscleDown', { v }));
  }

  if (parts.length === 0) return t('home.analysis.none', { days });
  return t('home.analysis.summary', { days, parts: parts.join(t('home.analysis.sep')) });
}

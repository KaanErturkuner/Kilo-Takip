import {
  Caution,
  cautionAllowed,
  equipmentAllowed,
  ExerciseDef,
  exerciseNote,
  EXERCISES,
  Level,
  levelAllowed,
  Muscle,
  MUSCLE_LABELS,
  Place,
} from './exercises';
import { t } from './i18n';
import { GoalKey } from './onboarding';
import { CardioType, Exercise, TrainingDay } from './types';

/**
 * Seçenek listeleri için etiket/ipucu: erişimde çevrilir (`get`), modül
 * yüklenirken `t()` çağrılmaz. `key` ve diğer alanlar olduğu gibi kalır.
 */
function withText<T extends object>(base: T, prefix: string): T & { label: string; hint: string } {
  return Object.defineProperties(base, {
    label: { enumerable: true, get: () => t(`${prefix}`) },
    hint: { enumerable: true, get: () => t(`${prefix}.hint`) },
  }) as T & { label: string; hint: string };
}

export type SplitKey = 'full' | 'upperLower' | 'ppl' | 'pplUpperLower' | 'bro' | 'arnold';
export type CardioPref = 'none' | 'light' | 'moderate' | 'hiit';
export type SessionMinutes = 30 | 45 | 60 | 75 | 90;

export const SPLITS: {
  key: SplitKey;
  label: string;
  hint: string;
  days: number[];
}[] = [
  // Metinler `sport.split.<key>` / `.hint`
  withText({ key: 'full' as SplitKey, days: [2, 3, 4] }, 'sport.split.full'),
  withText({ key: 'upperLower' as SplitKey, days: [2, 4, 6] }, 'sport.split.upperLower'),
  withText({ key: 'ppl' as SplitKey, days: [3, 6] }, 'sport.split.ppl'),
  withText({ key: 'pplUpperLower' as SplitKey, days: [5] }, 'sport.split.pplUpperLower'),
  withText({ key: 'arnold' as SplitKey, days: [3, 6] }, 'sport.split.arnold'),
  withText({ key: 'bro' as SplitKey, days: [5, 6] }, 'sport.split.bro'),
];

export const CARDIO_PREFS: { key: CardioPref; label: string; hint: string }[] = (
  ['none', 'light', 'moderate', 'hiit'] as CardioPref[]
).map((key) => withText({ key }, `sport.cardioPref.${key}`));

export const SESSION_LENGTHS: { key: SessionMinutes; label: string; hint: string }[] = (
  [30, 45, 60, 75, 90] as SessionMinutes[]
).map((key) =>
  Object.defineProperties(
    { key },
    {
      label: { enumerable: true, get: () => t('sport.minutes', { n: key }) },
      hint: { enumerable: true, get: () => t(`sport.sessionLen.${key}.hint`) },
    }
  ) as { key: SessionMinutes; label: string; hint: string }
);

/**
 * Kurulum ekranı artık yalnızca gün sayısı, zorluk, program stili ve yeri soruyor.
 * Süre / öncelikli bölge / ağrıyan bölge / kardiyo alanları kodda kalıyor: sakatlık
 * filtresi (`cautions`) güvenlik kuralı, diğerleri de ileride tekrar sorulabilir.
 * Bu yüzden hepsi opsiyonel, varsayılanları aşağıda veriliyor.
 */
export type ProgramOptions = {
  daysPerWeek: 2 | 3 | 4 | 5 | 6;
  place: Place;
  level: Level;
  goal: GoalKey;
  /** Bir antrenmana ayrılan süre — hareket sayısını belirler. Varsayılan 60 dk. */
  minutes?: SessionMinutes;
  /** Öne çıkarılmak istenen kas grupları. Varsayılan boş. */
  emphasis?: Muscle[];
  /** Ağrıyan / korunması gereken bölgeler. Varsayılan boş. */
  cautions?: Caution[];
  /** Varsayılan 'none' — kardiyo sorusu kurulumdan kalktı. */
  cardio?: CardioPref;
  /** Bölünme tercihi; verilmezse gün sayısına göre seçilir. */
  split?: SplitKey;
};

/** Opsiyonel alanların varsayılanları tek yerde. */
const DEFAULT_MINUTES: SessionMinutes = 60;
const DEFAULT_CARDIO: CardioPref = 'none';

/** Gün adı → o gün çalışılacak kas grupları (öncelik sırasıyla). */
type DayTemplate = { name: string; muscles: Muscle[] };

const UPPER: Muscle[] = ['chest', 'back', 'shoulder', 'triceps', 'biceps'];
const LOWER: Muscle[] = ['quad', 'ham', 'glute', 'calf', 'core'];
const PUSH: Muscle[] = ['chest', 'shoulder', 'triceps'];
const PULL: Muscle[] = ['back', 'biceps', 'trap'];
const LEG: Muscle[] = ['quad', 'ham', 'glute', 'calf'];

/** Gün sayısına uygun bölünmeler. */
export function splitsFor(days: number) {
  return SPLITS.filter((s) => s.days.includes(days));
}

export function defaultSplit(days: number): SplitKey {
  const fit = splitsFor(days);
  return fit[0]?.key ?? 'full';
}

/** Seçilen bölünme ve gün sayısı için gün şablonları. */
function template(split: SplitKey, days: number): DayTemplate[] {
  const repeat = (base: DayTemplate[], n: number): DayTemplate[] =>
    Array.from({ length: n }, (_, i) => {
      const t = base[i % base.length];
      const round = Math.floor(i / base.length);
      return { name: round === 0 ? t.name : `${t.name} B`, muscles: t.muscles };
    });

  switch (split) {
    case 'upperLower':
      return repeat(
        [
          { name: 'Üst Vücut', muscles: UPPER },
          { name: 'Alt Vücut', muscles: LOWER },
        ],
        days
      );
    case 'ppl':
      return repeat(
        [
          { name: 'Push', muscles: PUSH },
          { name: 'Pull', muscles: PULL },
          { name: 'Leg', muscles: [...LEG, 'core'] },
        ],
        days
      );
    case 'pplUpperLower':
      return ([
        { name: 'Push', muscles: PUSH },
        { name: 'Pull', muscles: PULL },
        { name: 'Leg', muscles: [...LEG, 'core'] },
        { name: 'Üst Vücut', muscles: UPPER },
        { name: 'Alt Vücut', muscles: LOWER },
      ] as DayTemplate[]).slice(0, days);
    case 'arnold':
      return repeat(
        [
          { name: 'Göğüs & Sırt', muscles: ['chest', 'back', 'core'] },
          { name: 'Omuz & Kol', muscles: ['shoulder', 'biceps', 'triceps', 'trap'] },
          { name: 'Bacak', muscles: [...LEG, 'core'] },
        ],
        days
      );
    case 'bro':
      return ([
        { name: 'Göğüs', muscles: ['chest', 'triceps'] },
        { name: 'Sırt', muscles: ['back', 'trap'] },
        { name: 'Bacak', muscles: LEG },
        { name: 'Omuz', muscles: ['shoulder', 'trap', 'core'] },
        { name: 'Kol', muscles: ['biceps', 'triceps', 'forearm'] },
        { name: 'Bacak & Core', muscles: ['ham', 'glute', 'quad', 'core'] },
      ] as DayTemplate[]).slice(0, days);
    case 'full':
    default:
      return repeat(
        [
          { name: 'Tüm Vücut A', muscles: ['chest', 'back', 'quad', 'shoulder', 'core'] },
          { name: 'Tüm Vücut B', muscles: ['back', 'ham', 'chest', 'biceps', 'glute'] },
          { name: 'Tüm Vücut C', muscles: ['quad', 'shoulder', 'back', 'triceps', 'core'] },
          { name: 'Tüm Vücut D', muscles: ['chest', 'glute', 'back', 'biceps', 'calf'] },
        ],
        days
      );
  }
}

/** Hedefe ve seviyeye göre set/tekrar şeması. */
function scheme(goal: GoalKey, level: Level, compound: boolean) {
  const sets = level === 'beginner' ? (compound ? 3 : 2) : level === 'advanced' ? (compound ? 5 : 4) : compound ? 4 : 3;
  if (goal === 'muscle' || goal === 'gain') {
    return { sets, reps: compound ? '6–10' : '10–15', rpe: '7–8' };
  }
  if (goal === 'lose') {
    return { sets, reps: compound ? '8–12' : '12–15', rpe: '7–8' };
  }
  return { sets, reps: compound ? '8–12' : '10–15', rpe: '7' };
}

const EXERCISE_COUNT: Record<SessionMinutes, number> = {
  30: 4,
  45: 5,
  60: 6,
  75: 7,
  90: 8,
};

/**
 * Günün kardiyo satırı. Programa YAZILIR — üretildiği andaki dilde kalır.
 * Metinler `sport.cardioLine.*`.
 */
function cardioLine(pref: CardioPref): string | null {
  return pref === 'none' ? null : t(`sport.cardioLine.${pref}`);
}

/**
 * Haftalık antrenman programı üretir.
 *
 * Her gün önce o günün kas gruplarından temel (çok eklemli) hareketler,
 * sonra henüz çalışılmamış kasları kapatan izolasyon hareketleri seçilir.
 * Öne çıkarılan kaslar listenin başına alınır ve onlara fazladan hareket
 * düşer; ağrıyan bölgeyi zorlayan hareketler havuzdan tamamen çıkar.
 */
export function generateProgram(opts: ProgramOptions): TrainingDay[] {
  const split = opts.split ?? defaultSplit(opts.daysPerWeek);
  const days = template(split, opts.daysPerWeek);
  const emphasis = opts.emphasis ?? [];
  const cautions = opts.cautions ?? [];

  const pool = EXERCISES.filter(
    (e) =>
      e.muscle !== 'cardio' &&
      equipmentAllowed(e, opts.place) &&
      levelAllowed(e, opts.level) &&
      cautionAllowed(e, cautions)
  );

  const perDay = EXERCISE_COUNT[opts.minutes ?? DEFAULT_MINUTES] ?? 6;
  const used = new Set<string>();

  return days.map((day, di) => {
    const picked: ExerciseDef[] = [];

    // Öne çıkarılan kaslar o günün başına alınır
    const emphasised = day.muscles.filter((m) => emphasis.includes(m));
    const rest = day.muscles.filter((m) => !emphasis.includes(m));
    const order = [...emphasised, ...rest];

    const take = (m: Muscle, compound: boolean) => {
      if (picked.length >= perDay) return;
      const candidates = pool.filter((e) => e.muscle === m && e.compound === compound);
      if (!candidates.length) return;
      const choice =
        candidates.find((c) => !used.has(c.id)) ?? candidates[di % candidates.length];
      if (choice && !picked.includes(choice)) {
        picked.push(choice);
        used.add(choice.id);
      }
    };

    // 1) Her kas grubundan bir temel hareket
    for (const m of order) take(m, true);

    // 2) Öne çıkarılan kaslara ikinci bir hareket
    for (const m of emphasised) take(m, false);

    // 3) İzolasyon turu: önce o gün hiç çalışılmayan kaslar
    const covered = new Set(picked.map((e) => e.muscle));
    const isoOrder = [...order.filter((m) => !covered.has(m)), ...order.filter((m) => covered.has(m))];
    for (const m of isoOrder) take(m, false);

    // 4) Hâlâ yer varsa temel hareketlerden ikinci tur
    for (const m of order) take(m, true);

    const exercises: Exercise[] = picked.map((e) => {
      const sc = scheme(opts.goal, opts.level, e.compound);
      return {
        name: e.name,
        sets: `${sc.sets} x ${sc.reps}`,
        rpe: sc.rpe,
        start: t('sport.gen.start'),
        note: exerciseNote(e) ?? '',
      };
    });

    return {
      day: `${di + 1}. ${day.name}`,
      exercises,
      cardio: cardioLine(opts.cardio ?? DEFAULT_CARDIO),
    };
  });
}

// ---------------------------------------------------------------------------
// Program stili sistemi
//
// Kurulumda sorulan ad "Program stili" — "bölünme" değil. Üç stil var ve her
// stil için önizlemede seçilecek alternatif günler üretilir. Kullanıcı her
// slot için ayrı seçim yapar (ör. Üst 2 + Alt 3), bu yüzden üretici seçilmiş
// bir program değil seçenek havuzu döndürür.
// ---------------------------------------------------------------------------

export type ProgramStyle = 'full' | 'upperLower' | 'bodyPart';

/**
 * Kurulumda gösterilen soru başlığı (Türkçe varsayılan). Ekran geçerli dil
 * için `t('sport.styleQuestion')` kullanır.
 */
export const PROGRAM_STYLE_QUESTION = 'Program stili';

export const PROGRAM_STYLES: {
  key: ProgramStyle;
  label: string;
  hint: string;
  /** knowledge/antrenman.md §3'teki uygun haftalık gün sayıları. */
  days: number[];
}[] = [
  // Metinler `sport.style.<key>` / `.hint`
  withText({ key: 'full' as ProgramStyle, days: [2, 3, 4] }, 'sport.style.full'),
  withText({ key: 'upperLower' as ProgramStyle, days: [2, 4, 6] }, 'sport.style.upperLower'),
  withText({ key: 'bodyPart' as ProgramStyle, days: [4] }, 'sport.style.bodyPart'),
];

export const PROGRAM_STYLE_LABELS: Record<ProgramStyle, string> = Object.defineProperties(
  {} as Record<ProgramStyle, string>,
  {
    full: { enumerable: true, get: () => t('sport.style.full') },
    upperLower: { enumerable: true, get: () => t('sport.style.upperLower') },
    bodyPart: { enumerable: true, get: () => t('sport.style.bodyPart') },
  }
);

/** Zorluk sorusu — altta `Level` tipi duruyor, etiketler Kolay/Orta/Zor. */
export const DIFFICULTIES: { key: Level; label: string; hint: string }[] = (
  ['beginner', 'intermediate', 'advanced'] as Level[]
).map((key) => withText({ key }, `sport.difficulty.${key}`));

/** Önizlemede bağımsız seçim yapılan grup. */
export type DaySlot = 'gun' | 'ust' | 'alt' | 'chest' | 'back' | 'shoulder' | 'leg';

/** Önizlemede seçilecek alternatifler. slot = bağımsız seçim yapılan grup. */
export type DayOption = { slot: DaySlot; label: string; day: TrainingDay };

/**
 * Hareket sayısı kuralının kas grubu karşılıkları.
 * Büyük kaslar: göğüs, sırt, bacak (ön bacak öncelikli). Küçük kaslar: ön kol
 * (biceps), arka kol (triceps), omuz. `calf` alt bacak olarak ayrı sayılır.
 */
export type GroupKey =
  | 'chest'
  | 'back'
  | 'shoulder'
  | 'biceps'
  | 'triceps'
  | 'legUpper'
  | 'calf'
  | 'legAll'
  | 'core';

/**
 * Grup → hangi kaslardan hareket seçilebilir.
 * `legUpper` üst bacak grubudur: kural "quad" diyor, ama tek başına ön bacak
 * seçilirse arka bacak ve kalça haftada 0 set kalır (knowledge/antrenman.md §9
 * bunu yasaklıyor). Bu yüzden grup ön bacak öncelikli, ama arka bacak ve
 * kalçayı da kapsıyor.
 */
export const GROUP_MUSCLES: Record<GroupKey, Muscle[]> = {
  chest: ['chest'],
  back: ['back'],
  shoulder: ['shoulder'],
  biceps: ['biceps'],
  triceps: ['triceps'],
  legUpper: ['quad', 'ham', 'glute'],
  calf: ['calf'],
  legAll: ['quad', 'ham', 'glute', 'calf'],
  core: ['core'],
};

/** Tek hareket seçilecekse izolasyon tercih edilen gruplar. */
const ISOLATION_FIRST: GroupKey[] = ['biceps', 'triceps', 'calf'];

/** Bir slotun gün planı: adı, kaç versiyon üretilecek ve grup başına hareket sayısı. */
export type SlotPlan = {
  slot: DaySlot;
  /** Programda görünen gün adı. */
  dayName: string;
  /** Önizleme etiketinin kökü — "Üst 1", "Göğüs 2"… */
  labelBase: string;
  versions: number;
  groups: { group: GroupKey; count: number }[];
};

/** Stil başına gün planları — hareket sayısı sözleşmesi burada. */
export const STYLE_PLANS: Record<ProgramStyle, SlotPlan[]> = {
  // Büyük kas başına 2, küçük kas başına 1 hareket.
  full: [
    {
      slot: 'gun',
      dayName: 'Tüm Vücut',
      labelBase: 'Versiyon',
      versions: 4,
      groups: [
        { group: 'chest', count: 2 },
        { group: 'back', count: 2 },
        { group: 'legUpper', count: 2 },
        { group: 'shoulder', count: 1 },
        { group: 'biceps', count: 1 },
        { group: 'triceps', count: 1 },
      ],
    },
  ],
  upperLower: [
    // Üst gün: büyük kaslara 2, küçük kaslara 2.
    {
      slot: 'ust',
      dayName: 'Üst Vücut',
      labelBase: 'Üst',
      versions: 3,
      groups: [
        { group: 'chest', count: 2 },
        { group: 'back', count: 2 },
        { group: 'shoulder', count: 2 },
        { group: 'biceps', count: 2 },
        { group: 'triceps', count: 2 },
      ],
    },
    // Alt gün: üst bacak 3, alt bacak 1.
    {
      slot: 'alt',
      dayName: 'Alt Vücut',
      labelBase: 'Alt',
      versions: 3,
      groups: [
        { group: 'legUpper', count: 3 },
        { group: 'calf', count: 1 },
      ],
    },
  ],
  // Göğüs+kol / Sırt / Omuz+kol / Bacak. Gün adlarında "kol" görünmez.
  bodyPart: [
    {
      slot: 'chest',
      dayName: 'Göğüs',
      labelBase: 'Göğüs',
      versions: 2,
      groups: [
        { group: 'chest', count: 4 },
        { group: 'triceps', count: 2 },
      ],
    },
    {
      slot: 'back',
      dayName: 'Sırt',
      labelBase: 'Sırt',
      versions: 2,
      groups: [{ group: 'back', count: 4 }],
    },
    {
      slot: 'shoulder',
      dayName: 'Omuz',
      labelBase: 'Omuz',
      versions: 2,
      groups: [
        { group: 'shoulder', count: 4 },
        { group: 'biceps', count: 2 },
      ],
    },
    {
      slot: 'leg',
      dayName: 'Bacak',
      labelBase: 'Bacak',
      versions: 2,
      groups: [{ group: 'legAll', count: 4 }],
    },
  ],
};

/** Stilin haftalık dönüşüm sırası — bağımsız seçim yapılan slotlar. */
export function slotsForStyle(style: ProgramStyle): DaySlot[] {
  return STYLE_PLANS[style].map((p) => p.slot);
}

/** Gün sayısı bu stil için knowledge/antrenman.md §3'e uygun mu. */
export function styleFitsDays(style: ProgramStyle, days: number): boolean {
  return PROGRAM_STYLES.find((s) => s.key === style)?.days.includes(days) ?? false;
}

export function stylesFor(days: number) {
  const fit = PROGRAM_STYLES.filter((s) => s.days.includes(days));
  return fit.length ? fit : PROGRAM_STYLES;
}

export function defaultStyle(days: number): ProgramStyle {
  return stylesFor(days)[0].key;
}

/** Aynı gün içinde iki kez çıkmasın: id birincil anahtar, ad görsel tekrarı engeller. */
type Taken = { ids: Set<string>; names: Set<string> };

const nameKey = (name: string) => name.trim().toLocaleLowerCase('tr-TR');

function newTaken(): Taken {
  return { ids: new Set<string>(), names: new Set<string>() };
}

function isFree(e: ExerciseDef, taken: Taken): boolean {
  return !taken.ids.has(e.id) && !taken.names.has(nameKey(e.name));
}

/** Bir kasın verilen tipteki hareketleri — havuz sırası korunur. */
function muscleList(pool: ExerciseDef[], m: Muscle, compound: boolean): ExerciseDef[] {
  return pool.filter((e) => e.muscle === m && e.compound === compound);
}

/** Kas listelerini dönüşümlü diz: quad0, ham0, glute0, quad1, ham1… */
function interleave(lists: ExerciseDef[][]): ExerciseDef[] {
  const out: ExerciseDef[] = [];
  const max = lists.reduce((n, l) => Math.max(n, l.length), 0);
  for (let i = 0; i < max; i++) {
    for (const l of lists) if (l[i]) out.push(l[i]);
  }
  return out;
}

/** Listeden `n` hareket al; versiyona göre kaydırılır, alınanlar işaretlenir. */
function takeFrom(list: ExerciseDef[], n: number, offset: number, taken: Taken): ExerciseDef[] {
  if (n <= 0) return [];
  const free = list.filter((e) => isFree(e, taken));
  if (!free.length) return [];
  const out: ExerciseDef[] = [];
  const start = ((offset % free.length) + free.length) % free.length;
  for (let i = 0; i < free.length && out.length < n; i++) {
    const e = free[(start + i) % free.length];
    if (!isFree(e, taken)) continue; // aynı adın ikinci kaydı
    out.push(e);
    taken.ids.add(e.id);
    taken.names.add(nameKey(e.name));
  }
  return out;
}

/**
 * Çok kaslı grupta hangi kaslara birer hareket düşecek.
 *
 * Ana kas (listenin başı, bacakta ön bacak) her versiyonda girer. Slot sayısı
 * kas sayısından azsa kalan slotlar versiyona göre döner — böylece hem ön bacak
 * hiç atlanmaz hem de arka bacak/kalça versiyonlar arasında sırayla gelir.
 */
function coverageOrder(muscles: Muscle[], count: number, version: number): Muscle[] {
  const out: Muscle[] = [muscles[0]];
  const rest = muscles.slice(1);
  const k = Math.min(count, muscles.length);
  for (let i = 0; i < k - 1; i++) out.push(rest[(version + i) % rest.length]);
  return out;
}

/**
 * Bir grup için hareket seçer.
 *
 * Çok kaslı grupta (bacak) önce kaslara birer hareket düşer — tek bir kasın
 * grubu tek başına kapatması engellenir. Kalan slotlar bileşik/izole dengesiyle
 * dolar: tek hareketlik küçük gruplarda izolasyon, diğerlerinde yarısı bileşik.
 * Havuz yetmezse (ör. sadece vücut ağırlığı) eldeki kadarı döner.
 */
function pickForGroup(
  pool: ExerciseDef[],
  group: GroupKey,
  count: number,
  version: number,
  taken: Taken
): ExerciseDef[] {
  const muscles = GROUP_MUSCLES[group];
  const compounds = interleave(muscles.map((m) => muscleList(pool, m, true)));
  const isolations = interleave(muscles.map((m) => muscleList(pool, m, false)));
  const picked: ExerciseDef[] = [];

  if (muscles.length > 1) {
    for (const m of coverageOrder(muscles, count, version)) {
      if (picked.length >= count) break;
      const own = [...muscleList(pool, m, true), ...muscleList(pool, m, false)];
      picked.push(...takeFrom(own, 1, version, taken));
    }
  }

  let left = count - picked.length;
  if (left > 0) {
    const wantCompound = ISOLATION_FIRST.includes(group) && left === 1 ? 0 : Math.ceil(left / 2);
    picked.push(...takeFrom(compounds, wantCompound, version * Math.max(1, wantCompound), taken));
    left = count - picked.length;
    picked.push(...takeFrom(isolations, left, version * Math.max(1, left), taken));
    left = count - picked.length;
    // Bir tip tükendiyse kalan slotları diğerinden doldur
    if (left > 0) picked.push(...takeFrom([...compounds, ...isolations], left, version, taken));
  }

  return picked;
}

/** Hareket tanımını programdaki satıra çevirir (set/tekrar şeması knowledge §4). */
export function toExercise(e: ExerciseDef, goal: GoalKey, level: Level): Exercise {
  const sc = scheme(goal, level, e.compound);
  return {
    name: e.name,
    sets: `${sc.sets} x ${sc.reps}`,
    rpe: sc.rpe,
    // Plana yazılır: üretildiği andaki dilde kalır
    start: t('sport.gen.start'),
    note: exerciseNote(e) ?? '',
  };
}

export type StyleOptionsInput = {
  style: ProgramStyle;
  place: Place;
  level: Level;
  goal: GoalKey;
  /** Ağrıyan / korunması gereken bölgeler — güvenlik filtresi. Varsayılan boş. */
  cautions?: Caution[];
  /** Varsayılan 'none' — kardiyo sorusu kurulumdan kalktı. */
  cardio?: CardioPref;
};

/**
 * Önizlemede gösterilecek alternatif günleri üretir.
 *
 * `full` → 4 versiyon ("Versiyon 1…4", hepsi tek slot).
 * `upperLower` → 3 üst + 3 alt ("Üst 1", "Alt 1", "Üst 2"…).
 * `bodyPart` → her bölge için 2 seçenek.
 *
 * Her slot bağımsız seçilir; seçimlerden program kurmak için
 * `buildProgramFromOptions` kullanılır.
 */
export function generateOptions(o: StyleOptionsInput): DayOption[] {
  const cautions = o.cautions ?? [];
  const pool = EXERCISES.filter(
    (e) =>
      e.muscle !== 'cardio' &&
      equipmentAllowed(e, o.place) &&
      levelAllowed(e, o.level) &&
      cautionAllowed(e, cautions)
  );

  const plans = STYLE_PLANS[o.style];
  const maxVersions = plans.reduce((n, p) => Math.max(n, p.versions), 0);
  const cardio = cardioLine(o.cardio ?? DEFAULT_CARDIO);
  const out: DayOption[] = [];

  for (let v = 0; v < maxVersions; v++) {
    for (const plan of plans) {
      if (v >= plan.versions) continue;
      const taken = newTaken();
      const picked: ExerciseDef[] = [];
      for (const g of plan.groups) {
        picked.push(...pickForGroup(pool, g.group, g.count, v, taken));
      }
      // Havuz o bölge için hiç hareket vermiyorsa (ör. sadece vücut ağırlığı +
      // Kolay seçildiğinde omuz) boş gün önerilmez; o slot listeden düşer.
      if (!picked.length) continue;

      out.push({
        slot: plan.slot,
        // Yalnızca önizleme etiketi (saklanmaz); `dayName` ise veri, Türkçe kalır
        label: t('sport.slotLabel', { base: t(`sport.slot.${plan.slot}`), n: v + 1 }),
        day: {
          day: plan.dayName,
          exercises: picked.map((e) => toExercise(e, o.goal, o.level)),
          cardio,
        },
      });
    }
  }

  return out;
}

/**
 * Seçilen seçeneklerden haftalık programı kurar.
 *
 * Slotlar stilin dönüşüm sırasıyla sıralanır; bir slot için birden fazla
 * seçenek işaretlendiyse haftaya dönüşümlü dağıtılır.
 */
export function buildProgramFromOptions(o: {
  style: ProgramStyle;
  daysPerWeek: number;
  picks: DayOption[];
}): TrainingDay[] {
  const order = slotsForStyle(o.style);
  const bySlot = new Map<DaySlot, DayOption[]>();
  for (const slot of order) {
    const list = o.picks.filter((p) => p.slot === slot);
    if (list.length) bySlot.set(slot, list);
  }

  const active = order.filter((s) => bySlot.has(s));
  if (!active.length || o.daysPerWeek <= 0) return [];

  const seen = new Map<DaySlot, number>();
  const days: TrainingDay[] = [];

  for (let i = 0; i < o.daysPerWeek; i++) {
    const slot = active[i % active.length];
    const list = bySlot.get(slot)!;
    const n = seen.get(slot) ?? 0;
    seen.set(slot, n + 1);
    const opt = list[n % list.length];
    days.push({
      day: `${i + 1}. ${opt.day.day}`,
      exercises: opt.day.exercises.map((e) => ({ ...e })),
      cardio: opt.day.cardio,
    });
  }

  return days;
}

/* ---- Disiplin önerileri: pilates ve kalistenik ---- */

/** Öneri programın kimliği; programPresets bu anahtarlarla eşleşir. */
export type DisciplineKey = 'pilatesMat' | 'pilatesReformer' | 'calisthenicsFull' | 'calisthenicsSplit';

type DisciplineDay = { name: string; groups: { group: GroupKey; count: number }[] };

/**
 * Disiplin günleri: hangi gruptan kaç hareket. Set/tekrar `scheme()` ile gelir
 * (knowledge §4); burada yalnızca gün yapısı yazılı.
 */
const DISCIPLINE_DAYS: Record<DisciplineKey, DisciplineDay[]> = {
  calisthenicsFull: [
    {
      name: 'Tüm Vücut',
      groups: [
        { group: 'chest', count: 2 },
        { group: 'back', count: 2 },
        { group: 'legUpper', count: 2 },
        { group: 'shoulder', count: 1 },
        { group: 'triceps', count: 1 },
        { group: 'core', count: 2 },
      ],
    },
  ],
  calisthenicsSplit: [
    {
      name: 'Üst Vücut',
      groups: [
        { group: 'chest', count: 2 },
        { group: 'back', count: 2 },
        { group: 'shoulder', count: 1 },
        { group: 'triceps', count: 2 },
      ],
    },
    { name: 'Alt Vücut', groups: [{ group: 'legUpper', count: 3 }, { group: 'calf', count: 1 }] },
    { name: 'Core', groups: [{ group: 'core', count: 4 }] },
  ],
  pilatesMat: [{ name: 'Mat', groups: [{ group: 'core', count: 4 }, { group: 'legUpper', count: 2 }] }],
  pilatesReformer: [
    {
      name: 'Reformer',
      groups: [{ group: 'core', count: 3 }, { group: 'legUpper', count: 2 }, { group: 'back', count: 1 }],
    },
  ],
};

/**
 * Disiplin programı. `pool` disiplinin hareket havuzu (pilates ya da vücut
 * ağırlığı); seviye ve sakatlık filtresi burada uygulanır. Gün sayısı kadar gün
 * şablonlardan sırayla kurulur; her gün kendi versiyonunu alır.
 */
export function generateDisciplineProgram(o: {
  key: DisciplineKey;
  daysPerWeek: number;
  pool: ExerciseDef[];
  level: Level;
  goal: GoalKey;
  cautions?: Caution[];
}): TrainingDay[] {
  const cautions = o.cautions ?? [];
  const pool = o.pool.filter((e) => levelAllowed(e, o.level) && cautionAllowed(e, cautions));
  const tpl = DISCIPLINE_DAYS[o.key];
  const days: TrainingDay[] = [];
  for (let i = 0; i < o.daysPerWeek; i++) {
    const d = tpl[i % tpl.length];
    const taken = newTaken();
    const picked: ExerciseDef[] = [];
    for (const g of d.groups) picked.push(...pickForGroup(pool, g.group, g.count, i, taken));
    if (!picked.length) continue;
    days.push({
      day: `${i + 1}. ${d.name}`,
      exercises: picked.map((e) => toExercise(e, o.goal, o.level)),
      cardio: null,
    });
  }
  return days;
}

/** Tercihe uygun kardiyo şablonu. */
export function generateCardio(pref: CardioPref, goal: GoalKey): CardioType[] {
  if (pref === 'none') return [];

  if (pref === 'hiit') {
    // Plana yazılır: üretildiği andaki dilde kalır. Süreler ve oranlar değişmez.
    return [
      {
        type: t('sport.cardio.hiit'),
        steps: [
          {
            part: t('sport.cardio.warmup'),
            time: t('sport.minutes', { n: 5 }),
            setting: t('sport.cardio.easyPace'),
            note: t('sport.cardio.warmupNote'),
          },
          {
            part: t('sport.cardio.intervals'),
            time: t('sport.cardio.rounds', { n: 8 }),
            setting: t('sport.cardio.intervalSetting'),
            note: t('sport.cardio.intervalNote'),
          },
          {
            part: t('sport.cardio.cooldown'),
            time: t('sport.minutes', { n: 5 }),
            setting: t('sport.cardio.slowPace'),
            note: t('sport.cardio.cooldownNote'),
          },
        ],
      },
    ];
  }

  const minutes = t('sport.minutes', {
    n: pref === 'moderate' ? (goal === 'lose' ? '25–35' : '25') : '15–20',
  });
  return [
    {
      type: pref === 'moderate' ? t('sport.cardio.fatBurn') : t('sport.cardio.recovery'),
      steps: [
        {
          part: t('sport.cardio.warmup'),
          time: t('sport.minutes', { n: 5 }),
          setting: t('sport.cardio.easyPace'),
          note: t('sport.cardio.warmupNote'),
        },
        {
          part: t('sport.cardio.main'),
          time: minutes,
          setting: t('sport.cardio.mainSetting'),
          note: t('sport.cardio.mainNote'),
        },
        {
          part: t('sport.cardio.cooldown'),
          time: t('sport.minutes', { n: 5 }),
          setting: t('sport.cardio.slowPace'),
          note: t('sport.cardio.cooldownNote'),
        },
      ],
    },
  ];
}

/** Hedefe, seviyeye ve tercihlere göre kişisel antrenman notları. */
export function generateNotes(opts: ProgramOptions): string[] {
  const notes: string[] = [];

  // Notlar plana YAZILIR — üretildiği andaki dilde kalır. Koşullar ve sayılar değişmedi.
  notes.push(
    opts.level === 'beginner'
      ? t('sport.note.beginner')
      : opts.level === 'advanced'
      ? t('sport.note.advanced')
      : t('sport.note.intermediate')
  );

  if (opts.goal === 'lose') {
    notes.push(t('sport.note.loseStrength'));
    notes.push(t('sport.note.loseCardio'));
  }
  if (opts.goal === 'muscle' || opts.goal === 'gain') {
    notes.push(t('sport.note.muscleProgress'));
    notes.push(t('sport.note.muscleReserve'));
  }
  if (opts.goal === 'maintain') {
    notes.push(t('sport.note.maintain'));
  }

  const emphasis = opts.emphasis ?? [];
  const cautions = opts.cautions ?? [];

  if (emphasis.length) {
    notes.push(
      t('sport.note.emphasis', {
        list: emphasis.map((m) => MUSCLE_LABELS[m]).join(t('sport.listSep')),
      })
    );
  }

  if (cautions.length) {
    notes.push(t('sport.note.cautions'));
  }

  notes.push(
    (opts.minutes ?? DEFAULT_MINUTES) <= 30 ? t('sport.note.restShort') : t('sport.note.rest')
  );
  notes.push(t('sport.note.fatigueVsPain'));

  if (opts.daysPerWeek >= 5) {
    notes.push(t('sport.note.sleep'));
  }

  return notes;
}

/**
 * Düz metin programı okur.
 *   Push
 *   - Bench Press | 3 x 8-12 | RPE 7 | bar + 10 kg | not
 */
export function parseProgramText(text: string): TrainingDay[] {
  const days: TrainingDay[] = [];
  let current: TrainingDay | null = null;

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;

    if (/^[-•*]/.test(line)) {
      if (!current) {
        current = { day: `${days.length + 1}. Gün`, exercises: [], cardio: null };
        days.push(current);
      }
      const parts = line.replace(/^[-•*]\s*/, '').split('|').map((x) => x.trim());
      current.exercises.push({
        name: parts[0] ?? '',
        sets: parts[1] ?? '',
        rpe: (parts[2] ?? '').replace(/^rpe\s*/i, ''),
        start: parts[3] ?? '',
        note: parts[4] ?? '',
      });
      continue;
    }

    current = { day: `${days.length + 1}. ${line}`, exercises: [], cardio: null };
    days.push(current);
  }

  return days.filter((d) => d.exercises.length > 0);
}

/**
 * Program üreticinin ve program düzenleyicinin kullandığı hareket havuzu.
 *
 * ## `kcalPerMin` değerleri nereden geliyor
 *
 * Her hareketin dakikada yaktığı kalori, MET (metabolik eşdeğer) tablolarından
 * türetiliyor — kaynak: Ainsworth ve ark., *Compendium of Physical Activities*
 * (2011), yani standart literatür. Çeviri formülü:
 *
 *     kcal/dk = MET × 3.5 × kilo(kg) / 200
 *
 * Havuzdaki sayılar **70 kg'lık bir yetişkin** içindir. Kullanıcının kilosu
 * farklıysa `src/calories.ts` bunu opsiyonel `weightKg` parametresiyle
 * ölçekliyor (harcama kiloyla doğru orantılı) — parametre verilmezse 70 kg
 * varsayımı sürer. Bu kiloda çarpan
 * `MET × 1.225`'e sadeleşir. Örnek: tenis (MET 7.3) → 8.9 kcal/dk,
 * tempolu yürüyüş (MET 3.5) → 4.3 kcal/dk, koşu 10 km/sa (MET 10.0) →
 * 12.3 kcal/dk. Rekreasyonel ve yarışma temposu ayrı MET'lere sahip
 * sporlarda (voleybol, badminton, squash) günlük hayatta yapılan tempoya
 * yakın olan seçildi — amaç abartmamak.
 *
 * Ağırlık hareketlerinin her birine tek tek değer yazılmadı; bunlar
 * `kcalPerMinOf()` içinde kalıba göre çözülüyor (yine direnç antrenmanı
 * MET'leri: hafif/orta 3.5, yoğun 6.0). Alan opsiyonel olduğu için havuzdaki
 * bir harekete sonradan kendi değerini yazmak bu varsayılanı eziyor.
 *
 * `knowledge/` altında MET tablosu yok — bu sayılar uzman imzası beklemeli.
 */

import { getLocale, hasKey, t } from './i18n';

/**
 * Anahtarı verilen etiket tablosu. Değerler `get` ile okunur: `t()` modül
 * yüklenirken değil, her erişimde çağrılır — dil değişince etiket de değişir.
 * Böylece `MUSCLE_LABELS[m]` gibi eski çağrılar olduğu gibi çalışmaya devam eder.
 */
function labelMap<K extends string>(keys: readonly K[], prefix: string): Record<K, string> {
  const out = {} as Record<K, string>;
  for (const k of keys) {
    Object.defineProperty(out, k, { enumerable: true, get: () => t(`${prefix}${k}`) });
  }
  return out;
}

export type Muscle =
  | 'chest'
  | 'back'
  | 'trap'
  | 'shoulder'
  | 'biceps'
  | 'triceps'
  | 'forearm'
  | 'quad'
  | 'ham'
  | 'glute'
  | 'calf'
  | 'core'
  | 'cardio';

/** Kas grubu adları — metinler `sport.muscle.*` (tr: Göğüs, Sırt, Trapez…). */
export const MUSCLE_LABELS: Record<Muscle, string> = labelMap<Muscle>(
  ['chest', 'back', 'trap', 'shoulder', 'biceps', 'triceps', 'forearm', 'quad', 'ham', 'glute', 'calf', 'core', 'cardio'],
  'sport.muscle.'
);

export function muscleLabel(m: Muscle): string {
  return MUSCLE_LABELS[m];
}

/** Menüde ve seçicide gösterim sırası. */
export const MUSCLE_ORDER: Muscle[] = [
  'chest',
  'back',
  'shoulder',
  'trap',
  'biceps',
  'triceps',
  'forearm',
  'quad',
  'ham',
  'glute',
  'calf',
  'core',
  'cardio',
];

export type Equipment =
  | 'barbell'
  | 'dumbbell'
  | 'machine'
  | 'cable'
  | 'kettlebell'
  | 'band'
  | 'bodyweight';

/** Ekipman adları — metinler `sport.equip.*` (tr: Halter, Dambıl, Makine…). */
export const EQUIPMENT_LABELS: Record<Equipment, string> = labelMap<Equipment>(
  ['barbell', 'dumbbell', 'machine', 'cable', 'kettlebell', 'band', 'bodyweight'],
  'sport.equip.'
);

/** Hareket kalıbı — tüm vücut günlerini dengeli kurmak için kullanılıyor. */
export type Pattern = 'push' | 'pull' | 'squat' | 'hinge' | 'lunge' | 'carry' | 'isolation' | 'core';

export type ExerciseDef = {
  id: string;
  name: string;
  muscle: Muscle;
  equipment: Equipment;
  pattern: Pattern;
  /** Çok eklemli temel hareketler önce gelir. */
  compound: boolean;
  /** Yeni başlayana uygun mu. */
  beginner: boolean;
  /** Teknik olarak zor, ileri seviye. */
  advanced?: boolean;
  /** Belirli bir eklemi zorlayan hareketler — sakatlık filtresinde kullanılır. */
  stress?: ('knee' | 'lowBack' | 'shoulder' | 'elbow' | 'wrist')[];
  note?: string;
  /**
   * Dakikada yakılan ortalama kalori, 70 kg'lık yetişkin için (MET × 1.225).
   * Boşsa `kcalPerMinOf()` kalıba/ekipmana göre bir varsayılan döner —
   * bu yüzden alan opsiyonel, dosya başındaki açıklamaya bak.
   */
  kcalPerMin?: number;
};

export const EXERCISES: ExerciseDef[] = [
  // ---- Göğüs -------------------------------------------------------------
  { id: 'benchpress', name: 'Bench Press', muscle: 'chest', equipment: 'barbell', pattern: 'push', compound: true, beginner: true, stress: ['shoulder'], note: 'Güvenlik pimi ya da spotter kullan' },
  { id: 'inclinebb', name: 'Eğimli Bench Press', muscle: 'chest', equipment: 'barbell', pattern: 'push', compound: true, beginner: false, stress: ['shoulder'] },
  { id: 'declinebb', name: 'Alt Eğimli Bench Press', muscle: 'chest', equipment: 'barbell', pattern: 'push', compound: true, beginner: false, stress: ['shoulder'] },
  { id: 'dbpress', name: 'Dumbbell Göğüs Press', muscle: 'chest', equipment: 'dumbbell', pattern: 'push', compound: true, beginner: true, stress: ['shoulder'] },
  { id: 'incline', name: 'Eğimli Dumbbell Press', muscle: 'chest', equipment: 'dumbbell', pattern: 'push', compound: true, beginner: true, stress: ['shoulder'] },
  { id: 'machinepress', name: 'Machine Chest Press', muscle: 'chest', equipment: 'machine', pattern: 'push', compound: true, beginner: true },
  { id: 'smithpress', name: 'Smith Machine Göğüs Press', muscle: 'chest', equipment: 'machine', pattern: 'push', compound: true, beginner: true, stress: ['shoulder'] },
  { id: 'fly', name: 'Pec Deck (Fly)', muscle: 'chest', equipment: 'machine', pattern: 'isolation', compound: false, beginner: true },
  { id: 'cablefly', name: 'Cable Fly', muscle: 'chest', equipment: 'cable', pattern: 'isolation', compound: false, beginner: true },
  { id: 'dbfly', name: 'Dumbbell Fly', muscle: 'chest', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: true, stress: ['shoulder'] },
  { id: 'pushup', name: 'Şınav', muscle: 'chest', equipment: 'bodyweight', pattern: 'push', compound: true, beginner: true },
  { id: 'inclinepushup', name: 'Yüksek Destekli Şınav', muscle: 'chest', equipment: 'bodyweight', pattern: 'push', compound: true, beginner: true, note: 'Şınav zorsa buradan başla' },
  { id: 'diamondpushup', name: 'Elmas Şınav', muscle: 'chest', equipment: 'bodyweight', pattern: 'push', compound: true, beginner: false },
  { id: 'bandpress', name: 'Bantla Göğüs Press', muscle: 'chest', equipment: 'band', pattern: 'push', compound: true, beginner: true },

  // ---- Sırt --------------------------------------------------------------
  { id: 'latpulldown', name: 'Lat Pulldown', muscle: 'back', equipment: 'machine', pattern: 'pull', compound: true, beginner: true },
  { id: 'closelat', name: 'Dar Tutuş Lat Pulldown', muscle: 'back', equipment: 'machine', pattern: 'pull', compound: true, beginner: true },
  { id: 'barbellrow', name: 'Barbell Row', muscle: 'back', equipment: 'barbell', pattern: 'pull', compound: true, beginner: false, stress: ['lowBack'] },
  { id: 'pendlayrow', name: 'Pendlay Row', muscle: 'back', equipment: 'barbell', pattern: 'pull', compound: true, beginner: false, advanced: true, stress: ['lowBack'] },
  { id: 'tbarrow', name: 'T-Bar Row', muscle: 'back', equipment: 'machine', pattern: 'pull', compound: true, beginner: false, stress: ['lowBack'] },
  { id: 'seatedrow', name: 'Seated Cable Row', muscle: 'back', equipment: 'cable', pattern: 'pull', compound: true, beginner: true },
  { id: 'dbrow', name: 'Tek Kol Dumbbell Row', muscle: 'back', equipment: 'dumbbell', pattern: 'pull', compound: true, beginner: true },
  { id: 'chestsupportedrow', name: 'Göğüs Destekli Row', muscle: 'back', equipment: 'machine', pattern: 'pull', compound: true, beginner: true, note: 'Bel ağrısı varken güvenli seçenek' },
  { id: 'pullup', name: 'Barfiks', muscle: 'back', equipment: 'bodyweight', pattern: 'pull', compound: true, beginner: false },
  { id: 'chinup', name: 'Ters Tutuş Barfiks', muscle: 'back', equipment: 'bodyweight', pattern: 'pull', compound: true, beginner: false },
  { id: 'invertedrow', name: 'Ters Şınav (Inverted Row)', muscle: 'back', equipment: 'bodyweight', pattern: 'pull', compound: true, beginner: true },
  { id: 'bandrow', name: 'Bantla Row', muscle: 'back', equipment: 'band', pattern: 'pull', compound: true, beginner: true },
  { id: 'pullover', name: 'Dumbbell Pullover', muscle: 'back', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: true },
  { id: 'straightarm', name: 'Straight Arm Pulldown', muscle: 'back', equipment: 'cable', pattern: 'isolation', compound: false, beginner: true },
  { id: 'deadlift', name: 'Deadlift', muscle: 'back', equipment: 'barbell', pattern: 'hinge', compound: true, beginner: false, advanced: true, stress: ['lowBack'], note: 'Sırtı düz tut; ağırlığı yavaş artır' },
  { id: 'rackpull', name: 'Rack Pull', muscle: 'back', equipment: 'barbell', pattern: 'hinge', compound: true, beginner: false, stress: ['lowBack'] },
  { id: 'facepull', name: 'Face Pull', muscle: 'back', equipment: 'cable', pattern: 'isolation', compound: false, beginner: true, note: 'Omuz sağlığı için haftada 2 kez iyi gelir' },
  { id: 'backext', name: 'Bel Ekstansiyonu', muscle: 'back', equipment: 'bodyweight', pattern: 'hinge', compound: false, beginner: true },

  // ---- Trapez ------------------------------------------------------------
  { id: 'shrug', name: 'Dumbbell Shrug', muscle: 'trap', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: true },
  { id: 'bbshrug', name: 'Barbell Shrug', muscle: 'trap', equipment: 'barbell', pattern: 'isolation', compound: false, beginner: true },
  { id: 'upright', name: 'Upright Row', muscle: 'trap', equipment: 'cable', pattern: 'pull', compound: true, beginner: false, stress: ['shoulder'] },

  // ---- Omuz --------------------------------------------------------------
  { id: 'ohp', name: 'Dumbbell Shoulder Press', muscle: 'shoulder', equipment: 'dumbbell', pattern: 'push', compound: true, beginner: true },
  { id: 'bbohp', name: 'Barbell Omuz Press', muscle: 'shoulder', equipment: 'barbell', pattern: 'push', compound: true, beginner: false, stress: ['shoulder'] },
  { id: 'machineohp', name: 'Machine Shoulder Press', muscle: 'shoulder', equipment: 'machine', pattern: 'push', compound: true, beginner: true },
  { id: 'arnold', name: 'Arnold Press', muscle: 'shoulder', equipment: 'dumbbell', pattern: 'push', compound: true, beginner: false },
  { id: 'lateral', name: 'Lateral Raise', muscle: 'shoulder', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: true },
  { id: 'cablelateral', name: 'Cable Lateral Raise', muscle: 'shoulder', equipment: 'cable', pattern: 'isolation', compound: false, beginner: true },
  { id: 'frontraise', name: 'Front Raise', muscle: 'shoulder', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: true },
  { id: 'reardelt', name: 'Arka Omuz (Reverse Fly)', muscle: 'shoulder', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: true },
  { id: 'reardeltmachine', name: 'Reverse Pec Deck', muscle: 'shoulder', equipment: 'machine', pattern: 'isolation', compound: false, beginner: true },
  { id: 'pikepushup', name: 'Pike Şınav', muscle: 'shoulder', equipment: 'bodyweight', pattern: 'push', compound: true, beginner: false },
  { id: 'bandlateral', name: 'Bantla Lateral Raise', muscle: 'shoulder', equipment: 'band', pattern: 'isolation', compound: false, beginner: true },

  // ---- Biceps ------------------------------------------------------------
  { id: 'curl', name: 'Dumbbell Curl', muscle: 'biceps', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: true },
  { id: 'bbcurl', name: 'Barbell Curl', muscle: 'biceps', equipment: 'barbell', pattern: 'isolation', compound: false, beginner: true, stress: ['wrist'] },
  { id: 'hammer', name: 'Hammer Curl', muscle: 'biceps', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: true },
  { id: 'cablecurl', name: 'Cable Curl', muscle: 'biceps', equipment: 'cable', pattern: 'isolation', compound: false, beginner: true },
  { id: 'preacher', name: 'Preacher Curl', muscle: 'biceps', equipment: 'machine', pattern: 'isolation', compound: false, beginner: true },
  { id: 'inclinecurl', name: 'Eğimli Sehpada Curl', muscle: 'biceps', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: false },
  { id: 'concentration', name: 'Concentration Curl', muscle: 'biceps', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: true },
  { id: 'bandcurl', name: 'Bantla Curl', muscle: 'biceps', equipment: 'band', pattern: 'isolation', compound: false, beginner: true },

  // ---- Triceps -----------------------------------------------------------
  { id: 'pushdown', name: 'Rope Pushdown', muscle: 'triceps', equipment: 'cable', pattern: 'isolation', compound: false, beginner: true },
  { id: 'barpushdown', name: 'Bar Pushdown', muscle: 'triceps', equipment: 'cable', pattern: 'isolation', compound: false, beginner: true },
  { id: 'overheadext', name: 'Overhead Triceps Extension', muscle: 'triceps', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: true, stress: ['elbow'] },
  { id: 'skullcrusher', name: 'Skull Crusher', muscle: 'triceps', equipment: 'barbell', pattern: 'isolation', compound: false, beginner: false, stress: ['elbow'] },
  { id: 'closegrip', name: 'Dar Tutuş Bench Press', muscle: 'triceps', equipment: 'barbell', pattern: 'push', compound: true, beginner: false, stress: ['shoulder'] },
  { id: 'dips', name: 'Dips', muscle: 'triceps', equipment: 'bodyweight', pattern: 'push', compound: true, beginner: false, stress: ['shoulder'] },
  { id: 'benchdip', name: 'Sehpada Dips', muscle: 'triceps', equipment: 'bodyweight', pattern: 'push', compound: true, beginner: true, stress: ['shoulder'] },
  { id: 'kickback', name: 'Triceps Kickback', muscle: 'triceps', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: true },

  // ---- Önkol -------------------------------------------------------------
  { id: 'wristcurl', name: 'Bilek Curl', muscle: 'forearm', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: true, stress: ['wrist'] },
  { id: 'reversecurl', name: 'Ters Curl', muscle: 'forearm', equipment: 'barbell', pattern: 'isolation', compound: false, beginner: true },
  { id: 'farmer', name: 'Farmer Walk', muscle: 'forearm', equipment: 'dumbbell', pattern: 'carry', compound: true, beginner: true, note: 'Kavrama ve core için birebir' },

  // ---- Ön bacak ----------------------------------------------------------
  { id: 'squat', name: 'Barbell Squat', muscle: 'quad', equipment: 'barbell', pattern: 'squat', compound: true, beginner: false, stress: ['knee', 'lowBack'], note: 'Önce boş barla teknik çalış' },
  { id: 'frontsquat', name: 'Front Squat', muscle: 'quad', equipment: 'barbell', pattern: 'squat', compound: true, beginner: false, advanced: true, stress: ['knee', 'wrist'] },
  { id: 'hacksquat', name: 'Hack Squat', muscle: 'quad', equipment: 'machine', pattern: 'squat', compound: true, beginner: true, stress: ['knee'] },
  { id: 'legpress', name: 'Leg Press', muscle: 'quad', equipment: 'machine', pattern: 'squat', compound: true, beginner: true, stress: ['knee'] },
  { id: 'gobletsquat', name: 'Goblet Squat', muscle: 'quad', equipment: 'dumbbell', pattern: 'squat', compound: true, beginner: true, stress: ['knee'] },
  { id: 'kbgoblet', name: 'Kettlebell Goblet Squat', muscle: 'quad', equipment: 'kettlebell', pattern: 'squat', compound: true, beginner: true, stress: ['knee'] },
  { id: 'bulgarian', name: 'Bulgar Split Squat', muscle: 'quad', equipment: 'dumbbell', pattern: 'lunge', compound: true, beginner: false, stress: ['knee'] },
  { id: 'stepup', name: 'Step Up', muscle: 'quad', equipment: 'dumbbell', pattern: 'lunge', compound: true, beginner: true, stress: ['knee'] },
  { id: 'legext', name: 'Leg Extension', muscle: 'quad', equipment: 'machine', pattern: 'isolation', compound: false, beginner: true, stress: ['knee'] },
  { id: 'bwsquat', name: 'Vücut Ağırlığı Squat', muscle: 'quad', equipment: 'bodyweight', pattern: 'squat', compound: true, beginner: true, stress: ['knee'] },
  { id: 'wallsit', name: 'Duvar Oturuşu', muscle: 'quad', equipment: 'bodyweight', pattern: 'squat', compound: false, beginner: true, stress: ['knee'] },

  // ---- Arka bacak --------------------------------------------------------
  { id: 'rdl', name: 'Romanian Deadlift', muscle: 'ham', equipment: 'barbell', pattern: 'hinge', compound: true, beginner: false, stress: ['lowBack'] },
  { id: 'dbrdl', name: 'Dumbbell RDL', muscle: 'ham', equipment: 'dumbbell', pattern: 'hinge', compound: true, beginner: true, stress: ['lowBack'] },
  { id: 'legcurl', name: 'Leg Curl', muscle: 'ham', equipment: 'machine', pattern: 'isolation', compound: false, beginner: true },
  { id: 'seatedlegcurl', name: 'Oturarak Leg Curl', muscle: 'ham', equipment: 'machine', pattern: 'isolation', compound: false, beginner: true },
  { id: 'goodmorning', name: 'Good Morning', muscle: 'ham', equipment: 'barbell', pattern: 'hinge', compound: true, beginner: false, advanced: true, stress: ['lowBack'] },
  { id: 'nordic', name: 'Nordic Curl', muscle: 'ham', equipment: 'bodyweight', pattern: 'isolation', compound: false, beginner: false, advanced: true },
  { id: 'kbswing', name: 'Kettlebell Swing', muscle: 'ham', equipment: 'kettlebell', pattern: 'hinge', compound: true, beginner: false, stress: ['lowBack'] },

  // ---- Kalça -------------------------------------------------------------
  { id: 'hipthrust', name: 'Hip Thrust', muscle: 'glute', equipment: 'barbell', pattern: 'hinge', compound: true, beginner: true },
  { id: 'glutebridge', name: 'Glute Bridge', muscle: 'glute', equipment: 'bodyweight', pattern: 'hinge', compound: true, beginner: true },
  { id: 'lunge', name: 'Dumbbell Lunge', muscle: 'glute', equipment: 'dumbbell', pattern: 'lunge', compound: true, beginner: true, stress: ['knee'] },
  { id: 'walkinglunge', name: 'Yürüyen Lunge', muscle: 'glute', equipment: 'dumbbell', pattern: 'lunge', compound: true, beginner: false, stress: ['knee'] },
  { id: 'cablekickback', name: 'Cable Kickback', muscle: 'glute', equipment: 'cable', pattern: 'isolation', compound: false, beginner: true },
  { id: 'abduction', name: 'Abduction Makinesi', muscle: 'glute', equipment: 'machine', pattern: 'isolation', compound: false, beginner: true },
  { id: 'bandwalk', name: 'Bantla Yan Yürüyüş', muscle: 'glute', equipment: 'band', pattern: 'isolation', compound: false, beginner: true },

  // ---- Baldır ------------------------------------------------------------
  { id: 'calfraise', name: 'Ayakta Calf Raise', muscle: 'calf', equipment: 'machine', pattern: 'isolation', compound: false, beginner: true },
  { id: 'seatedcalf', name: 'Oturarak Calf Raise', muscle: 'calf', equipment: 'machine', pattern: 'isolation', compound: false, beginner: true },
  { id: 'bwcalf', name: 'Vücut Ağırlığı Calf Raise', muscle: 'calf', equipment: 'bodyweight', pattern: 'isolation', compound: false, beginner: true },

  // ---- Core --------------------------------------------------------------
  { id: 'plank', name: 'Plank', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: true },
  { id: 'sideplank', name: 'Yan Plank', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: true },
  { id: 'deadbug', name: 'Dead Bug', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: true, note: 'Bel ağrısı varken güvenli' },
  { id: 'cablecrunch', name: 'Cable Crunch', muscle: 'core', equipment: 'cable', pattern: 'core', compound: false, beginner: true },
  { id: 'crunch', name: 'Mekik (Crunch)', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: true },
  { id: 'legraise', name: 'Hanging Leg Raise', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: false },
  { id: 'lyingLegRaise', name: 'Yatarak Bacak Kaldırma', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: true },
  { id: 'russiantwist', name: 'Rus Twist', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: true },
  { id: 'abwheel', name: 'Ab Wheel', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: false, advanced: true, stress: ['lowBack'] },
  { id: 'woodchop', name: 'Cable Wood Chop', muscle: 'core', equipment: 'cable', pattern: 'core', compound: false, beginner: true },

  // ---- Kardiyo -----------------------------------------------------------
  // kcalPerMin: MET × 1.225 (70 kg) — MET'ler dosya başındaki açıklamada.
  { id: 'treadmill', name: 'Koşu bandı (tempolu yürüyüş)', muscle: 'cardio', equipment: 'machine', pattern: 'carry', compound: true, beginner: true, kcalPerMin: 4.3 },
  { id: 'bike', name: 'Bisiklet', muscle: 'cardio', equipment: 'machine', pattern: 'carry', compound: true, beginner: true, kcalPerMin: 8.6 },
  { id: 'elliptical', name: 'Eliptik', muscle: 'cardio', equipment: 'machine', pattern: 'carry', compound: true, beginner: true, kcalPerMin: 6.1 },
  { id: 'rower', name: 'Kürek (rowing)', muscle: 'cardio', equipment: 'machine', pattern: 'pull', compound: true, beginner: true, kcalPerMin: 8.6 },
  { id: 'stairs', name: 'Merdiven / stepper', muscle: 'cardio', equipment: 'machine', pattern: 'carry', compound: true, beginner: true, kcalPerMin: 11.0 },
  { id: 'jumprope', name: 'İp atlama', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: true, stress: ['knee'], kcalPerMin: 14.5 },
  { id: 'burpee', name: 'Burpee', muscle: 'cardio', equipment: 'bodyweight', pattern: 'push', compound: true, beginner: false, stress: ['knee'], kcalPerMin: 9.8 },
  { id: 'mountainclimber', name: 'Mountain Climber', muscle: 'cardio', equipment: 'bodyweight', pattern: 'core', compound: true, beginner: true, kcalPerMin: 9.8 },
  { id: 'walk', name: 'Açık havada yürüyüş', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: true, kcalPerMin: 4.3 },

  // ---- Göğüs (devam) -----------------------------------------------------
  { id: 'inclinedbfly', name: 'Eğimli Dumbbell Fly', muscle: 'chest', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: true, stress: ['shoulder'] },
  { id: 'lowcablefly', name: 'Alttan Cable Fly', muscle: 'chest', equipment: 'cable', pattern: 'isolation', compound: false, beginner: true },
  { id: 'highcablefly', name: 'Üstten Cable Fly', muscle: 'chest', equipment: 'cable', pattern: 'isolation', compound: false, beginner: true },
  { id: 'chestdip', name: 'Göğüs Dip', muscle: 'chest', equipment: 'bodyweight', pattern: 'push', compound: true, beginner: false, stress: ['shoulder'], note: 'Gövdeyi öne eğ' },
  { id: 'floorpress', name: 'Floor Press', muscle: 'chest', equipment: 'barbell', pattern: 'push', compound: true, beginner: true, note: 'Omuz ağrısı varken daha güvenli' },
  { id: 'svendpress', name: 'Svend Press', muscle: 'chest', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: true },
  { id: 'declinepushup', name: 'Ayak Yüksek Şınav', muscle: 'chest', equipment: 'bodyweight', pattern: 'push', compound: true, beginner: false },
  { id: 'kbfloorpress', name: 'Kettlebell Floor Press', muscle: 'chest', equipment: 'kettlebell', pattern: 'push', compound: true, beginner: true },

  // ---- Sırt (devam) ------------------------------------------------------
  { id: 'meadowsrow', name: 'Meadows Row', muscle: 'back', equipment: 'barbell', pattern: 'pull', compound: true, beginner: false, advanced: true, stress: ['lowBack'] },
  { id: 'seallrow', name: 'Seal Row', muscle: 'back', equipment: 'dumbbell', pattern: 'pull', compound: true, beginner: true, note: 'Bele yük binmez' },
  { id: 'widelat', name: 'Geniş Tutuş Lat Pulldown', muscle: 'back', equipment: 'machine', pattern: 'pull', compound: true, beginner: true },
  { id: 'neutrallat', name: 'Nötr Tutuş Lat Pulldown', muscle: 'back', equipment: 'machine', pattern: 'pull', compound: true, beginner: true },
  { id: 'onearmlat', name: 'Tek Kol Lat Pulldown', muscle: 'back', equipment: 'cable', pattern: 'pull', compound: true, beginner: true },
  { id: 'kbswingback', name: 'Kettlebell Swing', muscle: 'back', equipment: 'kettlebell', pattern: 'hinge', compound: true, beginner: false, stress: ['lowBack'] },
  { id: 'assistedpullup', name: 'Destekli Barfiks', muscle: 'back', equipment: 'machine', pattern: 'pull', compound: true, beginner: true, note: 'Barfiks zorsa buradan başla' },

  // ---- Omuz (devam) ------------------------------------------------------
  { id: 'arnoldpress', name: 'Arnold Press', muscle: 'shoulder', equipment: 'dumbbell', pattern: 'push', compound: true, beginner: false },
  { id: 'machinelateral', name: 'Lateral Raise Makinesi', muscle: 'shoulder', equipment: 'machine', pattern: 'isolation', compound: false, beginner: true },
  { id: 'reversepecdeck', name: 'Ters Pec Deck', muscle: 'shoulder', equipment: 'machine', pattern: 'isolation', compound: false, beginner: true },
  { id: 'facepullband', name: 'Bantla Face Pull', muscle: 'shoulder', equipment: 'band', pattern: 'pull', compound: false, beginner: true, note: 'Omuz sağlığı için ısınmada da iyi' },
  { id: 'landminepress', name: 'Landmine Press', muscle: 'shoulder', equipment: 'barbell', pattern: 'push', compound: true, beginner: true, note: 'Omuz ağrısı varken daha rahat' },
  { id: 'kbpress', name: 'Kettlebell Omuz Press', muscle: 'shoulder', equipment: 'kettlebell', pattern: 'push', compound: true, beginner: true },

  // ---- Trapez (devam) ----------------------------------------------------
  { id: 'dbshrug', name: 'Dumbbell Shrug', muscle: 'trap', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: true },
  { id: 'cableshrug', name: 'Cable Shrug', muscle: 'trap', equipment: 'cable', pattern: 'isolation', compound: false, beginner: true },
  { id: 'farmerwalk', name: 'Farmer Walk', muscle: 'trap', equipment: 'dumbbell', pattern: 'carry', compound: true, beginner: true },
  { id: 'uprightrow', name: 'Upright Row', muscle: 'trap', equipment: 'barbell', pattern: 'pull', compound: true, beginner: false, stress: ['shoulder'] },

  // ---- Biceps (devam) ----------------------------------------------------
  { id: 'spidercurl', name: 'Spider Curl', muscle: 'biceps', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: false },
  { id: 'machinecurl', name: 'Curl Makinesi', muscle: 'biceps', equipment: 'machine', pattern: 'isolation', compound: false, beginner: true },
  { id: 'dragcurl', name: 'Drag Curl', muscle: 'biceps', equipment: 'barbell', pattern: 'isolation', compound: false, beginner: false },

  // ---- Triceps (devam) ---------------------------------------------------
  { id: 'overheadcable', name: 'Tepeden Cable Triceps', muscle: 'triceps', equipment: 'cable', pattern: 'isolation', compound: false, beginner: true, stress: ['elbow'] },
  { id: 'ropepushdown', name: 'Halatla Pushdown', muscle: 'triceps', equipment: 'cable', pattern: 'isolation', compound: false, beginner: true },
  { id: 'jmpress', name: 'JM Press', muscle: 'triceps', equipment: 'barbell', pattern: 'push', compound: true, beginner: false, advanced: true, stress: ['elbow'] },
  { id: 'bandpushdown', name: 'Bantla Pushdown', muscle: 'triceps', equipment: 'band', pattern: 'isolation', compound: false, beginner: true },

  // ---- Önkol (devam) -----------------------------------------------------
  { id: 'reversewrist', name: 'Ters Wrist Curl', muscle: 'forearm', equipment: 'dumbbell', pattern: 'isolation', compound: false, beginner: true, stress: ['wrist'] },
  { id: 'platepinch', name: 'Plaka Sıkma (pinch)', muscle: 'forearm', equipment: 'bodyweight', pattern: 'carry', compound: false, beginner: true },
  { id: 'deadhang', name: 'Bara Asılma', muscle: 'forearm', equipment: 'bodyweight', pattern: 'carry', compound: false, beginner: true },

  // ---- Ön bacak (devam) --------------------------------------------------
  { id: 'pendulumsquat', name: 'Pendulum Squat', muscle: 'quad', equipment: 'machine', pattern: 'squat', compound: true, beginner: true, stress: ['knee'] },
  { id: 'splitsquat', name: 'Bulgar Split Squat', muscle: 'quad', equipment: 'dumbbell', pattern: 'lunge', compound: true, beginner: false, stress: ['knee'] },
  { id: 'sissysquat', name: 'Sissy Squat', muscle: 'quad', equipment: 'bodyweight', pattern: 'squat', compound: false, beginner: false, advanced: true, stress: ['knee'] },

  // ---- Arka bacak (devam) ------------------------------------------------
  { id: 'singlerdl', name: 'Tek Bacak RDL', muscle: 'ham', equipment: 'dumbbell', pattern: 'hinge', compound: true, beginner: false, stress: ['lowBack'] },

  // ---- Kalça (devam) -----------------------------------------------------
  { id: 'hipthrustmachine', name: 'Hip Thrust Makinesi', muscle: 'glute', equipment: 'machine', pattern: 'hinge', compound: true, beginner: true },
  { id: 'gluteBridge', name: 'Glute Bridge', muscle: 'glute', equipment: 'bodyweight', pattern: 'hinge', compound: false, beginner: true },
  { id: 'reverselunge', name: 'Geri Lunge', muscle: 'glute', equipment: 'dumbbell', pattern: 'lunge', compound: true, beginner: true, stress: ['knee'] },
  { id: 'curtsy', name: 'Curtsy Lunge', muscle: 'glute', equipment: 'dumbbell', pattern: 'lunge', compound: true, beginner: false, stress: ['knee'] },
  { id: 'frogpump', name: 'Frog Pump', muscle: 'glute', equipment: 'bodyweight', pattern: 'hinge', compound: false, beginner: true },

  // ---- Baldır (devam) ----------------------------------------------------
  { id: 'legpresscalf', name: 'Leg Press Calf Raise', muscle: 'calf', equipment: 'machine', pattern: 'isolation', compound: false, beginner: true },
  { id: 'singlecalf', name: 'Tek Bacak Calf Raise', muscle: 'calf', equipment: 'bodyweight', pattern: 'isolation', compound: false, beginner: true },
  { id: 'donkeycalf', name: 'Donkey Calf Raise', muscle: 'calf', equipment: 'machine', pattern: 'isolation', compound: false, beginner: false },

  // ---- Core (devam) ------------------------------------------------------
  { id: 'hollowhold', name: 'Hollow Hold', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: false },
  { id: 'palloff', name: 'Pallof Press', muscle: 'core', equipment: 'cable', pattern: 'core', compound: false, beginner: true, note: 'Bel için güvenli, anti-rotasyon' },
  { id: 'birddog', name: 'Bird Dog', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: true, note: 'Bel ağrısı varken güvenli' },
  { id: 'bicyclecrunch', name: 'Bisiklet Mekik', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: true },
  { id: 'toestobar', name: 'Toes to Bar', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: false, advanced: true },
  { id: 'farmercarrycore', name: 'Tek Taraflı Taşıma', muscle: 'core', equipment: 'kettlebell', pattern: 'carry', compound: true, beginner: true },

  // ---- Kardiyo (devam) ---------------------------------------------------
  { id: 'inclinewalk', name: 'Eğimli yürüyüş', muscle: 'cardio', equipment: 'machine', pattern: 'carry', compound: true, beginner: true, note: 'Diz dostu yağ yakma seçeneği', kcalPerMin: 6.5 },
  { id: 'run', name: 'Koşu', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: false, stress: ['knee'], kcalPerMin: 12.3 },
  { id: 'sprint', name: 'Sprint (interval)', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: false, advanced: true, stress: ['knee'], kcalPerMin: 14.7 },
  { id: 'swim', name: 'Yüzme', muscle: 'cardio', equipment: 'bodyweight', pattern: 'pull', compound: true, beginner: true, note: 'Eklem dostu', kcalPerMin: 9.8 },
  { id: 'battlerope', name: 'Battle Rope', muscle: 'cardio', equipment: 'bodyweight', pattern: 'pull', compound: true, beginner: false, kcalPerMin: 9.8 },
  { id: 'sled', name: 'Kızak itme (sled)', muscle: 'cardio', equipment: 'machine', pattern: 'carry', compound: true, beginner: false, kcalPerMin: 9.8 },
  { id: 'kbswingcardio', name: 'Kettlebell Swing (kardiyo)', muscle: 'cardio', equipment: 'kettlebell', pattern: 'hinge', compound: true, beginner: false, stress: ['lowBack'], kcalPerMin: 9.8 }, // MET 8.0, kettlebell devre çalışması
  { id: 'jumpingjack', name: 'Jumping Jack', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: true, kcalPerMin: 9.8 },
  { id: 'highknees', name: 'Yüksek Diz Koşusu', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: true, stress: ['knee'], kcalPerMin: 9.8 },
  { id: 'boxjump', name: 'Box Jump', muscle: 'cardio', equipment: 'bodyweight', pattern: 'squat', compound: true, beginner: false, advanced: true, stress: ['knee'], kcalPerMin: 9.8 },

  // ---- Kardiyo: günlük hayat sporları ------------------------------------
  // Salonda değil, hayatın içinde yapılan sporlar. Hepsi `muscle: 'cardio'`,
  // bu yüzden program düzenleyicide set/tekrar yerine süre sorulur.
  // kcalPerMin = MET × 1.225 (70 kg); parantezdeki MET kaynak değeri.
  { id: 'tennis', name: 'Tenis', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: true, stress: ['knee'], kcalPerMin: 8.9 }, // MET 7.3
  { id: 'padel', name: 'Padel', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: true, stress: ['knee'], kcalPerMin: 8.3 }, // MET 6.8
  { id: 'scuba', name: 'Dalış (scuba)', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: false, kcalPerMin: 8.6 }, // MET 7.0
  { id: 'freedive', name: 'Serbest dalış (apnea)', muscle: 'cardio', equipment: 'bodyweight', pattern: 'pull', compound: true, beginner: false, advanced: true, kcalPerMin: 6.1 }, // MET 5.0
  { id: 'football', name: 'Futbol', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: true, stress: ['knee'], kcalPerMin: 8.6 }, // MET 7.0
  { id: 'basketball', name: 'Basketbol', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: true, stress: ['knee'], kcalPerMin: 9.8 }, // MET 8.0
  { id: 'volleyball', name: 'Voleybol', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: true, stress: ['knee'], kcalPerMin: 5.5 }, // MET 4.5, rekreasyonel
  { id: 'badminton', name: 'Badminton', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: true, kcalPerMin: 5.5 }, // MET 4.5, sosyal tempo
  { id: 'tabletennis', name: 'Masa tenisi', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: true, kcalPerMin: 4.9 }, // MET 4.0
  { id: 'squash', name: 'Squash', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: false, stress: ['knee'], kcalPerMin: 12.3 }, // MET 10.0
  { id: 'ski', name: 'Kayak (alpin)', muscle: 'cardio', equipment: 'bodyweight', pattern: 'squat', compound: true, beginner: false, stress: ['knee'], kcalPerMin: 6.5 }, // MET 5.3
  { id: 'snowboard', name: 'Snowboard', muscle: 'cardio', equipment: 'bodyweight', pattern: 'squat', compound: true, beginner: false, stress: ['knee'], kcalPerMin: 6.5 }, // MET 5.3
  { id: 'surf', name: 'Sörf', muscle: 'cardio', equipment: 'bodyweight', pattern: 'pull', compound: true, beginner: false, kcalPerMin: 3.7 }, // MET 3.0, bekleme dahil
  { id: 'skating', name: 'Paten', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: false, stress: ['knee'], kcalPerMin: 8.6 }, // MET 7.0
  { id: 'dance', name: 'Dans', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: true, kcalPerMin: 5.5 }, // MET 4.5, sosyal dans
  { id: 'trekking', name: 'Doğa yürüyüşü (trekking)', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: true, kcalPerMin: 7.4 }, // MET 6.0
  { id: 'outdoorbike', name: 'Bisiklet (açık hava)', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: true, kcalPerMin: 8.3 }, // MET 6.8, 16–19 km/sa
  { id: 'bouldering', name: 'Tırmanma (bouldering)', muscle: 'cardio', equipment: 'bodyweight', pattern: 'pull', compound: true, beginner: false, kcalPerMin: 7.1 }, // MET 5.8
  { id: 'boxing', name: 'Boks', muscle: 'cardio', equipment: 'bodyweight', pattern: 'push', compound: true, beginner: false, kcalPerMin: 9.6 }, // MET 7.8, antrenman
  { id: 'pilates', name: 'Pilates', muscle: 'cardio', equipment: 'bodyweight', pattern: 'core', compound: true, beginner: true, kcalPerMin: 3.7 }, // MET 3.0
  { id: 'yoga', name: 'Yoga', muscle: 'cardio', equipment: 'bodyweight', pattern: 'core', compound: true, beginner: true, kcalPerMin: 3.1 }, // MET 2.5, hatha
  { id: 'openwaterrow', name: 'Kürek (açık su)', muscle: 'cardio', equipment: 'bodyweight', pattern: 'pull', compound: true, beginner: false, kcalPerMin: 8.6 }, // MET 7.0
  { id: 'canoe', name: 'Kano / kayak (su)', muscle: 'cardio', equipment: 'bodyweight', pattern: 'pull', compound: true, beginner: true, kcalPerMin: 6.1 }, // MET 5.0
  { id: 'golf', name: 'Golf (yürüyerek)', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: true, kcalPerMin: 5.3 }, // MET 4.3, sopaları taşıyarak
  { id: 'horseriding', name: 'At binme', muscle: 'cardio', equipment: 'bodyweight', pattern: 'carry', compound: true, beginner: false, kcalPerMin: 6.7 }, // MET 5.5
];

export function exerciseById(id: string): ExerciseDef | undefined {
  return EXERCISES.find((e) => e.id === id);
}

/**
 * Ada göre hareket. Programda saklanan satırlar yalnızca ad taşıdığı için
 * (TrainingDay > Exercise'ta id yok) animasyon bu yoldan çözülür.
 */
const BY_NAME = new Map<string, ExerciseDef>();
for (const e of EXERCISES) {
  const key = e.name.trim().toLocaleLowerCase('tr-TR');
  if (!BY_NAME.has(key)) BY_NAME.set(key, e);
}

export function exerciseByName(name: string): ExerciseDef | undefined {
  return BY_NAME.get(name.trim().toLocaleLowerCase('tr-TR'));
}

/**
 * Ekranda görünecek hareket adı. `name` programda ve salon seanslarında
 * saklanan anahtardır (havuzdaki Türkçe/İngilizce ad) — o değişmez. Havuzdaki
 * bir hareketin çevirisi varsa (`sport.ex.<id>`) çeviri, yoksa (çoğu zaten
 * uluslararası İngilizce ad ya da kullanıcının kendi yazdığı ad) olduğu gibi döner.
 */
export function exerciseName(name: string): string {
  const def = exerciseByName(name);
  if (!def) return name;
  const key = `sport.ex.${def.id}`;
  return hasKey(key) ? t(key) : name;
}

/** Hareketin kısa notu, geçerli dilde. Not yoksa undefined. */
export function exerciseNote(ex: ExerciseDef): string | undefined {
  if (!ex.note) return undefined;
  const key = `sport.exnote.${ex.id}`;
  return hasKey(key) ? t(key) : ex.note;
}

/**
 * Alanı doldurulmamış hareketler için dakikada yakılan kalori varsayılanları —
 * 70 kg, direnç antrenmanı MET'lerinden (hafif/orta 3.5, yoğun 6.0) türetildi.
 * Büyük kas grubunu çalıştıran bileşik hareketler yukarıda, izolasyon aşağıda.
 */
const KCAL_DEFAULTS = {
  /** Kardiyo ama değeri yazılmamış — orta tempo (MET 6.0). */
  cardio: 7.4,
  /**
   * Halter / vücut ağırlığı bileşik hareket: squat, deadlift, barfiks (MET 5.0).
   * Önceden MET 6.0 yazıyordu; compendium'da 6.0 "powerlifting / body building,
   * **yoğun** efor" satırı. Ortalama kullanıcının seansı o satır değil;
   * "squat, yavaş veya patlayıcı efor" satırı (MET 5.0) daha doğru eşleşme.
   */
  heavyCompound: 6.1,
  /**
   * Makine, kablo, dambıl bileşik hareket — yük aynı, efor daha kontrollü
   * (MET 4.0). Önceden MET 5.0'dı; compendium'un "çoklu hareket, 8–15 tekrar,
   * değişken direnç" satırı 3.5, serbest ağırlık satırı 5.0 — makine/kablo
   * bu ikisinin arasında kalıyor.
   */
  compound: 4.9,
  /** Taşıma işi: farmer walk, pinch (MET 5.5). */
  carry: 6.7,
  /** Core: plank, mekik, şınav — kalistenik orta efor (MET 3.8). */
  core: 4.7,
  /** Tek eklemli izolasyon: curl, lateral raise (MET 3.5). */
  isolation: 4.3,
} as const;

/**
 * Hareketin dakikada yaktığı kalori (70 kg). Havuzdaki değer varsa onu döner,
 * yoksa kalıba ve ekipmana göre makul bir varsayılan üretir. Kalori hesabı
 * (`src/calories.ts`) hep bu fonksiyondan geçer, böylece değeri olmayan
 * hareketler de bir sayı alır.
 */
export function kcalPerMinOf(ex: ExerciseDef): number {
  if (ex.kcalPerMin != null) return ex.kcalPerMin;
  if (ex.muscle === 'cardio') return KCAL_DEFAULTS.cardio;
  if (ex.pattern === 'carry') return KCAL_DEFAULTS.carry;
  if (ex.pattern === 'core') return KCAL_DEFAULTS.core;
  if (!ex.compound) return KCAL_DEFAULTS.isolation;
  const free = ex.equipment === 'barbell' || ex.equipment === 'bodyweight';
  return free ? KCAL_DEFAULTS.heavyCompound : KCAL_DEFAULTS.compound;
}

/** Havuzda olmayan (kullanıcının elle yazdığı) hareketler için varsayılan. */
export const KCAL_PER_MIN_UNKNOWN = KCAL_DEFAULTS.compound;

export type Place = 'gym' | 'home' | 'bodyweight';

/**
 * Anahtar + çevrilen etiket/ipucu. `label` ve `hint` erişimde `t()` çağırır
 * (modül düzeyinde çeviri yok); `key` çevrilmez.
 */
function keyed<K extends string>(key: K, prefix: string): { key: K; label: string; hint: string } {
  return {
    key,
    get label() {
      return t(`${prefix}${key}`);
    },
    get hint() {
      return t(`${prefix}${key}.hint`);
    },
  };
}

export const PLACES: { key: Place; label: string; hint: string }[] = (
  ['gym', 'home', 'bodyweight'] as Place[]
).map((k) => keyed(k, 'sport.place.'));

export type Level = 'beginner' | 'intermediate' | 'advanced';

export const LEVELS: { key: Level; label: string; hint: string }[] = (
  ['beginner', 'intermediate', 'advanced'] as Level[]
).map((k) => keyed(k, 'sport.level.'));

/** Antrenmanda kaçınılacak bölgeler — sakatlık/ağrı sorusunun karşılığı. */
export type Caution = 'knee' | 'lowBack' | 'shoulder' | 'elbow' | 'wrist';

/** Etiketler `sport.caution.*` — yalnızca gösterim; filtre `key` ile çalışır. */
export const CAUTIONS: { key: Caution; label: string; hint: string }[] = (
  ['knee', 'lowBack', 'shoulder', 'elbow', 'wrist'] as Caution[]
).map((k) => keyed(k, 'sport.caution.'));

export function equipmentAllowed(ex: ExerciseDef, place: Place): boolean {
  if (place === 'gym') return true;
  if (place === 'home') {
    return (
      ex.equipment === 'dumbbell' ||
      ex.equipment === 'kettlebell' ||
      ex.equipment === 'band' ||
      ex.equipment === 'bodyweight'
    );
  }
  return ex.equipment === 'bodyweight';
}

/** `bodyweight` görünen ama bar, paralel, sehpa ya da tekerlek isteyen hareketler. */
const GEAR = new Set([
  'pullup', 'chinup', 'invertedrow', 'backext', 'dips', 'benchdip', 'chestdip',
  'legraise', 'abwheel', 'platepinch', 'deadhang', 'toestobar',
]);

/** Salon dışında kişide olmayabilecek bir alet istiyor mu (knowledge/antrenman.md §2). */
export function needsGear(ex: ExerciseDef): boolean {
  return GEAR.has(ex.id);
}

/** Seviyeye uygun mu — yeni başlayana ileri teknik hareket verilmez. */
export function levelAllowed(ex: ExerciseDef, level: Level): boolean {
  if (level === 'beginner') return ex.beginner;
  if (level === 'intermediate') return !ex.advanced;
  return true;
}

/** Ağrıyan bölgeyi zorlayan hareketleri eler. */
export function cautionAllowed(ex: ExerciseDef, cautions: Caution[]): boolean {
  if (!cautions.length || !ex.stress) return true;
  return !ex.stress.some((s) => cautions.includes(s));
}

/** Program düzenleyicide arama kutusu için. */
export function searchExercises(
  query: string,
  filter?: { muscle?: Muscle; place?: Place; equipment?: Equipment }
): ExerciseDef[] {
  const q = query.trim().toLocaleLowerCase('tr-TR');
  // Görünen (çevrilmiş) ad ve etiketler geçerli dilin kurallarıyla küçültülür
  const loc = getLocale();
  const ql = query.trim().toLocaleLowerCase(loc);
  return EXERCISES.filter((e) => {
    if (filter?.muscle && e.muscle !== filter.muscle) return false;
    if (filter?.equipment && e.equipment !== filter.equipment) return false;
    if (filter?.place && !equipmentAllowed(e, filter.place)) return false;
    if (!q) return true;
    return (
      e.name.toLocaleLowerCase('tr-TR').includes(q) ||
      exerciseName(e.name).toLocaleLowerCase(loc).includes(ql) ||
      MUSCLE_LABELS[e.muscle].toLocaleLowerCase(loc).includes(ql) ||
      EQUIPMENT_LABELS[e.equipment].toLocaleLowerCase(loc).includes(ql)
    );
  });
}

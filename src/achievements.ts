import { mealEaten } from './dietLog';
import { hasKey, t } from './i18n';
import type { MedalTier } from './theme';
import { WaterEntry, WeightEntry, Workout, GymSession, Recipe, DietDay } from './types';
import { weekStart } from './utils';
import { totalFor } from './water';

/**
 * Başarımlar. Hiçbir şey saklanmaz: her açılışta mevcut kayıtlardan yeniden
 * hesaplanır. Bu yüzden silinen bir kayıt başarımı da geri alır — dürüst kalır.
 *
 * Her başarım bir "yol"dur ve beş seviyesi vardır: bronz, gümüş, altın, platin,
 * elmas. Her seviyede bir rozet kazanılır. Sayılar toplamdır, seri değildir:
 * kaçırılan bir gün ya da hafta kazanılmış hiçbir şeyi geri almaz.
 */
export type AchievementInput = {
  weights: WeightEntry[];
  workouts: Workout[];
  water: WaterEntry[];
  waterGoalMl: number;
  dietLogs: DietDay[];
  recipes: Recipe[];
  gymSessions: GymSession[];
  targetWeight: number;
  /** Hesabın yapıldığı gün ('YYYY-MM-DD'); içinde bulunulan hafta henüz bitmedi sayılır. */
  today: string;
};

export const TIERS: MedalTier[] = ['bronze', 'silver', 'gold', 'platinum', 'diamond'];

/** Seviyenin ekrandaki adı. Dil değişince güncel kalsın diye her çağrıda çevrilir. */
export function tierLabel(tier: MedalTier): string {
  return t(`home.tier.${tier}`);
}

/**
 * Sayıya göre tekil/çoğul: dilde `<anahtar>.one` varsa ve n = 1 ise o, değilse
 * `<anahtar>` kullanılır. `{n}` yer tutucusu her iki biçimde de doldurulur.
 */
export function tCount(key: string, n: number, params?: Record<string, string | number>): string {
  const one = `${key}.one`;
  return t(n === 1 && hasKey(one) ? one : key, { n, ...params });
}

/** Rozetin üstündeki işaret: başarımın konusu. */
export type BadgeIcon = 'program' | 'sport' | 'gym' | 'scale' | 'drop' | 'meal' | 'chef' | 'star';

export type Track = {
  id: string;
  title: string;
  icon: BadgeIcon;
  /** Seviye açıklaması: hedef sayıyı alır ("3 hafta programa uy"). */
  hint: (goal: number) => string;
  /** Beş seviyenin eşikleri, küçükten büyüğe. */
  goals: number[];
  value: number;
  /** Kazanılan seviye sayısı (0–5). */
  level: number;
};

/** Kazanılmış tek bir rozet; vitrinde ve "yeni rozet" bildiriminde kullanılır. */
export type Badge = {
  key: string;
  trackId: string;
  title: string;
  tier: MedalTier;
  icon: BadgeIcon;
  hint: string;
};

/** Bir günün su hedefine ulaşılmış günlerin sayısı. */
function waterDaysHit(water: WaterEntry[], goalMl: number): number {
  const days = new Set(water.map((w) => w.date));
  let hit = 0;
  for (const d of days) if (goalMl > 0 && totalFor(water, d) >= goalMl) hit++;
  return hit;
}

/**
 * Programa uyulan hafta sayısı: biten bir haftada en az bir antrenman
 * planlanmış ve planlananların hepsi tamamlanmış olmalı. İçinde bulunulan
 * hafta, planlananların hepsi şimdiden bittiyse sayılır.
 */
function programWeeks(workouts: Workout[], today: string): number {
  const weeks = new Map<string, { planned: number; done: number }>();
  for (const w of workouts) {
    const k = weekStart(w.date);
    const e = weeks.get(k) ?? { planned: 0, done: 0 };
    e.planned++;
    if (w.done) e.done++;
    weeks.set(k, e);
  }
  const thisWeek = weekStart(today);
  let n = 0;
  for (const [k, e] of weeks) {
    if (e.planned === 0 || e.done < e.planned) continue;
    // Gelecek haftalar sayılmaz (önceden planlanıp işaretlenmiş olamaz ama güvenlik için).
    if (k > thisWeek) continue;
    n++;
  }
  return n;
}

export function tracksOf(i: AchievementInput): Track[] {
  const weightDays = new Set(i.weights.map((w) => w.date)).size;
  const sorted = [...i.weights].sort((a, b) => a.date.localeCompare(b.date));
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const lost = first && last && sorted.length > 1 ? Math.max(0, first.kg - last.kg) : 0;

  const eaten = i.dietLogs.reduce((n, d) => n + d.meals.filter(mealEaten).length, 0);
  const fullDays = i.dietLogs.filter(
    (d) => d.meals.length >= 2 && d.meals.every(mealEaten)
  ).length;
  const workoutsDone = i.workouts.filter((w) => w.done).length;
  const totalL = i.water.reduce((n, w) => n + w.ml, 0) / 1000;
  const waterDays = waterDaysHit(i.water, i.waterGoalMl);

  // Hedef yolu: başlangıçtan hedefe mesafenin yüzdesi. Hedef yukarıdaysa (kilo alma) ters çevrilir.
  let goalPct = 0;
  if (first && last && first.kg !== i.targetWeight) {
    const total = Math.abs(first.kg - i.targetWeight);
    const done = first.kg > i.targetWeight ? first.kg - last.kg : last.kg - first.kg;
    goalPct = Math.max(0, Math.min(100, Math.round((done / total) * 100)));
  }

  /**
   * `id` değerleri rozet anahtarının parçasıdır (`program:gold`) ve telefonda
   * "görülen rozetler" listesinde saklanır — çevrilmez, değiştirilmez.
   * Başlık ve açıklama bu fonksiyon her çağrıldığında geçerli dille üretilir.
   */
  const hint = (id: string) => (g: number) => tCount(`home.hint.${id}`, g);
  const rows: Omit<Track, 'level'>[] = [
    {
      id: 'program',
      title: t('home.track.program'),
      icon: 'program',
      hint: (g) => t('home.hint.program', { weeks: weeksText(g) }),
      goals: [1, 3, 8, 16, 26],
      value: programWeeks(i.workouts, i.today),
    },
    {
      id: 'antrenman',
      title: t('home.track.antrenman'),
      icon: 'sport',
      hint: hint('antrenman'),
      goals: [1, 10, 25, 50, 100],
      value: workoutsDone,
    },
    {
      id: 'salon',
      title: t('home.track.salon'),
      icon: 'gym',
      hint: hint('salon'),
      goals: [1, 10, 25, 50, 100],
      value: i.gymSessions.length,
    },
    {
      id: 'tarti',
      title: t('home.track.tarti'),
      icon: 'scale',
      hint: hint('tarti'),
      goals: [1, 7, 30, 100, 365],
      value: weightDays,
    },
    {
      id: 'kilo',
      title: t('home.track.kilo'),
      icon: 'scale',
      hint: hint('kilo'),
      goals: [1, 3, 5, 10, 20],
      value: Math.floor(lost),
    },
    {
      id: 'hedef',
      title: t('home.track.hedef'),
      icon: 'star',
      hint: (g) => (g >= 100 ? t('home.hint.hedefDone') : t('home.hint.hedef', { n: g })),
      goals: [10, 25, 50, 75, 100],
      value: goalPct,
    },
    {
      id: 'su-gun',
      title: t('home.track.su-gun'),
      icon: 'drop',
      hint: hint('su-gun'),
      goals: [1, 7, 30, 90, 180],
      value: waterDays,
    },
    {
      id: 'su-litre',
      title: t('home.track.su-litre'),
      icon: 'drop',
      hint: hint('su-litre'),
      goals: [10, 50, 100, 250, 500],
      value: Math.floor(totalL),
    },
    {
      id: 'ogun',
      title: t('home.track.ogun'),
      icon: 'meal',
      hint: hint('ogun'),
      goals: [1, 50, 200, 500, 1000],
      value: eaten,
    },
    {
      id: 'tam-gun',
      title: t('home.track.tam-gun'),
      icon: 'meal',
      hint: hint('tam-gun'),
      goals: [1, 7, 21, 60, 120],
      value: fullDays,
    },
    {
      id: 'tarif',
      title: t('home.track.tarif'),
      icon: 'chef',
      hint: hint('tarif'),
      goals: [1, 3, 5, 10, 20],
      value: i.recipes.length,
    },
  ];

  return rows.map((r) => ({ ...r, level: r.goals.filter((g) => r.value >= g).length }));
}

/** Hafta sayısını okunur yazar: 8 hafta → "2 ay", 26 → "6 ay". */
function weeksText(w: number): string {
  if (w >= 8 && w % 4 === 0) return tCount('home.weeks.months', w / 4);
  if (w === 26) return tCount('home.weeks.months', 6);
  return tCount('home.weeks.weeks', w);
}

/** Kazanılmış bütün rozetler, en değerlisi önde. */
export function badgesOf(tracks: Track[]): Badge[] {
  const out: Badge[] = [];
  for (const tr of tracks) {
    for (let k = 0; k < tr.level; k++) {
      const tier = TIERS[k];
      out.push({
        // Veri anahtarı: KEYS.badgesSeen içinde saklanır, dile bağlı olamaz.
        key: `${tr.id}:${tier}`,
        trackId: tr.id,
        title: tr.title,
        tier,
        icon: tr.icon,
        hint: tr.hint(tr.goals[k]),
      });
    }
  }
  return out.sort((a, b) => TIERS.indexOf(b.tier) - TIERS.indexOf(a.tier));
}

/** Ekranın ihtiyacı olan her şey tek çağrıda. */
export function achievementsOf(i: AchievementInput): { tracks: Track[]; badges: Badge[]; total: number } {
  const tracks = tracksOf(i);
  return { tracks, badges: badgesOf(tracks), total: tracks.length * TIERS.length };
}

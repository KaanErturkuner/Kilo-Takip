import { Exercise, GymSession, SetEntry, TrainingDay } from './types';
import { isCardioName, parseMinutes, resolveKcal } from './calories';
// Kategori renkleri temadan bağımsız — türler birbirinden ayırt edilebilsin diye sabit.
import { colors } from './theme';
import { t } from './i18n';

export type GymTypeDef = { key: string; label: string; color: string };

/** Antrenman türleri — rapor bu anahtarlara göre ayrışır. */
export const GYM_TYPES: GymTypeDef[] = [
  { key: 'push', label: 'Push', color: colors.accent },
  { key: 'pull', label: 'Pull', color: colors.violet },
  { key: 'leg', label: 'Leg', color: colors.good },
  { key: 'pushpull', label: 'Push + Pull', color: colors.warn },
  {
    key: 'other',
    // Erişimde çevrilir — `key` saklanan anahtardır.
    get label() {
      return t('sport.type.other');
    },
    color: colors.textDim,
  },
];

export function gymType(key: string): GymTypeDef {
  return GYM_TYPES.find((t) => t.key === key) ?? GYM_TYPES[GYM_TYPES.length - 1];
}

/** Gün adındaki "1. " ön ekini atar. */
export function dayLabel(day: string): string {
  return day.replace(/^\d+\.\s*/, '');
}

/**
 * Üreticinin yazdığı (Türkçe) gün adları → çeviri anahtarı. Gün adı programda
 * saklanan veridir (`TrainingDay.day`) ve Türkçe kalır; yalnızca gösterirken
 * çevrilir. Kullanıcının kendi verdiği adlar tabloda yoktur, olduğu gibi görünür.
 */
const DAY_KEYS: Record<string, string> = {
  // Eski sürümlerin yazdığı adlar; artık kas gruplarıyla gösterilir
  'Üst Vücut': 'sport.day.upper',
  'Alt Vücut': 'sport.day.lower',
  'Tüm Vücut': 'sport.day.full',
  'Göğüs & Omuz': 'rev.sport.dayPush',
  'Sırt & Kol': 'rev.sport.dayPull',
  'Göğüs & Kol': 'sport.day.chestArm',
  'Sırt & Core': 'sport.day.backCore',
  'Göğüs & Sırt': 'sport.day.chestBack',
  'Omuz & Kol': 'sport.day.shoulderArm',
  'Bacak & Core': 'sport.day.legCore',
  Göğüs: 'sport.day.chest',
  Sırt: 'sport.day.back',
  Omuz: 'sport.day.shoulder',
  Kol: 'sport.day.arm',
  Bacak: 'sport.day.leg',
  Gün: 'sport.day.day',
};

/**
 * Ekranda görünecek gün adı: "1. Tüm Vücut B" → "Full Body B".
 * `dayLabel` ham adı verir (eşleştirme ve yeniden numaralama için); bu yalnızca gösterim.
 */
export function dayTitle(day: string): string {
  const label = dayLabel(day ?? '');
  const direct = DAY_KEYS[label];
  if (direct) return t(direct);
  // "Tüm Vücut A", "Bacak B" gibi harf ekli adlar
  const m = label.match(/^(.*\S)\s+([A-D])$/);
  if (m && DAY_KEYS[m[1]]) return `${t(DAY_KEYS[m[1]])} ${m[2]}`;
  return label;
}

/**
 * Program günü adından rapor türünü çıkarır. Program günleri artık
 * kişiye göre üretildiği için ("Tüm Vücut A", "Göğüs & Sırt"…) sabit bir
 * eşleme yerine ada bakıyoruz; tutmazsa "Diğer" olarak raporlanır.
 */
export function typeFromDayName(day: string): string {
  const n = dayLabel(day).toLocaleLowerCase('tr-TR');
  if (n.includes('push') && n.includes('pull')) return 'pushpull';
  if (n.startsWith('göğüs & omuz')) return 'push';
  if (n.startsWith('sırt & kol')) return 'pull';
  if (n.includes('push') || n.includes('itme')) return 'push';
  if (n.includes('pull') || n.includes('çekme')) return 'pull';
  if (n.includes('leg') || n.includes('bacak') || n.includes('alt')) return 'leg';
  return 'other';
}

/** Devam edilecek bir taslak mı: hareket eklenmemiş seans yarım kalmış sayılmaz. */
export function isOpenDraft(d: GymSession | null): d is GymSession {
  return !!d && d.sets.length > 0;
}

/** Seansa özel değişikliğin anahtarı; başka güne geçince o güne uygulanmaz. */
const swapKey = (day: string | undefined, name: string) => `${day ?? ''}|${name}`;

/** Günün hareketinin bu seanstaki adı. */
export function swappedName(s: GymSession, name: string): string {
  return s.swaps?.[swapKey(s.programDay, name)] ?? name;
}

/** Yalnızca bu seansta hareket değiştirir; girilmiş boş satırlar yeni ada taşınır. */
export function swapInSession(s: GymSession, dayNames: string[], from: string, to: string): GymSession {
  const original = dayNames.find((n) => swappedName(s, n) === from);
  const clash = dayNames.some((n) => swappedName(s, n) === to) || s.sets.some((x) => x.exercise === to);
  if (clash) return s;
  return {
    ...s,
    swaps: original ? { ...s.swaps, [swapKey(s.programDay, original)]: to } : s.swaps,
    sets: s.sets.map((x) => (x.exercise === from ? { ...x, exercise: to } : x)),
  };
}

/** Seçilen program gününün hareketleri; gün seçilmemişse boş döner. */
export function dayExercises(program: TrainingDay[], dayName?: string): Exercise[] {
  if (!dayName) return [];
  return program.find((d) => d.day === dayName)?.exercises ?? [];
}

/** "3 x 8–12" → 3. Okunamazsa 3 set varsayılır. Kardiyoda tek satır yeter. */
export function prescribedSetCount(sets: string): number {
  const m = sets.match(/(\d+)\s*[x×]/i);
  const n = m ? Number(m[1]) : 3;
  return Math.min(8, Math.max(1, n));
}

/**
 * "3 x 8–12 · RPE 7–8 · ~23 kcal", kardiyoda "30 dk · ~254 kcal".
 * Başlangıç ağırlığı artık gösterilmiyor: o alan kurulum ekranından kalktı.
 */
export function prescriptionLine(e: Exercise, bodyKg?: number | null): string {
  const kcal = resolveKcal(e, bodyKg);
  if (isCardioName(e.name)) {
    const parts: string[] = [];
    const mins = parseMinutes(e.minutes);
    if (mins != null) parts.push(t('sport.minutes', { n: mins }));
    if (kcal != null) parts.push(`~${kcal} kcal`);
    return parts.join(' · ');
  }
  const parts = [e.sets];
  if (e.rpe) parts.push(`RPE ${e.rpe}`);
  if (kcal != null) parts.push(`~${kcal} kcal`);
  return parts.filter(Boolean).join(' · ');
}

/** Seansın süresi (dakika); bitmemişse undefined. */
export function sessionMinutes(s: GymSession): number | undefined {
  if (!s.endedAt) return undefined;
  const [sh, sm] = s.startedAt.split(':').map(Number);
  const [eh, em] = s.endedAt.split(':').map(Number);
  let mins = eh * 60 + em - (sh * 60 + sm);
  if (mins < 0) mins += 24 * 60; // gece yarısını geçen seans
  return mins;
}

/** Seanstaki benzersiz hareket adları, giriş sırasına göre. */
export function exercisesOf(s: GymSession): string[] {
  const out: string[] = [];
  for (const set of s.sets) {
    if (set.exercise && !out.includes(set.exercise)) out.push(set.exercise);
  }
  return out;
}

export function totalVolume(s: GymSession): number {
  return s.sets.reduce((t, x) => t + (x.weight ?? 0) * (x.reps ?? 0), 0);
}

/** Geçmişte kullanılmış hareket adları — giriş önerisi için. */
export function knownExercises(sessions: GymSession[]): string[] {
  const seen = new Map<string, number>();
  for (const s of sessions) {
    for (const set of s.sets) {
      if (!set.exercise) continue;
      seen.set(set.exercise, (seen.get(set.exercise) ?? 0) + 1);
    }
  }
  return [...seen.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
}

/**
 * Hareketin en son yapıldığı bitmiş seanstaki setleri (kilo ya da tekrar girilmiş olanlar).
 * `gymSessions` eskiden yeniye sıralı tutulduğu için tarih + saatle yeniden seçilir.
 */
export function lastSetsOf(sessions: GymSession[], exercise: string, excludeId: string): SetEntry[] {
  let key = '';
  let found: SetEntry[] = [];
  for (const s of sessions) {
    if (s.id === excludeId) continue;
    const sets = s.sets.filter((x) => x.exercise === exercise && (x.weight != null || x.reps != null));
    const k = `${s.date} ${s.startedAt}`;
    if (sets.length && k >= key) {
      key = k;
      found = sets;
    }
  }
  return found;
}

/** Önceki seanslarda kaldırılan en ağır kilo; geçmiş yoksa null (ilk seans rekor sayılmaz). */
export function bestWeightOf(sessions: GymSession[], exercise: string, excludeId: string): number | null {
  let best: number | null = null;
  for (const s of sessions) {
    if (s.id === excludeId) continue;
    for (const x of s.sets) {
      if (x.exercise !== exercise || x.weight == null || x.reps === 0) continue;
      if (best == null || x.weight > best) best = x.weight;
    }
  }
  return best;
}

/** "60 kg × 8"; yalnız kilo ya da yalnız tekrar girildiyse o kadarı. */
export function setLabel(x: SetEntry): string {
  if (x.minutes != null) return t('sport.minutes', { n: x.minutes });
  if (x.weight != null) return x.reps != null ? `${x.weight} kg × ${x.reps}` : `${x.weight} kg`;
  return x.reps != null ? `× ${x.reps}` : '✓';
}

export type HistoryMetric = 'weight' | 'volume' | 'reps';

/**
 * Hareketin gün gün gelişimi, eskiden yeniye: o günün en ağır kilosu, toplam
 * hacmi (kilo × tekrar) ya da tek setteki en çok tekrarı. Sayısı olmayan gün atlanır.
 */
export function exerciseHistory(
  sessions: GymSession[],
  exercise: string,
  metric: HistoryMetric
): { date: string; value: number }[] {
  const byDay = new Map<string, number>();
  for (const s of sessions) {
    for (const x of s.sets) {
      if (x.exercise !== exercise || x.reps === 0) continue;
      const v = metric === 'weight' ? x.weight : metric === 'reps' ? x.reps : (x.weight ?? 0) * (x.reps ?? 0);
      if (!v) continue;
      const cur = byDay.get(s.date);
      byDay.set(s.date, metric === 'volume' ? (cur ?? 0) + v : Math.max(cur ?? 0, v));
    }
  }
  return [...byDay.entries()]
    .map(([date, value]) => ({ date, value }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

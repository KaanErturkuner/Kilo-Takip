import { Exercise, GymSession, TrainingDay } from './types';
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
  'Üst Vücut': 'sport.day.upper',
  'Alt Vücut': 'sport.day.lower',
  'Tüm Vücut': 'sport.day.full',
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
 * Ekranda görünecek gün adı: "1. Üst Vücut B" → "Upper Body B".
 * `dayLabel` ham adı verir (eşleştirme ve yeniden numaralama için); bu yalnızca gösterim.
 */
export function dayTitle(day: string): string {
  const label = dayLabel(day ?? '');
  const direct = DAY_KEYS[label];
  if (direct) return t(direct);
  // "Tüm Vücut A", "Üst Vücut B" gibi harf ekli adlar
  const m = label.match(/^(.*\S)\s+([A-D])$/);
  if (m && DAY_KEYS[m[1]]) return `${t(DAY_KEYS[m[1]])} ${m[2]}`;
  return label;
}

/**
 * Program günü adından rapor türünü çıkarır. Program günleri artık
 * kişiye göre üretildiği için ("Üst Vücut A", "Göğüs & Sırt"…) sabit bir
 * eşleme yerine ada bakıyoruz; tutmazsa "Diğer" olarak raporlanır.
 */
export function typeFromDayName(day: string): string {
  const n = dayLabel(day).toLocaleLowerCase('tr-TR');
  if (n.includes('push') && n.includes('pull')) return 'pushpull';
  if (n.includes('push') || n.includes('itme')) return 'push';
  if (n.includes('pull') || n.includes('çekme')) return 'pull';
  if (n.includes('leg') || n.includes('bacak') || n.includes('alt')) return 'leg';
  return 'other';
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

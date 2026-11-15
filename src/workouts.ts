// Kategori renkleri temadan bağımsız: push/pull/leg birbirinden ayırt edilsin diye sabit.
import { colors } from './theme';
import { t } from './i18n';

export type WorkoutTypeDef = {
  key: string;
  label: string;
  color: string;
  /** Varsayılan süre (dk) — ağırlık 40–45 dk + kardiyo 25–30 dk */
  duration: number;
};

// Simgeler burada değil: `key` değerini components/Icons.tsx içindeki
// WorkoutIcon vektörel çizime çeviriyor.
export const WORKOUT_TYPES: WorkoutTypeDef[] = [
  { key: 'push', label: 'Push', color: colors.accent, duration: 75 },
  { key: 'pull', label: 'Pull', color: colors.violet, duration: 75 },
  { key: 'leg', label: 'Leg', color: colors.good, duration: 70 },
  { key: 'pushpull', label: 'Push+Pull', color: colors.warn, duration: 75 },
  // Etiket erişimde çevrilir (`get`) — `key` saklanan anahtardır, çevrilmez.
  {
    key: 'cardio',
    get label() {
      return t('sport.type.cardio');
    },
    color: '#60A5FA',
    duration: 30,
  },
  // Salon dışı sporlar. Varsayılan süre 0: süre kullanıcı girer, uydurulmaz
  // (antrenman kuralları antrenör onayı bekliyor; knowledge/antrenman.md).
  { key: 'calisthenics', get label() { return t('sport.type.calisthenics'); }, color: '#F472B6', duration: 0 },
  { key: 'pilates', get label() { return t('sport.type.pilates'); }, color: '#34D399', duration: 0 },
  { key: 'run', get label() { return t('sport.type.run'); }, color: '#FB923C', duration: 0 },
  { key: 'walk', get label() { return t('sport.type.walk'); }, color: '#A3E635', duration: 0 },
  { key: 'swim', get label() { return t('sport.type.swim'); }, color: '#22D3EE', duration: 0 },
  { key: 'tennis', get label() { return t('sport.type.tennis'); }, color: '#FACC15', duration: 0 },
  { key: 'bike', get label() { return t('sport.type.bike'); }, color: '#F87171', duration: 0 },
  {
    key: 'other',
    get label() {
      return t('sport.type.other');
    },
    color: colors.textDim,
    duration: 45,
  },
];

/** Program sırası: Push → Pull → Leg → Push+Pull */
export const PROGRAM_ORDER = ['push', 'pull', 'leg', 'pushpull'];

export function typeOf(key: string): WorkoutTypeDef {
  return WORKOUT_TYPES.find((t) => t.key === key) ?? WORKOUT_TYPES[WORKOUT_TYPES.length - 1];
}

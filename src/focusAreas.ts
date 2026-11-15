/**
 * Vücut odakları: Spor ekranındaki bölge kartları. Her odak bir ya da birkaç kas
 * grubunu kapsar; hareket listesi, sayılar ve silüet buradan okunur.
 */

import { EXERCISES, Muscle, muscleLabel } from './exercises';
import { t } from './i18n';

export type FocusKey = 'chest' | 'back' | 'shoulder' | 'arms' | 'quad' | 'posterior' | 'calf' | 'core';

export const FOCUS_KEYS: FocusKey[] = ['chest', 'back', 'shoulder', 'arms', 'quad', 'posterior', 'calf', 'core'];

export const FOCUS_MUSCLES: Record<FocusKey, Muscle[]> = {
  chest: ['chest'],
  back: ['back', 'trap'],
  shoulder: ['shoulder'],
  arms: ['biceps', 'triceps', 'forearm'],
  quad: ['quad'],
  posterior: ['ham', 'glute'],
  calf: ['calf'],
  core: ['core'],
};

/** Silüetin yüzü: arka odaklar arkadan, diğerleri önden çizilir. */
export const FOCUS_VIEW: Record<FocusKey, 'front' | 'back'> = {
  chest: 'front',
  back: 'back',
  shoulder: 'front',
  arms: 'front',
  quad: 'front',
  posterior: 'back',
  calf: 'back',
  core: 'front',
};

export function focusLabel(key: FocusKey): string {
  return t(`sport.focus.area.${key}`);
}

/** Kartın alt satırı: odağın içindeki kas adları ("Biceps · Triceps · Ön kol"). */
export function focusMuscleLine(key: FocusKey): string {
  return FOCUS_MUSCLES[key].map(muscleLabel).join(' · ');
}

/** Kütüphanedeki hareket sayısı (konumdan bağımsız). */
export function focusMoveCount(key: FocusKey): number {
  return EXERCISES.filter((e) => FOCUS_MUSCLES[key].includes(e.muscle)).length;
}

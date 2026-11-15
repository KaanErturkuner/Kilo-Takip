import type { Settings } from './types';

/** Dinlenme varsayılanı (sn). Kullanıcı ayarlardan ya da sayaçtan değiştirebilir. */
export const REST_DEFAULT = 60;
export const REST_MIN = 30;
export const REST_MAX = 300;
/** Sayaçtaki düğmelerin süreye ekleyeceği adımlar (sn). */
export const REST_STEPS = [-10, -5, 5, 10] as const;

/** Süreyi tam saniyeye yuvarlar ve 30–300 aralığına sıkıştırır. */
export function clampRest(sec: number): number {
  if (!Number.isFinite(sec)) return REST_DEFAULT;
  return Math.min(REST_MAX, Math.max(REST_MIN, Math.round(sec)));
}

/** Ayarlardaki dinlenme süresi; tanımlı değilse 60 sn. */
export function restSecondsFrom(settings: Pick<Settings, 'restSeconds'> | null | undefined): number {
  return clampRest(settings?.restSeconds ?? REST_DEFAULT);
}

/**
 * Dinlenme sayacı durumu. Çalışırken kalan süre `endsAt`'tan hesaplanır;
 * böylece uygulama arka plandayken JS zamanlayıcısı durse bile süre doğru kalır.
 */
export type RestTimer = {
  /** Kullanıcının seçtiği süre (sn). */
  setting: number;
  /** Çalışıyorsa bitiş anı (epoch ms); durmuşsa null. */
  endsAt: number | null;
  /** Durmuşken kalan süre (sn). */
  paused: number;
};

export function createRestTimer(setting: number): RestTimer {
  const s = clampRest(setting);
  return { setting: s, endsAt: null, paused: s };
}

/** Set tamamlanınca: süre seçili kalır, sayaç Başlat bekleyerek durur. */
export function resetRest(timer: RestTimer): RestTimer {
  return createRestTimer(timer.setting);
}

/** Kalan süre (tam saniye). Çalışmıyorsa durduğu değer; 0'ın altına inmez. */
export function remainingSeconds(timer: RestTimer, now: number = Date.now()): number {
  if (timer.endsAt == null) return timer.paused;
  return Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
}

export function startRest(timer: RestTimer, now: number = Date.now()): RestTimer {
  if (timer.endsAt != null) return timer;
  const left = timer.paused > 0 ? timer.paused : timer.setting;
  return { ...timer, endsAt: now + left * 1000, paused: left };
}

export function pauseRest(timer: RestTimer, now: number = Date.now()): RestTimer {
  if (timer.endsAt == null) return timer;
  return { ...timer, endsAt: null, paused: remainingSeconds(timer, now) };
}

/**
 * Süreyi `delta` kadar değiştirir. Durmuşken seçilen süreyi (30–300) değiştirir;
 * çalışırken kalan süreyi de kaydırır. Kalan 0'a inerse sayaç durur, negatife inmez.
 */
export function adjustRest(timer: RestTimer, delta: number, now: number = Date.now()): RestTimer {
  const setting = clampRest(timer.setting + delta);
  if (timer.endsAt == null) return { setting, endsAt: null, paused: setting };

  const left = remainingSeconds(timer, now) + delta;
  if (left <= 0) return { setting, endsAt: null, paused: 0 };
  const capped = Math.min(REST_MAX, left);
  return { setting, endsAt: now + capped * 1000, paused: capped };
}

/** Süre dolduysa sayacı durdurur ve kalanı 0 yapar. */
export function finishRest(timer: RestTimer, now: number = Date.now()): RestTimer {
  if (timer.endsAt == null || now < timer.endsAt) return timer;
  return { ...timer, endsAt: null, paused: 0 };
}

/** Ekranda gösterilen biçim: 1:00, 0:45, 0:00. */
export function formatRestClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const r = sec % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

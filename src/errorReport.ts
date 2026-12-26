import * as Updates from 'expo-updates';
import { Platform } from 'react-native';
import { load, save } from './storage';
import { supabase } from './supabase';

/**
 * Çökme takibi. Beklenmeyen hatalar önce cihaza yazılır, sonra gönderilir:
 * uygulama çökerse kayıt bir sonraki açılışta gider. Yalnızca hata metni,
 * kod yeri ve sürüm bilgisi gönderilir; kayıtlar ve ayarlar eklenmez.
 */
type Report = { message: string; stack: string; info: Record<string, unknown> };

const KEY = 'kilotakip:error-reports';
const MAX_PENDING = 10;

const seen = new Set<string>();
let chain: Promise<void> = Promise.resolve();

/** Hata metnindeki e-posta ve uzun sayılar gizlenir. */
export function scrub(text: string): string {
  return text.replace(/[^\s@"'<>]+@[^\s@"'<>]+\.[a-z]{2,}/gi, '<e-posta>').replace(/\d{7,}/g, '<sayı>');
}

export function reportError(error: unknown, source: string): void {
  const e = error as { message?: unknown; stack?: unknown } | null | undefined;
  const message = scrub(String(e?.message ?? error)).slice(0, 500);
  // Aynı hata bir oturumda bir kez kaydedilir
  if (seen.has(message) || seen.size >= MAX_PENDING) return;
  seen.add(message);
  const report: Report = {
    message,
    stack: scrub(typeof e?.stack === 'string' ? e.stack : '').slice(0, 4000),
    info: {
      source,
      os: Platform.OS,
      osVersion: String(Platform.Version ?? ''),
      runtime: Updates.runtimeVersion ?? null,
      update: Updates.updateId ?? null,
      at: new Date().toISOString(),
    },
  };
  chain = chain.then(async () => {
    const list = await load<Report[]>(KEY, []);
    await save(KEY, [...list, report].slice(-MAX_PENDING));
  });
  void flushErrors();
}

/** Bekleyen kayıtları gönderir; oturum ya da ağ yoksa cihazda kalır. */
export function flushErrors(): Promise<void> {
  chain = chain
    .then(async () => {
      const list = await load<Report[]>(KEY, []);
      if (!list.length) return;
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;
      while (list.length) {
        const r = list[0];
        const { error } = await supabase.rpc('report_error', { p_message: r.message, p_stack: r.stack, p_info: r.info });
        if (error) break;
        list.shift();
      }
      await save(KEY, list);
    })
    .catch(() => {});
  return chain;
}

type ErrorUtilsShape = {
  getGlobalHandler: () => (e: unknown, fatal?: boolean) => void;
  setGlobalHandler: (h: (e: unknown, fatal?: boolean) => void) => void;
};

/** Ekran dışındaki (olay, zamanlayıcı) hataları da yakalar. Uygulama açılışında bir kez çağrılır. */
export function installErrorHandlers(): void {
  if (Platform.OS === 'web') {
    window.addEventListener('error', (ev) => reportError(ev.error ?? ev.message, 'window'));
    window.addEventListener('unhandledrejection', (ev) => reportError(ev.reason, 'promise'));
    return;
  }
  const utils = (globalThis as { ErrorUtils?: ErrorUtilsShape }).ErrorUtils;
  if (!utils) return;
  const previous = utils.getGlobalHandler();
  utils.setGlobalHandler((e, fatal) => {
    reportError(e, fatal ? 'fatal' : 'global');
    previous(e, fatal);
  });
}

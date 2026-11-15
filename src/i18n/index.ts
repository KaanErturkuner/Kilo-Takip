/**
 * Çok dilli arayüz — yeni paket yok, düz TypeScript sözlükler.
 *
 * Nasıl çalışır:
 *   - Metinler `src/i18n/locales/<alan>.ts` dosyalarında, her biri yedi dilin
 *     tamamını taşıyan bir sözlük (`Bundle`). Anahtarlar `alan.şey` biçiminde.
 *   - Bileşenler `t('alan.şey', { ad: 'Ayşe' })` çağırır. `{ad}` yer tutucusu
 *     verilen değerle doldurulur.
 *   - Geçerli dil modül düzeyinde tutulur. Dil değişince `App.tsx` ağacı
 *     `key` ile yeniden kurar; böylece her `t()` çağrısı yeni dille çalışır ve
 *     tek tek bileşenleri bağlama abone etmek gerekmez.
 *
 * Kural: Kullanıcı verisinde SAKLANAN değerler (öğün adı "Kahvaltı", gün adı,
 * antrenman türü anahtarları) çevrilmez — onlar anahtardır. Yalnızca ekranda
 * gösterilen metin çevrilir. Saklanan bir anahtarı göstermek için
 * `label(...)` türü eşleme fonksiyonları kullanılır.
 *
 * Eksik çeviri: önce Türkçe, o da yoksa anahtarın kendisi döner — ekranda boş
 * metin görünmez, eksik anahtar da fark edilir.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { DevSettings, I18nManager, Platform } from 'react-native';
import { LOCALE_BUNDLES } from './locales';

export type Lang = 'tr' | 'en' | 'de' | 'es' | 'ar' | 'zh' | 'ja';

export const LANGS: { key: Lang; native: string; locale: string; rtl?: boolean }[] = [
  { key: 'tr', native: 'Türkçe', locale: 'tr-TR' },
  { key: 'en', native: 'English', locale: 'en-US' },
  { key: 'de', native: 'Deutsch', locale: 'de-DE' },
  { key: 'es', native: 'Español', locale: 'es-ES' },
  { key: 'ar', native: 'العربية', locale: 'ar', rtl: true },
  { key: 'zh', native: '简体中文', locale: 'zh-CN' },
  { key: 'ja', native: '日本語', locale: 'ja-JP' },
];

export function isLang(v: unknown): v is Lang {
  return typeof v === 'string' && LANGS.some((l) => l.key === v);
}

/** Bir sözlük dosyasının biçimi: her dil için anahtar → metin. */
export type Dict = Record<string, string>;
export type Bundle = Record<Lang, Dict>;

/** Bütün alan dosyalarının birleşimi — açılışta bir kez kurulur. */
const MERGED: Record<Lang, Dict> = (() => {
  const out = { tr: {}, en: {}, de: {}, es: {}, ar: {}, zh: {}, ja: {} } as Record<Lang, Dict>;
  for (const b of LOCALE_BUNDLES) {
    for (const l of LANGS) Object.assign(out[l.key], b[l.key]);
  }
  return out;
})();

let current: Lang = 'tr';

export function getLang(): Lang {
  return current;
}

/** `Intl` ve tarih biçimleri için yerel ayar etiketi ("de-DE"). */
export function getLocale(): string {
  return LANGS.find((l) => l.key === current)?.locale ?? 'tr-TR';
}

/** Yer tutucuları doldurur: t('x', { n: 3 }) → "{n} gün" → "3 gün". */
function fill(text: string, params?: Record<string, string | number>): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (m, k) => (params[k] != null ? String(params[k]) : m));
}

export function t(key: string, params?: Record<string, string | number>): string {
  const text = MERGED[current][key] ?? MERGED.tr[key] ?? key;
  return fill(text, params);
}

/** Anahtar sözlükte var mı — isteğe bağlı metinleri göstermek için. */
export function hasKey(key: string): boolean {
  return key in MERGED[current] || key in MERGED.tr;
}

/* ------------------------------------------------------------------ */
/* Saklama ve başlangıç                                                */
/* ------------------------------------------------------------------ */

/**
 * Dil, hesaptan bağımsız olarak cihazda da saklanır: giriş ekranı hesap
 * açılmadan önce gösterildiği için ayarlar deposunu bekleyemez. Çıkış
 * yapınca (`storage.wipe`) silinmesin diye `KEYS` listesinde değil.
 */
const LANG_KEY = 'kilotakip:lang';

/** Telefonun dili bizim dillerimizden biriyse onu, değilse Türkçeyi döner. */
export function deviceLang(): Lang {
  try {
    const loc = Intl.DateTimeFormat().resolvedOptions().locale ?? '';
    const base = loc.split(/[-_]/)[0]?.toLowerCase();
    if (isLang(base)) return base;
  } catch {
    // Intl yoksa varsayılan
  }
  return 'tr';
}

/**
 * Açılışta bir kez: kayıtlı dil; yoksa telefonun dili.
 *
 * Çok dilli sürümden önce kurulmuş telefonlarda dil kaydı yoktur ama ayarlar
 * vardır: o kullanıcılar uygulamayı Türkçe kullanıyordu, telefonun dili ne
 * olursa olsun Türkçe kalırlar.
 */
export async function loadLang(): Promise<Lang> {
  try {
    const raw = await AsyncStorage.getItem(LANG_KEY);
    if (isLang(raw)) {
      current = raw;
      return raw;
    }
    const legacy = await AsyncStorage.getItem('kilotakip:settings');
    if (legacy != null) {
      current = 'tr';
      return current;
    }
  } catch {
    // okunamazsa telefonun dili
  }
  current = deviceLang();
  return current;
}

export async function storeLang(lang: Lang): Promise<void> {
  current = lang;
  try {
    await AsyncStorage.setItem(LANG_KEY, lang);
  } catch {
    // yazılamazsa bu oturum için yine de geçerli
  }
}

/* ------------------------------------------------------------------ */
/* Yazı yönü                                                           */
/* ------------------------------------------------------------------ */

export function isRtl(lang: Lang = current): boolean {
  return LANGS.find((l) => l.key === lang)?.rtl === true;
}

/**
 * Arapça sağdan sola düzen ister. React Native'de yön yalnızca uygulama
 * yeniden başlatılınca değişir; gerekiyorsa yönü ayarlar ve yeniden yükler.
 * Yön zaten doğruysa hiçbir şey yapmaz ve false döner.
 */
export async function applyDirection(lang: Lang): Promise<boolean> {
  const want = isRtl(lang);
  // Web'de I18nManager.isRTL tanımsız gelir ve yeniden başlatma yolu yoktur; yön orada değişmez.
  if (Platform.OS === 'web' || I18nManager.isRTL === want) return false;
  I18nManager.allowRTL(want);
  I18nManager.forceRTL(want);
  // Ayarların diske yazılmasına zaman tanı, sonra yeniden başlat.
  await new Promise((r) => setTimeout(r, 400));
  try {
    const Updates = await import('expo-updates');
    await Updates.reloadAsync();
  } catch {
    // Geliştirme sunucusunda reloadAsync çalışmaz
    DevSettings.reload();
  }
  return true;
}

/* ------------------------------------------------------------------ */
/* Biçimlendirme                                                       */
/* ------------------------------------------------------------------ */

/** Sayıyı dilin ondalık ayırıcısıyla yazar: 72,5 / 72.5. */
export function formatNumber(n: number, digits = 1): string {
  try {
    return new Intl.NumberFormat(getLocale(), {
      maximumFractionDigits: digits,
      minimumFractionDigits: 0,
    }).format(n);
  } catch {
    return String(Math.round(n * 10 ** digits) / 10 ** digits);
  }
}

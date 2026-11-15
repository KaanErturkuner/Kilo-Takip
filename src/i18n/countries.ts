/**
 * Kurulumda sorulan ülke listesi: Kuzey Amerika kıtası, Avrupa, Asya ve Arap
 * ülkeleri. Arap Birliği üyesi ülkeler coğrafi kıtalarından bağımsız olarak
 * "Arap ülkeleri" grubunda durur (Suudi Arabistan Asya'da tekrar görünmez).
 *
 * Ülke seçimi dili belirlemez, yalnızca önerir: dil listesi uygulamanın
 * desteklediği yedi dille sınırlıdır.
 */

import type { Lang } from '.';
import { getLang, getLocale } from '.';
import { COUNTRY_NAMES } from './countryNames';

export type Region = 'northAmerica' | 'europe' | 'asia' | 'arab';

export const REGIONS: Region[] = ['northAmerica', 'europe', 'asia', 'arab'];

/** ISO 3166-1 alpha-2 kodları, bölgeye göre. */
export const COUNTRIES: Record<Region, string[]> = {
  northAmerica: [
    'US', 'CA', 'MX', 'GT', 'BZ', 'SV', 'HN', 'NI', 'CR', 'PA',
    'CU', 'DO', 'HT', 'JM', 'BS', 'BB', 'TT', 'AG', 'DM', 'GD', 'KN', 'LC', 'VC',
  ],
  europe: [
    'AL', 'AD', 'AT', 'BY', 'BE', 'BA', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
    'DE', 'GR', 'HU', 'IS', 'IE', 'IT', 'XK', 'LV', 'LI', 'LT', 'LU', 'MT', 'MD', 'MC',
    'ME', 'NL', 'MK', 'NO', 'PL', 'PT', 'RO', 'RU', 'SM', 'RS', 'SK', 'SI', 'ES', 'SE',
    'CH', 'UA', 'GB', 'VA',
  ],
  asia: [
    'TR', 'AF', 'AM', 'AZ', 'BD', 'BT', 'BN', 'KH', 'CN', 'GE', 'HK', 'IN', 'ID', 'IR',
    'JP', 'KZ', 'KG', 'LA', 'MO', 'MY', 'MV', 'MN', 'MM', 'NP', 'KR', 'PK', 'PH', 'SG',
    'LK', 'TW', 'TJ', 'TH', 'TL', 'TM', 'UZ', 'VN',
  ],
  arab: [
    'SA', 'AE', 'QA', 'KW', 'BH', 'OM', 'YE', 'IQ', 'JO', 'LB', 'PS', 'SY', 'EG', 'LY',
    'TN', 'DZ', 'MA', 'MR', 'SD', 'SO', 'DJ', 'KM',
  ],
};

const SPANISH = ['ES', 'MX', 'GT', 'SV', 'HN', 'NI', 'CR', 'PA', 'CU', 'DO'];
const GERMAN = ['DE', 'AT', 'CH', 'LI'];
const CHINESE = ['CN', 'TW', 'HK', 'MO'];

/** Ülkeye göre önerilen dil; kullanıcı her zaman başka bir dil seçebilir. */
export function suggestedLang(country: string): Lang {
  if (country === 'TR') return 'tr';
  if (country === 'JP') return 'ja';
  if (GERMAN.includes(country)) return 'de';
  if (SPANISH.includes(country)) return 'es';
  if (CHINESE.includes(country)) return 'zh';
  if (COUNTRIES.arab.includes(country)) return 'ar';
  return 'en';
}

export function regionOf(country: string): Region | undefined {
  return REGIONS.find((r) => COUNTRIES[r].includes(country));
}

export function isCountry(code: unknown): code is string {
  return typeof code === 'string' && REGIONS.some((r) => COUNTRIES[r].includes(code));
}

/** Ülkenin geçerli dildeki adı; tabloda yoksa İngilizce, o da yoksa kod. */
export function countryName(code: string, lang: Lang = getLang()): string {
  return COUNTRY_NAMES[lang]?.[code] ?? COUNTRY_NAMES.en?.[code] ?? code;
}

/** Bölgedeki ülkeler, geçerli dilin alfabesine göre sıralı. */
export function sortedCountries(region: Region): string[] {
  const loc = getLocale();
  return [...COUNTRIES[region]].sort((a, b) => countryName(a).localeCompare(countryName(b), loc));
}

/** Telefonun bölge ayarından tahmin edilen ülke (listede varsa). */
export function deviceCountry(): string | undefined {
  try {
    const loc = Intl.DateTimeFormat().resolvedOptions().locale ?? '';
    const part = loc.split(/[-_]/).find((p) => /^[A-Z]{2}$/.test(p));
    return isCountry(part) ? part : undefined;
  } catch {
    return undefined;
  }
}

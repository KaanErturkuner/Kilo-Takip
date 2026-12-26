import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

/**
 * Supabase bağlantısı.
 * publishable (anon) anahtar gizli değildir — istemciye gömülmek üzere tasarlanmıştır;
 * verilerin güvenliğini tablolardaki satır bazlı güvenlik (RLS) sağlar.
 */
const SUPABASE_URL = 'https://dyfozrwsdrlilffewjci.supabase.co';
const SUPABASE_ANON_KEY =
  'sb_publishable_xkfDhqRZtnrULXYB7JrfDg_JWVXu1uB';

/** Oturumun cihazdaki anahtarı — kütüphanenin varsayılan adıyla aynı, açık oturumlar korunur. */
export const AUTH_STORAGE_KEY = 'sb-dyfozrwsdrlilffewjci-auth-token';

/** Web sürümünün adresi; e-postadaki onay ve şifre sıfırlama bağlantıları buraya döner. */
export const WEB_URL = 'https://kaanerturkuner.github.io/Kilo-Takip/';

/**
 * E-postadaki bağlantıyla mı gelindi (yalnızca web). İstemci adresi okuyup
 * temizlediği için ondan önce bakılır.
 */
export const authLink: 'recovery' | 'expired' | null = (() => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const hash = window.location.hash;
  if (/[#&]error(_code)?=/.test(hash)) return 'expired';
  return /[#&]type=recovery(&|$)/.test(hash) ? 'recovery' : null;
})();

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    storageKey: AUTH_STORAGE_KEY,
    autoRefreshToken: true,
    persistSession: true,
    // Telefonda URL üzerinden oturum yakalama yok; web'de e-posta bağlantıları böyle açılır
    detectSessionInUrl: Platform.OS === 'web',
  },
});

/** Bulutta her kullanıcının tüm verisini tutan tablo. */
export const DATA_TABLE = 'app_data';

/** İşlev hatası, HTTP durumuyla: `functions.invoke` durumu iletiye değil `context` alanına yazar. */
export function functionErrorText(error: unknown): string {
  const e = error as { message?: string; context?: { status?: number } } | null;
  return `${e?.message ?? error} ${e?.context?.status ?? ''}`.trim();
}

import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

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

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    storageKey: AUTH_STORAGE_KEY,
    autoRefreshToken: true,
    persistSession: true,
    // Mobilde URL üzerinden oturum yakalama yok
    detectSessionInUrl: false,
  },
});

/** Bulutta her kullanıcının tüm verisini tutan tablo. */
export const DATA_TABLE = 'app_data';

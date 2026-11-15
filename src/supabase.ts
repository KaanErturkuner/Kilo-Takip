import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

/**
 * Supabase bağlantısı.
 * anon anahtarı gizli değildir — istemciye gömülmek üzere tasarlanmıştır;
 * verilerin güvenliğini tablolardaki satır bazlı güvenlik (RLS) sağlar.
 */
const SUPABASE_URL = 'https://xvymkxnkhkxfpfbxwseh.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh2eW1reG5raGt4ZnBmYnh3c2VoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI5NDMwNjEsImV4cCI6MjEwODUxOTA2MX0.i73VJHkdgKTs6aIGT0Hgshkr-weWWJX2O_jfMgVuNqc';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    // Mobilde URL üzerinden oturum yakalama yok
    detectSessionInUrl: false,
  },
});

/** Bulutta her kullanıcının tüm verisini tutan tablo. */
export const DATA_TABLE = 'app_data';

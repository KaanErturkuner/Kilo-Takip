import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = 'kilotakip:';

export const KEYS = {
  weights: PREFIX + 'weights',
  diets: PREFIX + 'diets',
  analyses: PREFIX + 'analyses',
  workouts: PREFIX + 'workouts',
  settings: PREFIX + 'settings',
  seeded: PREFIX + 'seeded-v1',
  measures: PREFIX + 'measures',
  shopping: PREFIX + 'shopping',
  planV2: PREFIX + 'plan-v2',
  water: PREFIX + 'water',
  gymSessions: PREFIX + 'gym-sessions',
  gymDraft: PREFIX + 'gym-draft',
  shoppingExtra: PREFIX + 'shopping-extra',
  plan: PREFIX + 'plan',
  labNotes: PREFIX + 'lab-notes',
  labFiles: PREFIX + 'lab-files',
  dietLogs: PREFIX + 'diet-logs',
  userFoods: PREFIX + 'user-foods',
  /** Kullanıcının kendi tarifleri. */
  recipes: PREFIX + 'recipes',
  theme: PREFIX + 'theme',
  themeBg: PREFIX + 'theme-bg',
  /** Mini'nin son 20 dakikalık sohbeti (yalnızca cihazda). */
  miniChat: PREFIX + 'mini-chat',
  /** Gün raporunun sohbete en son eklendiği gün. */
  miniReportDay: PREFIX + 'mini-report-day',
  /** Kullanıcıya "yeni rozet" olarak gösterilmiş rozetlerin anahtarları. */
  badgesSeen: PREFIX + 'badges-seen',
  /** Kilo okuma izni bu cihazda istendi mi; ayar hesapla gezer, izin gezmez. */
  healthWeightAsked: PREFIX + 'health-weight-asked',
  /** Tartılarak doğrulanan yemek fotoğrafı tahminleri. */
  photoChecks: PREFIX + 'photo-checks',
  /** Bu kurulumun rastgele kimliği (`device.ts`). */
  deviceId: PREFIX + 'device-id',
  /** Bu cihazda en son hangi hesap açıktı — hesap değişince yerel kopya temizlenir. */
  lastUser: PREFIX + 'last-user',
  /** Son eşitlenen hâlin özeti (`SyncBase`): açılışta ve gönderimde birleştirme buna göre yapılır. */
  syncBase: PREFIX + 'sync-base',
};

export async function load<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function save(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // sessizce geç — veri kaybı yerine uygulamanın çalışmaya devam etmesi öncelikli
  }
}

export async function wipe(): Promise<void> {
  await AsyncStorage.multiRemove(Object.values(KEYS));
}

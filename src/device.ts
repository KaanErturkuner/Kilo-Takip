import * as Notifications from 'expo-notifications';
import * as Updates from 'expo-updates';
import { Platform } from 'react-native';
import { Alert } from './alert';
import { t } from './i18n';
import { ensureChannel } from './notifications';
import { KEYS, load, save } from './storage';
import { supabase } from './supabase';
import { uid } from './utils';

/**
 * Cihaz kaydı ve yönetici mesajları. Bildirim adresi yalnızca kişi bildirime
 * zaten izin verdiyse alınır; burada izin istenmez. Mesaj, bildirim ulaşmasa
 * bile uygulama açılınca gösterilir.
 */
const PROJECT_ID = 'fd1170a2-3539-486d-b9e0-7ecdd9db6747';
const REGISTER_EVERY = 60 * 60_000;

let registeredAt = 0;
/** Son kaydın hesabı ve izin durumu; biri değişince saatlik sınır beklenmez. */
let registeredFor = '';
let showing = false;

async function deviceId(): Promise<string> {
  const saved = await load<string | null>(KEYS.deviceId, null);
  if (saved) return saved;
  const id = `${uid()}${uid()}`;
  await save(KEYS.deviceId, id);
  return id;
}

async function pushToken(): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    if (!(await Notifications.getPermissionsAsync()).granted) return null;
    await ensureChannel();
    return (await Notifications.getExpoPushTokenAsync({ projectId: PROJECT_ID })).data;
  } catch {
    // Android'de Firebase kurulmadan adres alınamaz; mesaj yine uygulama içinde görünür
    return null;
  }
}

export async function registerDevice(owner: string): Promise<void> {
  const token = await pushToken();
  const state = `${owner} ${token ?? ''}`;
  if (state === registeredFor && Date.now() - registeredAt < REGISTER_EVERY) return;
  registeredFor = state;
  registeredAt = Date.now();
  try {
    const { error } = await supabase.rpc('register_device', {
      p_device: await deviceId(),
      p_platform: Platform.OS,
      p_version: Updates.runtimeVersion ?? '',
      p_token: token,
    });
    if (error) registeredAt = 0;
  } catch {
    registeredAt = 0;
  }
}

/** Çıkışta çağrılır; ağ yoksa çıkışı bekletmez. */
export async function forgetDevice(): Promise<void> {
  registeredAt = 0;
  try {
    const id = await load<string | null>(KEYS.deviceId, null);
    if (!id) return;
    await Promise.race([
      supabase.rpc('forget_device', { p_device: id }),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
  } catch {
    // kayıt sunucuda kalır; aynı telefon yeni hesapla kaydolunca adres ona geçer
  }
}

type Message = { id: number; title: string; body: string };

/** Okunmamış mesajları sırayla gösterir; kapatılan mesaj okundu sayılır. */
export async function showMessages(): Promise<void> {
  if (showing) return;
  showing = true;
  try {
    const { data } = await supabase.rpc('my_messages');
    for (const m of (data ?? []) as Message[]) {
      // Android'de başka bir uyarı bunu kapatabilir: okundu sayılmaz, sonra yeniden gösterilir
      const read = await new Promise<boolean>((resolve) =>
        Alert.alert(m.title, m.body, [{ text: t('common.ok'), onPress: () => resolve(true) }], {
          cancelable: false,
          onDismiss: () => resolve(false),
        })
      );
      if (!read) break;
      await supabase.rpc('read_message', { p_id: m.id });
    }
  } catch {
    // ağ yoksa bir sonraki açılışta denenir
  } finally {
    showing = false;
  }
}

import * as Notifications from 'expo-notifications';
import * as Updates from 'expo-updates';
import { Platform } from 'react-native';
import { Alert } from './alert';
import { Assignment, readMenu, readProgram } from './coach';
import { t } from './i18n';
import { ensureChannel } from './notifications';
import { KEYS, load, save } from './storage';
import { supabase } from './supabase';
import { TrainingDay, WeekMenu } from './types';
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

type Message = { id: number; title: string; body: string; kind?: string };

export type CoachActions = {
  sharing: boolean;
  /** İzin hiç sorulmadı. */
  askSharing: boolean;
  share: (on: boolean) => void;
  sync: () => Promise<boolean>;
  applyProgram: (program: TrainingDay[]) => boolean;
  applyMenu: (menu: WeekMenu) => boolean;
};

/** "Sonra" denen gönderiler uygulama yeniden açılana kadar sorulmaz. */
const later = new Set<number>();

type Choice = { text: string; value: string; style?: 'cancel' | 'destructive' };

/** Seçilen düğmeyi döndürür; pencere başka bir uyarı yüzünden kapanırsa null. */
const ask = (title: string, body: string, choices: Choice[]) =>
  new Promise<string | null>((resolve) =>
    Alert.alert(
      title,
      body,
      choices.map((c) => ({ text: c.text, style: c.style, onPress: () => resolve(c.value) })),
      // Android'de başka bir uyarı bunu kapatabilir
      { cancelable: false, onDismiss: () => resolve(null) }
    )
  );

/** Koçun gönderdikleri: kişi onaylamadan mevcut program ya da diyet değişmez. */
async function showAssignments(coach: () => CoachActions): Promise<void> {
  const { data } = await supabase.rpc('my_assignments');
  for (const a of (data ?? []) as Assignment[]) {
    if (later.has(a.id)) continue;
    const program = a.kind === 'program' ? readProgram(a.payload) : null;
    const menu = a.kind === 'menu' ? readMenu(a.payload) : null;
    // Bu sürümün tanımadığı içerik bekler; sonraki sürüm gösterir
    if (!program && !menu) continue;
    const summary = program
      ? program.map((d) => `${d.day}: ${d.exercises.length}`).join('\n')
      : t('rev.coach.menuDays', { n: Object.keys(menu ?? {}).length });
    const choice = await ask(
      t(program ? 'rev.coach.newProgram' : 'rev.coach.newMenu'),
      [a.note, summary, t(program ? 'rev.coach.replacesProgram' : 'rev.coach.replacesMenu')].filter(Boolean).join('\n\n'),
      [
        { text: t('rev.coach.later'), value: 'later', style: 'cancel' },
        { text: t('rev.coach.decline'), value: 'no', style: 'destructive' },
        { text: t('rev.coach.apply'), value: 'yes' },
      ]
    );
    if (choice === null || !coach().sharing) return;
    if (choice === 'later') {
      later.add(a.id);
      continue;
    }
    if (choice === 'yes' && !(program ? coach().applyProgram(program) : coach().applyMenu(menu!))) {
      later.add(a.id);
      await ask(t('rev.coach.newProgram'), t('rev.coach.noPlan'), [{ text: t('common.ok'), value: 'ok' }]);
      continue;
    }
    // Yanıt ağa takılırsa aynı oturumda ikinci kez sorulmasın
    later.add(a.id);
    await supabase.rpc('answer_assignment', { p_id: a.id, p_accept: choice === 'yes' });
  }
}

/** Eşitlenen kaydın ekrana ve `coach()` bilgisine geçmesini bekler. */
const settled = () => new Promise<boolean>((resolve) => setTimeout(() => resolve(true), 300));

/** Okunmamış mesajları sırayla gösterir; kapatılan mesaj okundu sayılır. */
export async function showMessages(coach: () => CoachActions): Promise<void> {
  if (showing) return;
  showing = true;
  try {
    const { data } = await supabase.rpc('my_messages');
    let asked = false;
    for (const m of (data ?? []) as Message[]) {
      const request = m.kind === 'share' && !coach().sharing;
      const choice = await ask(
        m.title,
        request ? `${m.body}\n\n${t('rev.coach.shareDesc')}` : m.body,
        request
          ? [{ text: t('rev.coach.notNow'), value: 'no', style: 'cancel' }, { text: t('rev.coach.share'), value: 'yes' }]
          : [{ text: t('common.ok'), value: 'ok' }]
      );
      // Kendiliğinden kapandıysa okundu sayılmaz, sonra yeniden gösterilir
      if (choice === null) return;
      if (request) {
        coach().share(choice === 'yes');
        asked = true;
      }
      await supabase.rpc('read_message', { p_id: m.id });
    }
    // Başka cihazda yanıtlanmış olabilir: önce eşitlenir, çevrimdışıyken sorulmaz
    if (!asked && coach().askSharing && (await coach().sync()) && (await settled()) && coach().askSharing) {
      const choice = await ask(t('rev.coach.title'), t('rev.coach.shareDesc'), [
        { text: t('rev.coach.notNow'), value: 'no', style: 'cancel' },
        { text: t('rev.coach.share'), value: 'yes' },
      ]);
      if (choice === null) return;
      coach().share(choice === 'yes');
    }
    if (coach().sharing) await showAssignments(coach);
  } catch {
    // ağ yoksa bir sonraki açılışta denenir
  } finally {
    showing = false;
  }
}

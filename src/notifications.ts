import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { formatNumber, getLocale, t } from './i18n';
import { Reminders, Settings, TimeOfDay } from './types';

const CHANNEL_ID = 'kilo-takip';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensurePermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

export async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Kilo Takip',
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: '#38BDF8',
    });
  } catch {
    // kanal kurulamazsa bildirim yine de denenecek
  }
}

const androidChannel = Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {};

export const DEFAULT_REMINDERS: Reminders = {
  weight: { enabled: true, hour: 8, minute: 0 },
  water: {
    enabled: true,
    start: { hour: 8, minute: 0 },
    end: { hour: 23, minute: 0 },
    intervalHours: 2,
  },
  measure: { enabled: false, days: [6], hour: 9, minute: 0 },
  meals: {
    enabled: false,
    leadMinutes: 60,
    followUp: true,
    followUpMinutes: 60,
    items: [
      { key: 'breakfast', label: 'Kahvaltı', enabled: true, hour: 10, minute: 0 },
      { key: 'lunch', label: 'Öğle yemeği', enabled: true, hour: 13, minute: 0 },
      { key: 'dinner', label: 'Akşam yemeği', enabled: true, hour: 18, minute: 30 },
      { key: 'snack', label: 'Gece atıştırması', enabled: false, hour: 21, minute: 30 },
    ],
  },
};

/**
 * Öğün hatırlatmasının görünen adı. `label` ayarlarda Türkçe saklanır ve
 * diyet kayıtlarıyla eşleşmek için anahtar gibi kullanılır — çevrilmez.
 * Varsayılan adsa geçerli dile çevrilir, değilse olduğu gibi gösterilir.
 */
export function reminderMealLabel(meal: { key: string; label: string }): string {
  const def = DEFAULT_REMINDERS.meals.items.find((m) => m.key === meal.key);
  if (def && def.label === meal.label) return t(`water.notif.meal.${meal.key}`);
  return meal.label;
}

function atTime(day: Date, t: TimeOfDay): Date {
  const d = new Date(day);
  d.setHours(t.hour, t.minute, 0, 0);
  return d;
}

function minutesToTime(totalMinutes: number): TimeOfDay {
  const m = ((totalMinutes % 1440) + 1440) % 1440;
  return { hour: Math.floor(m / 60), minute: m % 60 };
}

/**
 * Su hatırlatmalarının saatlerini hesaplar.
 *
 * Kural: son su girişinden itibaren `intervalHours` saat sonra hatırlatır.
 * Gün içinde hiç su girilmemişse pencerenin başlangıcı referans alınır.
 * Pencere dışına taşan saatlerde bildirim kurulmaz — 23:00 bitişinde
 * 22:10'da içilen su 00:10'a denk geldiği için hatırlatma üretmez.
 *
 * Bugün ve yarın için kurar; uygulama her açıldığında ve her su girişinde
 * yeniden hesaplandığı için zincir kendini tazeler.
 */
export function waterReminderTimes(
  cfg: Reminders['water'],
  lastWater: Date | null,
  now: Date = new Date()
): Date[] {
  const times: Date[] = [];
  if (!cfg.enabled) return times;
  const intervalMs = Math.max(0.25, cfg.intervalHours) * 3600_000;

  for (let dayOffset = 0; dayOffset <= 1; dayOffset++) {
    const day = new Date(now);
    day.setDate(day.getDate() + dayOffset);
    const winStart = atTime(day, cfg.start);
    const winEnd = atTime(day, cfg.end);
    if (winEnd <= winStart) continue;

    const sameDayAsLast =
      lastWater != null && dayOffset === 0 && lastWater >= winStart && lastWater <= winEnd;
    const anchor = sameDayAsLast ? (lastWater as Date) : winStart;

    for (let t = anchor.getTime() + intervalMs; t <= winEnd.getTime(); t += intervalMs) {
      const when = new Date(t);
      if (when.getTime() > now.getTime() + 30_000) times.push(when);
    }
  }
  return times.slice(0, 20);
}

type ScheduleItem = {
  title: string;
  body: string;
  trigger: Notifications.NotificationTriggerInput;
};

function buildSchedule(
  settings: Settings,
  lastWater: Date | null,
  now: Date,
  waterGoalMet: boolean
): ScheduleItem[] {
  const r = settings.reminders ?? DEFAULT_REMINDERS;
  const items: ScheduleItem[] = [];

  if (r.weight?.enabled) {
    items.push({
      title: t('water.notif.weightTitle'),
      body: t('water.notif.weightBody'),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: r.weight.hour,
        minute: r.weight.minute,
      },
    });
  }

  if (r.water?.enabled) {
    // Günlük hedef tamamlandıysa o gün için hatırlatma kurulmaz;
    // yarının zinciri yine de kurulsun diye sadece bugünküler atlanır.
    const endToday = atTime(now, r.water.end);
    for (const when of waterReminderTimes(r.water, lastWater, now)) {
      if (waterGoalMet && when <= endToday) continue;
      items.push({
        title: t('water.notif.waterTitle'),
        body: t('water.notif.waterBody', { h: formatNumber(r.water.intervalHours, 1) }),
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
      });
    }
  }

  if (r.measure?.enabled) {
    for (const day of r.measure.days) {
      // Uygulamada 0 = Pazartesi, Apple/Expo tarafında 1 = Pazar
      const weekday = ((day + 1) % 7) + 1;
      items.push({
        title: t('water.notif.measureTitle'),
        body: t('water.notif.measureBody'),
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday,
          hour: r.measure.hour,
          minute: r.measure.minute,
        },
      });
    }
  }

  if (r.meals?.enabled) {
    for (const meal of r.meals.items) {
      if (!meal.enabled) continue;
      const lead = minutesToTime(meal.hour * 60 + meal.minute - r.meals.leadMinutes);
      const name = reminderMealLabel(meal);
      const time = `${String(meal.hour).padStart(2, '0')}:${String(meal.minute).padStart(2, '0')}`;
      items.push({
        title: t('water.notif.mealLeadTitle', { meal: name }),
        body: t('water.notif.mealLeadBody', {
          time,
          meal: name,
          mealLower: name.toLocaleLowerCase(getLocale()),
        }),
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: lead.hour,
          minute: lead.minute,
        },
      });

      // Öğünü işaretlemeyi hatırlatma. Günlük tekrarlayan bildirim olduğu
      // için "işaretlediysen bu bildirimi yok say" diye yazıyoruz; yerel
      // bildirimler tetiklenme anında kaydı okuyamıyor.
      if (r.meals.followUp !== false) {
        const after = minutesToTime(
          meal.hour * 60 + meal.minute + (r.meals.followUpMinutes ?? 60)
        );
        items.push({
          title: t('water.notif.mealFollowTitle', { meal: name }),
          body: t('water.notif.mealFollowBody'),
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: after.hour,
            minute: after.minute,
          },
        });
      }
    }
  }

  return items;
}

/**
 * Tüm hatırlatmaları ayarlara göre yeniden kurar.
 * Her su girişinde ve uygulama açılışında çağrılır.
 */
export async function syncReminders(
  settings: Settings,
  lastWater: Date | null = null,
  waterGoalMet = false
): Promise<boolean> {
  try {
    const items = buildSchedule(settings, lastWater, new Date(), waterGoalMet);

    if (items.length === 0) {
      await Notifications.cancelAllScheduledNotificationsAsync();
      restNotifId = null;
      await armRestEnd();
      return true;
    }

    const ok = await ensurePermission();
    if (!ok) return false;
    await ensureChannel();
    await Notifications.cancelAllScheduledNotificationsAsync();
    // Dinlenme bildirimi de bu toplu iptalle gider; açıksa yeniden kurulur
    restNotifId = null;

    for (const it of items) {
      await Notifications.scheduleNotificationAsync({
        content: { title: it.title, body: it.body, ...androidChannel },
        trigger: it.trigger,
      });
    }
    await armRestEnd();
    return true;
  } catch {
    // Expo Go'da bildirimler kısıtlı olabilir; uygulama çalışmaya devam eder
    return false;
  }
}

export async function cancelAllReminders(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // yok sayılabilir
  }
  restNotifId = null;
  await armRestEnd();
}

/** Ayar ekranında "şu an kaç bildirim kurulu" göstermek için. */
export async function scheduledCount(): Promise<number> {
  try {
    const list = await Notifications.getAllScheduledNotificationsAsync();
    return list.length;
  } catch {
    return 0;
  }
}

// ---- Dinlenme sayacı bildirimi (spor antrenmanı) ----

/** Bildirim kategorisi: dinlenme bitince "Yaptım" / "Atla" eylemleri. */
export const WORKOUT_CATEGORY = 'workoutRest';
export const WORKOUT_ACTION_DONE = 'workoutDone';
export const WORKOUT_ACTION_SKIP = 'workoutSkip';

let restNotifId: string | null = null;
let restEndsAt: number | null = null;

/**
 * Kategori eylemlerini kaydeder. Uygulama açılışında bir kez çağrılır.
 * Buton adları o anki dile göre yazılır.
 */
export async function registerWorkoutCategories(): Promise<void> {
  try {
    await Notifications.setNotificationCategoryAsync(WORKOUT_CATEGORY, [
      { identifier: WORKOUT_ACTION_DONE, buttonTitle: t('rest.actionDone') },
      { identifier: WORKOUT_ACTION_SKIP, buttonTitle: t('rest.actionSkip') },
    ]);
  } catch {
    // kategori desteklenmiyorsa bildirim düz gösterilir
  }
}

/** Bekleyen dinlenme bildirimi varsa, sonraki zamanlamaya kadar tutulan bitiş anından kurar. */
async function armRestEnd(): Promise<void> {
  if (restEndsAt == null || restEndsAt <= Date.now() + 1000) return;
  try {
    const ok = await ensurePermission();
    if (!ok) return;
    await ensureChannel();
    restNotifId = await Notifications.scheduleNotificationAsync({
      content: {
        title: t('rest.notifTitle'),
        body: t('rest.notifBody'),
        categoryIdentifier: WORKOUT_CATEGORY,
        ...androidChannel,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(restEndsAt) },
    });
  } catch {
    // Expo Go'da ya da izin yokken sessizce geçilir
  }
}

/** Dinlenme bitişini kurar. Önceki dinlenme bildirimi varsa yerine geçer. */
export async function scheduleRestEnd(endsAt: number): Promise<void> {
  await cancelRestEnd();
  restEndsAt = endsAt;
  await armRestEnd();
}

/** Dinlenme durduğunda ya da iptal edildiğinde bekleyen bildirimi kaldırır. */
export async function cancelRestEnd(): Promise<void> {
  const id = restNotifId;
  restNotifId = null;
  restEndsAt = null;
  if (!id) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // zaten tetiklenmiş ya da silinmiş olabilir
  }
}

export type WorkoutAction = 'done' | 'skip';

/**
 * Bildirim eylemi dokunuşunu çözer. Eylem tanınmazsa hiçbir şey yapmaz.
 * `onAction` şimdilik çağıran tarafından bağlanır (varsayılan no-op);
 * ileride "yapılan seti kaydet" gibi bir işlem buradan yapılabilir.
 */
export function handleWorkoutAction(
  actionId: string,
  onAction: (action: WorkoutAction) => void = () => {}
): void {
  if (actionId === WORKOUT_ACTION_DONE) onAction('done');
  else if (actionId === WORKOUT_ACTION_SKIP) onAction('skip');
  else return;
  // Bildirim tetiklendi ve kullanıcı eylem seçti; bekleyen kayıt kalmaz
  restNotifId = null;
  restEndsAt = null;
}

import { t } from './i18n';
import { DATA_TABLE, supabase } from './supabase';
import {
  BodyAnalysis,
  DietDay,
  DietProgram,
  GymSession,
  LabFile,
  LabNote,
  MeasureEntry,
  Settings,
  ShoppingExtra,
  UserPlan,
  UserFood,
  Recipe,
  WaterEntry,
  WeightEntry,
  Workout,
} from './types';

/**
 * Kullanıcının tüm uygulama verisi tek bir JSON olarak buluta yazılır.
 * İki kişi, iki telefon ve birkaç bin kayıt için bu yaklaşım hem çok daha
 * basit hem de çevrimdışı çalışmayı doğal olarak çözüyor: cihaz kendi
 * kopyasıyla çalışır, bağlantı gelince bütünü yazar.
 */
export type Snapshot = {
  version: 1;
  weights: WeightEntry[];
  diets: DietProgram[];
  analyses: BodyAnalysis[];
  workouts: Workout[];
  measures: MeasureEntry[];
  shoppingChecked: string[];
  shoppingExtra: ShoppingExtra[];
  plan: UserPlan | null;
  water: WaterEntry[];
  gymSessions: GymSession[];
  gymDraft: GymSession | null;
  /** Tahlil notları ve eklenen dosyaların kayıtları (dosyalar cihazda kalır). */
  labNotes: LabNote[];
  labFiles: LabFile[];
  /** Gün gün diyet kaydı: hangi öğün yenmiş, hangisi atlanmış. */
  dietLogs: DietDay[];
  /** Kullanıcının kendi eklediği besinler. */
  userFoods: UserFood[];
  /** Eski kayıtlarda yok; uygulanırken boş liste sayılır. */
  recipes?: Recipe[];
  settings: Settings;
};

export type PullResult =
  | { kind: 'found'; snapshot: Snapshot; updatedAt: string }
  | { kind: 'empty' }
  | { kind: 'error'; message: string };

export async function pullCloud(userId: string): Promise<PullResult> {
  try {
    const { data, error } = await supabase
      .from(DATA_TABLE)
      .select('data, updated_at')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) return { kind: 'error', message: error.message };
    if (!data || !data.data || Object.keys(data.data).length === 0) return { kind: 'empty' };

    return {
      kind: 'found',
      snapshot: data.data as Snapshot,
      updatedAt: data.updated_at as string,
    };
  } catch (e: any) {
    return { kind: 'error', message: e?.message ?? t('app.sync.connectionFailed') };
  }
}

export async function pushCloud(userId: string, snapshot: Snapshot): Promise<string | null> {
  try {
    const { error } = await supabase
      .from(DATA_TABLE)
      .upsert({ user_id: userId, data: snapshot }, { onConflict: 'user_id' });
    return error ? error.message : null;
  } catch (e: any) {
    return e?.message ?? t('app.sync.connectionFailed');
  }
}

/**
 * İki kayıt listesini id'ye göre birleştirir. Bulutta olmayan yerel kayıtlar
 * (henüz gönderilmemiş) kaybolmaz. Aynı id'de yerel kayıt öncelikli: bu cihazda
 * en son düzenlenen. Silmeler yerelde kalır; iz (tombstone) tutulmaz.
 */
export function mergeById<T extends { id: string }>(local: T[] = [], remote: T[] = []): T[] {
  const map = new Map<string, T>();
  for (const x of remote) map.set(x.id, x);
  for (const x of local) map.set(x.id, x);
  return [...map.values()];
}

/** Kullanıcı hesabını ve bulut verisini tamamen siler. */
export async function wipeCloud(userId: string): Promise<string | null> {
  try {
    const { error } = await supabase.from(DATA_TABLE).delete().eq('user_id', userId);
    return error ? error.message : null;
  } catch (e: any) {
    return e?.message ?? t('app.sync.connectionFailed');
  }
}

/** Snapshot'ta kayda değer veri var mı — ilk girişte yön belirlemek için. */
export function hasContent(s: Partial<Snapshot> | null | undefined): boolean {
  if (!s) return false;
  return Boolean(
    s.weights?.length ||
      s.analyses?.length ||
      s.workouts?.length ||
      s.water?.length ||
      s.gymSessions?.length ||
      s.measures?.length ||
      s.diets?.length
  );
}

function mergeBy<T>(key: (x: T) => string, local: T[] = [], remote: T[] = []): T[] {
  const map = new Map<string, T>();
  for (const x of remote) map.set(key(x), x);
  for (const x of local) map.set(key(x), x);
  return [...map.values()];
}

/**
 * Bu cihazda buluta gitmemiş değişiklik varken yapılan birleştirme: kayıtlar
 * birleşir, çakışmada bu cihazdaki kazanır. Çevrimdışı girilen kilo, öğün ve
 * su kayıtları açılışta silinmesin. Çevrimdışı silinen bir kayıt geri gelebilir;
 * veri kaybetmektense bu yeğlenir.
 */
export function mergeSnapshots(local: Snapshot, remote: Snapshot): Snapshot {
  const byDate = (x: { date: string }) => x.date;
  const remoteDays = new Map((remote.dietLogs ?? []).map((d) => [d.date, d]));
  return {
    ...remote,
    ...local,
    weights: mergeBy(byDate, local.weights, remote.weights),
    measures: mergeBy(byDate, local.measures, remote.measures),
    diets: mergeById(local.diets, remote.diets),
    analyses: mergeById(local.analyses, remote.analyses),
    workouts: mergeById(local.workouts, remote.workouts),
    gymSessions: mergeById(local.gymSessions, remote.gymSessions),
    water: mergeById(local.water, remote.water),
    labNotes: mergeById(local.labNotes, remote.labNotes),
    labFiles: mergeById(local.labFiles, remote.labFiles),
    userFoods: mergeById(local.userFoods, remote.userFoods),
    recipes: mergeById(local.recipes, remote.recipes),
    dietLogs: mergeBy(
      byDate,
      local.dietLogs.map((d) => ({
        ...d,
        meals: mergeBy((m) => m.meal, d.meals, remoteDays.get(d.date)?.meals),
      })),
      remote.dietLogs
    ),
    plan: local.plan ?? remote.plan,
    settings: { ...remote.settings, ...local.settings },
  };
}

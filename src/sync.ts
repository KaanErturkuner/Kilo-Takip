import { t } from './i18n';
import { DATA_TABLE, supabase } from './supabase';
import {
  BodyAnalysis,
  DietDay,
  DietProgram,
  Food,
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
  WeekMenu,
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
  /** Birleştirerek yazan sürümlerin işareti; eski sürümler yazınca kaybolur. */
  syncV?: 2;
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

/** Bulut kaydının zaman damgası; kayıt yoksa null. Tüm veriyi indirmeden değişiklik var mı diye bakılır. */
export async function cloudStamp(userId: string): Promise<{ stamp: string | null } | { error: string }> {
  try {
    const { data, error } = await supabase
      .from(DATA_TABLE)
      .select('updated_at')
      .eq('user_id', userId)
      .maybeSingle();
    return error ? { error: error.message } : { stamp: (data?.updated_at as string) ?? null };
  } catch (e: any) {
    return { error: e?.message ?? t('app.sync.connectionFailed') };
  }
}

/**
 * Veriyi buluta yazar; başarılıysa kaydın yeni zaman damgası döner. `expected`
 * verilirse yalnız kayıt hâlâ o damgadaysa yazılır; araya başka cihaz girdiyse
 * `conflict` döner ve hiçbir şey ezilmez.
 */
export async function pushCloud(
  userId: string,
  snapshot: Snapshot,
  expected?: string
): Promise<{ stamp: string } | { error: string } | { conflict: true }> {
  const data = { ...snapshot, syncV: 2 };
  try {
    const query = expected
      ? supabase.from(DATA_TABLE).update({ data }).eq('user_id', userId).eq('updated_at', expected)
      : supabase.from(DATA_TABLE).upsert({ user_id: userId, data }, { onConflict: 'user_id' });
    const res = await query.select('updated_at').maybeSingle();
    if (res.error) return { error: res.error.message };
    return res.data ? { stamp: res.data.updated_at as string } : { conflict: true };
  } catch (e: any) {
    return { error: e?.message ?? t('app.sync.connectionFailed') };
  }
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

/* ------------------------------------------------------------------ */
/* Üç yönlü birleştirme                                                */
/* ------------------------------------------------------------------ */

/**
 * Son eşitlenen hâl. Kaydın tamamı değil, kayıt başına kısa bir özet saklanır;
 * "bu cihazda ne değişti" sorusu bununla yanıtlanır.
 */
export type SyncBase = {
  stamp: string;
  hashes: Record<string, string>;
  /** Kullanıcı her şeyi sıfırladı ve bu henüz buluta gitmedi: boş yerel kopya bilerek boş. */
  reset?: boolean;
  /** Bulutla hiç karşılaştırılmadan alındı (çevrimdışı ilk açılış): bulutta olmayan kayıt silinmiş sayılmaz. */
  provisional?: boolean;
};

/** Kayıt kayıt birleşen listeler ve her birinin anahtarı. */
const LISTS = {
  weights: 'date',
  measures: 'date',
  diets: 'id',
  analyses: 'id',
  workouts: 'id',
  gymSessions: 'id',
  water: 'id',
  labNotes: 'id',
  labFiles: 'id',
  userFoods: 'id',
  recipes: 'id',
  shoppingExtra: 'id',
} as const;
/** Alan alan birleşen nesneler. */
const OBJECTS = ['plan', 'settings'] as const;
/** Bütün olarak taşınan değerler. */
const SCALARS = ['shoppingChecked', 'gymDraft'] as const;

const path = (...parts: string[]) => JSON.stringify(parts);

/** Snapshot'ı "yol → değer" tablosuna açar. */
function flatten(s: Partial<Snapshot>): Map<string, unknown> {
  const out = new Map<string, unknown>();
  const put = (value: unknown, ...parts: string[]) => {
    let key = path(...parts);
    // Eski kayıtlarda aynı anahtar iki kez geçebilir; ikisi de korunur
    for (let n = 2; out.has(key); n++) key = path(...parts, String(n));
    out.set(key, value);
  };
  for (const [field, id] of Object.entries(LISTS)) {
    for (const x of (s[field as keyof typeof LISTS] ?? []) as unknown as Record<string, unknown>[]) {
      put(x, field, String(x[id]));
    }
  }
  for (const d of s.dietLogs ?? []) for (const m of d.meals ?? []) put(m, 'dietLogs', d.date, m.meal);
  for (const field of OBJECTS) {
    for (const [k, v] of Object.entries(s[field] ?? {})) {
      // Haftalık program öğün öğün birleşir: iki cihazda farklı gün düzenlenebilir
      if (field === 'settings' && k === 'weekMenu') {
        for (const [day, meals] of Object.entries((v ?? {}) as WeekMenu)) {
          for (const [meal, items] of Object.entries(meals)) put(items, field, k, day, meal);
        }
      } else if (v !== undefined) put(v, field, k);
    }
  }
  for (const field of SCALARS) if (s[field] != null) put(s[field], field);
  return out;
}

function unflatten(flat: Map<string, unknown>): Snapshot {
  const out: Record<string, any> = { version: 1, dietLogs: [], plan: null, settings: {}, shoppingChecked: [], gymDraft: null };
  for (const field of Object.keys(LISTS)) out[field] = [];
  const days = new Map<string, DietDay>();
  for (const [key, value] of flat) {
    const [field, k, day, meal] = JSON.parse(key) as string[];
    if (field in LISTS) out[field].push(value);
    else if (field === 'dietLogs') {
      if (!days.has(k)) days.set(k, { date: k, meals: [] });
      days.get(k)!.meals.push(value as DietDay['meals'][number]);
    } else if (field === 'settings' && k === 'weekMenu') {
      const menu: WeekMenu = (out.settings.weekMenu ??= {});
      (menu[day] ??= {})[meal] = value as Food[];
    } else if (field === 'plan' || field === 'settings') out[field] = { ...out[field], [k]: value };
    else out[field] = value;
  }
  out.dietLogs = [...days.values()];
  return out as Snapshot;
}

/** Anahtar sırasından bağımsız metin: veritabanı (jsonb) nesne anahtarlarını yeniden sıralar. */
function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map((x) => stable(x ?? null)).join(',')}]`;
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o)
      .filter((k) => o[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable(o[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(v ?? null);
}

/** 53 bitlik özet (cyrb53) — güvenlik için değil, değişiklik fark etmek için. */
function hash(text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

export function snapshotHashes(s: Partial<Snapshot>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of flatten(s)) out[k] = hash(stable(v));
  return out;
}

export function sameHashes(a: Record<string, string>, b: Record<string, string>): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => a[k] === b[k]);
}

/** Bir listede en az bu kadar kayıt birden yok olduysa silme değil, okuma hatası sayılır. */
const LOST_MIN = 4;

/**
 * Cihazdaki kopyası kaybolmuş alanlar (depo okunamadı ya da silindi). Bunlarda
 * "yerelde yok" bilgisi "kullanıcı sildi" anlamına gelmez; bulut geçerli olur.
 */
function lostFields(l: Map<string, unknown>, base: SyncBase): Set<string> {
  const lost = new Set<string>();
  if (base.reset) return lost;
  const field = (key: string) => (JSON.parse(key) as string[])[0];
  const now = new Set([...l.keys()].map(field));
  const before: Record<string, number> = {};
  for (const key of Object.keys(base.hashes)) before[field(key)] = (before[field(key)] ?? 0) + 1;
  for (const [f, n] of Object.entries(before)) {
    if (f === 'gymDraft' || f === 'shoppingChecked' || now.has(f)) continue;
    if (f === 'plan' || n >= LOST_MIN) lost.add(f);
  }
  // Ayarlar okunamazsa varsayılanlar gelir; kurulum tarihi yoksa kopya kayıptır
  const setup = path('settings', 'onboardedAt');
  if (setup in base.hashes && !l.has(setup)) lost.add('settings');
  return lost;
}

/**
 * Yerel ve bulut kopyasını son eşitlenen hâle göre birleştirir: bu cihazda
 * değişen (eklenen, düzenlenen, silinen) kayıtta yerel, gerisinde bulut geçerli.
 * Özet yoksa (ilk eşitleme) yalnız bulutta olmayan yerel kayıtlar eklenir;
 * çakışmada bulut kazanır.
 */
export function mergeSnapshots(local: Snapshot, remote: Snapshot, base: SyncBase | null): Snapshot {
  const l = flatten(local);
  const r = flatten(remote);
  const lost = base ? lostFields(l, base) : new Set<string>();
  // Eski sürüm bulutu birleştirmeden ezer: orada olmayan kayıt silinmiş sayılamaz
  const absentIsDeleted = base != null && !base.provisional && remote.syncV === 2;
  const out = new Map<string, unknown>();
  // Sıra: önce buluttakiler, sonra bu cihazda eklenenler
  for (const key of new Set([...r.keys(), ...l.keys()])) {
    let useLocal: boolean;
    if (!base || lost.has((JSON.parse(key) as string[])[0])) useLocal = !r.has(key);
    else if (l.has(key)) {
      const changed = hash(stable(l.get(key))) !== base.hashes[key];
      useLocal = changed || (!r.has(key) && !absentIsDeleted);
    } else useLocal = key in base.hashes; // burada vardı, silindi
    // Sağlık'tan alınan tartı, başka cihazda elle girilenin yerine geçmez
    if (useLocal && (JSON.parse(key) as string[])[0] === 'weights') {
      const mine = l.get(key) as WeightEntry | undefined;
      const theirs = r.get(key) as WeightEntry | undefined;
      if (mine?.source === 'health' && theirs && theirs.source !== 'health') useLocal = false;
    }
    const from = useLocal ? l : r;
    if (from.has(key)) out.set(key, from.get(key));
  }
  return unflatten(out);
}

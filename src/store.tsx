import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { Alert } from './alert';
import { useAuth } from './auth';
import { t } from './i18n';
import { KEYS, load, save } from './storage';
import {
  cloudStamp,
  hasContent,
  mergeSnapshots,
  pullCloud,
  PullResult,
  pushCloud,
  sameHashes,
  Snapshot,
  snapshotHashes,
  SyncBase,
} from './sync';
import { SEED_ACTIVE_WEIGHT } from './seed';
import { DEFAULT_REMINDERS } from './notifications';
import { addDays, todayKey, toKey, uid } from './utils';
import type { WidgetAction } from './widgetSync';
import {
  BodyAnalysis,
  DietDay,
  DietProgram,
  Food,
  GymSession,
  LabFile,
  LabNote,
  MealLogState,
  MeasureEntry,
  Settings,
  ShoppingExtra,
  UserFood,
  Recipe,
  UserPlan,
  WaterEntry,
  WeightEntry,
  Workout,
} from './types';

const DEFAULT_SETTINGS: Settings = {
  heightCm: 181,
  targetWeight: 85,
  weeklySportGoal: 4,
  waterGoalMl: 3000,
  reminderEnabled: true,
  reminderHour: 8,
  reminderMinute: 0,
  reminders: DEFAULT_REMINDERS,
  name: '',
};

/**
 * Eski kurulumlarda `reminders` yok; sabah tartısı ayarını oradan taşıyıp
 * eksik alanları varsayılanlarla tamamlar.
 */
/** Sıfır durum: hem yeni hesapta hem "her şeyi sıfırla"da kullanılır. */
/** Araya başka cihazın yazması girdi; eşitleme baştan denenir. */
const CONFLICT = 'conflict';

function makeEmptySnapshot(): Snapshot {
  return {
    version: 1,
    weights: [],
    diets: [],
    analyses: [],
    workouts: [],
    measures: [],
    shoppingChecked: [],
    shoppingExtra: [],
    plan: null,
    water: [],
    gymSessions: [],
    gymDraft: null,
    labNotes: [],
    labFiles: [],
    dietLogs: [],
    userFoods: [],
    recipes: [],
    settings: DEFAULT_SETTINGS,
  };
}

function mergeSettings(stored: Partial<Settings> | null | undefined): Settings {
  const s = { ...DEFAULT_SETTINGS, ...(stored ?? {}) };
  const r = (stored as Settings | undefined)?.reminders;
  s.reminders = {
    ...DEFAULT_REMINDERS,
    ...(r ?? {}),
    weight: r?.weight ?? {
      enabled: s.reminderEnabled ?? true,
      hour: s.reminderHour ?? 8,
      minute: s.reminderMinute ?? 0,
    },
    water: { ...DEFAULT_REMINDERS.water, ...(r?.water ?? {}) },
    measure: { ...DEFAULT_REMINDERS.measure, ...(r?.measure ?? {}) },
    meals: {
      ...DEFAULT_REMINDERS.meals,
      ...(r?.meals ?? {}),
      items: r?.meals?.items?.length ? r.meals.items : DEFAULT_REMINDERS.meals.items,
    },
  };
  return s;
}

type Store = {
  ready: boolean;
  weights: WeightEntry[];
  diets: DietProgram[];
  analyses: BodyAnalysis[];
  workouts: Workout[];
  settings: Settings;
  measures: MeasureEntry[];
  shoppingChecked: string[];
  shoppingExtra: ShoppingExtra[];
  /** Kişinin kendi programı; yoksa kurulum ekranı gösterilir. */
  plan: UserPlan | null;
  water: WaterEntry[];
  gymSessions: GymSession[];
  /** Salon modunda yarım kalan seans; uygulama kapansa da burada durur. */
  gymDraft: GymSession | null;
  labNotes: LabNote[];
  labFiles: LabFile[];
  /** Gün gün diyet kaydı — hangi öğün yendi, hangisi atlandı. */
  dietLogs: DietDay[];
  /** Kullanıcının kendi eklediği besinler. */
  userFoods: UserFood[];
  /** Kullanıcının kendi tarifleri. */
  recipes: Recipe[];
  addRecipe: (r: Omit<Recipe, 'id' | 'createdAt'>) => void;
  updateRecipe: (id: string, patch: Pick<Recipe, 'name' | 'items' | 'portions'>) => void;
  removeRecipe: (id: string) => void;

  addUserFood: (food: Omit<UserFood, 'id' | 'createdAt'>) => void;
  removeUserFood: (id: string) => void;

  addLabNote: (title: string, text: string) => void;
  updateLabNote: (id: string, patch: Partial<Omit<LabNote, 'id'>>) => void;
  removeLabNote: (id: string) => void;
  addLabFile: (entry: Omit<LabFile, 'id' | 'addedAt'>) => LabFile;
  updateLabFile: (id: string, patch: Partial<Omit<LabFile, 'id'>>) => void;
  removeLabFile: (id: string) => void;

  /** Bir öğünü yenmiş/atlanmış olarak işaretler; 'pending' kaydı siler. */
  setMealState: (date: string, meal: string, state: MealLogState) => void;
  /** O güne özel besin değişikliği; null verilince programa döner. */
  setMealItems: (date: string, meal: string, items: Food[] | null) => void;

  addWater: (ml: number) => void;
  /** iOS widget düğmeleriyle eklenen kayıtları işler; aynı kayıt ikinci kez gelirse yok sayılır. */
  applyWidgetActions: (actions: WidgetAction[]) => void;
  /** Geçmiş bir güne su girişi — aylık takvimden kullanılıyor. */
  addWaterOn: (date: string, ml: number) => void;
  removeWater: (id: string) => void;
  clearWaterDay: (date: string) => void;

  setGymDraft: (draft: GymSession | null) => void;
  finishGymSession: (session: GymSession) => void;
  removeGymSession: (id: string) => void;

  upsertMeasure: (m: MeasureEntry) => void;
  removeMeasure: (date: string) => void;
  toggleShopping: (id: string) => void;
  setPlan: (plan: UserPlan | null) => void;
  addShoppingExtra: (name: string, amount?: string) => void;
  removeShoppingExtra: (id: string) => void;
  clearShopping: () => void;

  setWeight: (entry: WeightEntry) => void;
  removeWeight: (date: string) => void;
  /** Sağlık deposundan alınan tartılar; elle girilen günün üstüne yazmaz. */
  importWeights: (entries: WeightEntry[]) => void;
  /** Bütün kayıtların o anki hâli (yedek dosyası için). */
  getSnapshot: () => Snapshot;

  upsertDiet: (diet: DietProgram) => void;
  removeDiet: (id: string) => void;

  upsertAnalysis: (a: BodyAnalysis) => void;
  removeAnalysis: (id: string) => void;

  upsertWorkouts: (list: Workout[]) => void;
  removeWorkout: (id: string) => void;
  toggleWorkoutDone: (id: string) => void;

  updateSettings: (patch: Partial<Settings>) => void;
  resetAll: () => void;

  /** Bulut senkronizasyonunun durumu — ayarlar ekranında gösterilir. */
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
  syncNow: () => Promise<boolean>;
};

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline';

const Ctx = createContext<Store | null>(null);

const byDateAsc = <T extends { date: string }>(a: T, b: T) => a.date.localeCompare(b.date);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [diets, setDiets] = useState<DietProgram[]>([]);
  const [analyses, setAnalyses] = useState<BodyAnalysis[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [measures, setMeasures] = useState<MeasureEntry[]>([]);
  const [shoppingChecked, setShoppingChecked] = useState<string[]>([]);
  const [shoppingExtra, setShoppingExtra] = useState<ShoppingExtra[]>([]);
  const [plan, setPlanState] = useState<UserPlan | null>(null);
  const [water, setWater] = useState<WaterEntry[]>([]);
  const [gymSessions, setGymSessions] = useState<GymSession[]>([]);
  const [gymDraft, setGymDraftState] = useState<GymSession | null>(null);
  const [labNotes, setLabNotes] = useState<LabNote[]>([]);
  const [labFiles, setLabFiles] = useState<LabFile[]>([]);
  const [dietLogs, setDietLogs] = useState<DietDay[]>([]);
  const [userFoods, setUserFoods] = useState<UserFood[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);

  const { user, ready: authReady } = useAuth();
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  /** Bulutla ilk uzlaşma tamamlanmadan yazma yapılmaz, yoksa boş veri buluta basılır. */
  const [cloudReady, setCloudReady] = useState(false);

  useEffect(() => {
    (async () => {
      // Hesap sistemine geçildikten sonra başlangıç verisi yüklenmiyor:
      // bu veriler Kaan'ın kişisel geçmişi, yeni hesaplar boş başlamalı.
      // Mevcut cihazdaki kayıtlar ilk girişte buluta aktarılıyor.
      const seeded = await load<boolean>(KEYS.seeded, false);
      if (!seeded) {
        await Promise.all([
          save(KEYS.weights, []),
          save(KEYS.diets, []),
          save(KEYS.analyses, []),
          save(KEYS.settings, DEFAULT_SETTINGS),
          save(KEYS.seeded, true),
        ]);
      }
      // v2: Excel planına geçiş — eski diyet silinir, hedefler ve aktif kilo güncellenir
      if (!(await load<boolean>(KEYS.planV2, false))) {
        const oldW = await load<WeightEntry[]>(KEYS.weights, []);
        const oldS = await load<Settings>(KEYS.settings, DEFAULT_SETTINGS);
        await Promise.all([
          save(KEYS.diets, []),
          save(
            KEYS.weights,
            // Boş cihazda (yeni hesap) başlangıç kaydı eklenmez
            oldW.length === 0 || oldW.some((x) => x.date === SEED_ACTIVE_WEIGHT.date)
              ? oldW
              : [...oldW, SEED_ACTIVE_WEIGHT]
          ),
          save(KEYS.settings, { ...oldS, targetWeight: 85, weeklySportGoal: 4 }),
          save(KEYS.planV2, true),
        ]);
      }
      const [w, d, a, s, wo, me, sh] = await Promise.all([
        load<WeightEntry[]>(KEYS.weights, []),
        load<DietProgram[]>(KEYS.diets, []),
        load<BodyAnalysis[]>(KEYS.analyses, []),
        load<Settings>(KEYS.settings, DEFAULT_SETTINGS),
        load<Workout[]>(KEYS.workouts, []),
        load<MeasureEntry[]>(KEYS.measures, []),
        load<string[]>(KEYS.shopping, []),
      ]);
      setShoppingExtra(await load<ShoppingExtra[]>(KEYS.shoppingExtra, []));
      setPlanState(await load<UserPlan | null>(KEYS.plan, null));
      const [wa, gs, gd] = await Promise.all([
        load<WaterEntry[]>(KEYS.water, []),
        load<GymSession[]>(KEYS.gymSessions, []),
        load<GymSession | null>(KEYS.gymDraft, null),
      ]);
      setWater([...wa].sort(byDateAsc));
      setGymSessions([...gs].sort(byDateAsc));
      setGymDraftState(gd);
      setLabNotes(await load<LabNote[]>(KEYS.labNotes, []));
      setLabFiles(await load<LabFile[]>(KEYS.labFiles, []));
      setDietLogs((await load<DietDay[]>(KEYS.dietLogs, [])).sort(byDateAsc));
      setUserFoods(await load<UserFood[]>(KEYS.userFoods, []));
      setRecipes(await load<Recipe[]>(KEYS.recipes, []));
      setMeasures([...me].sort(byDateAsc));
      setShoppingChecked(sh);
      setWeights([...w].sort(byDateAsc));
      setDiets([...d].sort((x, y) => y.startDate.localeCompare(x.startDate)));
      setAnalyses([...a].sort(byDateAsc));
      setWorkouts([...wo].sort(byDateAsc));
      setSettings(mergeSettings(s));
      setReady(true);
    })();
  }, []);

  const setWeight = useCallback((entry: WeightEntry) => {
    setWeights((prev) => {
      const next = prev.filter((w) => w.date !== entry.date).concat(entry).sort(byDateAsc);
      save(KEYS.weights, next);
      return next;
    });
  }, []);

  const importWeights = useCallback((entries: WeightEntry[]) => {
    setWeights((prev) => {
      const manual = new Set(prev.filter((w) => w.source !== 'health').map((w) => w.date));
      const add = entries.filter((x) => !manual.has(x.date));
      if (!add.length) return prev;
      const days = new Set(add.map((x) => x.date));
      const next = [...prev.filter((w) => !days.has(w.date)), ...add].sort(byDateAsc);
      save(KEYS.weights, next);
      return next;
    });
  }, []);

  const removeWeight = useCallback((date: string) => {
    // Sağlık'tan gelen kayıt silinirse yeniden alınmasın; bilgi hesapla birlikte gezer
    if (weights.find((w) => w.date === date)?.source === 'health') {
      setSettings((prev) => {
        const since = addDays(todayKey(), -31);
        const healthWeightSkip = [...(prev.healthWeightSkip ?? []).filter((d) => d >= since), date];
        const next = { ...prev, healthWeightSkip };
        save(KEYS.settings, next);
        return next;
      });
    }
    setWeights((prev) => {
      const next = prev.filter((w) => w.date !== date);
      save(KEYS.weights, next);
      return next;
    });
  }, [weights]);

  const upsertDiet = useCallback((diet: DietProgram) => {
    setDiets((prev) => {
      const next = prev
        .filter((d) => d.id !== diet.id)
        .concat(diet)
        .sort((x, y) => y.startDate.localeCompare(x.startDate));
      save(KEYS.diets, next);
      return next;
    });
  }, []);

  const removeDiet = useCallback((id: string) => {
    setDiets((prev) => {
      const next = prev.filter((d) => d.id !== id);
      save(KEYS.diets, next);
      return next;
    });
  }, []);

  const upsertAnalysis = useCallback((a: BodyAnalysis) => {
    setAnalyses((prev) => {
      const next = prev.filter((x) => x.id !== a.id).concat(a).sort(byDateAsc);
      save(KEYS.analyses, next);
      return next;
    });
  }, []);

  const removeAnalysis = useCallback((id: string) => {
    setAnalyses((prev) => {
      const next = prev.filter((x) => x.id !== id);
      save(KEYS.analyses, next);
      return next;
    });
  }, []);

  const upsertWorkouts = useCallback((list: Workout[]) => {
    setWorkouts((prev) => {
      const ids = new Set(list.map((x) => x.id));
      const next = prev.filter((x) => !ids.has(x.id)).concat(list).sort(byDateAsc);
      save(KEYS.workouts, next);
      return next;
    });
  }, []);

  /** Son eşitlenen hâlin özeti (cihazda da saklanır). */
  const baseRef = useRef<SyncBase | null>(null);
  const setBase = useCallback((base: SyncBase | null) => {
    baseRef.current = base;
    save(KEYS.syncBase, base);
  }, []);
  /** Bulut işlemleri sırayla yürür; üst üste binen iki gönderim birbirini ezmesin. */
  const syncQueue = useRef<Promise<unknown>>(Promise.resolve());
  const enqueue = useCallback(<T,>(job: () => Promise<T>): Promise<T> => {
    const run = syncQueue.current.then(job, job);
    syncQueue.current = run.catch(() => undefined);
    return run;
  }, []);
  /** Verilen hâli olduğu gibi buluta yazar ve özeti yeniler. Hata metni ya da null döner. */
  const pushAs = useCallback(
    async (userId: string, s: Snapshot, expected?: string): Promise<string | null> => {
      const res = await pushCloud(userId, s, expected);
      if ('conflict' in res) return CONFLICT;
      if ('error' in res) return res.error;
      setBase({ stamp: res.stamp, hashes: snapshotHashes(s) });
      return null;
    },
    [setBase]
  );

  const removeWorkout = useCallback((id: string) => {
    // Salon seansı aynı id'yi taşır; kalırsa "geçen sefer" ve rekor silinen kayıttan okunur
    setGymSessions((prev) => {
      if (!prev.some((x) => x.id === id)) return prev;
      const next = prev.filter((x) => x.id !== id);
      save(KEYS.gymSessions, next);
      return next;
    });
    setWorkouts((prev) => {
      const next = prev.filter((x) => x.id !== id);
      save(KEYS.workouts, next);
      return next;
    });
  }, []);

  const toggleWorkoutDone = useCallback((id: string) => {
    setWorkouts((prev) => {
      const next = prev.map((x) => (x.id === id ? { ...x, done: !x.done } : x));
      save(KEYS.workouts, next);
      return next;
    });
  }, []);

  const addWater = useCallback((ml: number) => {
    const now = new Date();
    const entry: WaterEntry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      date: toKey(now),
      ml,
      at: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
    };
    setWater((prev) => {
      const next = [...prev, entry].sort(byDateAsc);
      save(KEYS.water, next);
      return next;
    });
  }, []);

  /**
   * Geçmiş bir güne toplam su girer. O günün kayıtlarının yerine tek bir
   * giriş yazar — takvimden "o gün kaç ml içtim" sorusuna cevap bu.
   */
  const addWaterOn = useCallback((date: string, ml: number) => {
    setWater((prev) => {
      const rest = prev.filter((x) => x.date !== date);
      const next =
        ml > 0
          ? [
              ...rest,
              {
                id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
                date,
                ml,
                at: '12:00',
              },
            ].sort(byDateAsc)
          : rest.sort(byDateAsc);
      save(KEYS.water, next);
      return next;
    });
  }, []);

  const removeWater = useCallback((id: string) => {
    setWater((prev) => {
      const next = prev.filter((x) => x.id !== id);
      save(KEYS.water, next);
      return next;
    });
  }, []);

  const clearWaterDay = useCallback((date: string) => {
    setWater((prev) => {
      const next = prev.filter((x) => x.date !== date);
      save(KEYS.water, next);
      return next;
    });
  }, []);

  const setGymDraft = useCallback((draft: GymSession | null) => {
    setGymDraftState(draft);
    save(KEYS.gymDraft, draft);
  }, []);

  const finishGymSession = useCallback((session: GymSession) => {
    setGymSessions((prev) => {
      const next = prev.filter((x) => x.id !== session.id).concat(session).sort(byDateAsc);
      save(KEYS.gymSessions, next);
      return next;
    });
    // Seans aynı zamanda bir antrenman kaydıdır: hafta sayacı ve sıradaki gün buradan okunur.
    // Kayıt id'si seansla aynı; aynı seans iki kez yazılmaz.
    const minutes = (() => {
      const [h1, m1] = session.startedAt.split(':').map(Number);
      const [h2, m2] = (session.endedAt ?? '').split(':').map(Number);
      if ([h1, m1, h2, m2].some((n) => Number.isNaN(n))) return undefined;
      let d = h2 * 60 + m2 - (h1 * 60 + m1);
      if (d < 0) d += 1440; // gece yarısını geçen seans
      return d >= 1 && d <= 300 ? d : undefined;
    })();
    setWorkouts((prev) => {
      const w: Workout = {
        id: session.id,
        date: session.date,
        type: session.type,
        programDay: session.programDay,
        duration: minutes,
        done: true,
      };
      const next = prev.filter((x) => x.id !== session.id).concat(w).sort(byDateAsc);
      save(KEYS.workouts, next);
      return next;
    });
    setGymDraftState(null);
    save(KEYS.gymDraft, null);
  }, []);

  const removeGymSession = useCallback((id: string) => {
    setGymSessions((prev) => {
      const next = prev.filter((x) => x.id !== id);
      save(KEYS.gymSessions, next);
      return next;
    });
    setWorkouts((prev) => {
      const next = prev.filter((x) => x.id !== id);
      save(KEYS.workouts, next);
      return next;
    });
  }, []);

  const upsertMeasure = useCallback((m: MeasureEntry) => {
    setMeasures((prev) => {
      const next = prev.filter((x) => x.date !== m.date).concat(m).sort(byDateAsc);
      save(KEYS.measures, next);
      return next;
    });
  }, []);

  const removeMeasure = useCallback((date: string) => {
    setMeasures((prev) => {
      const next = prev.filter((x) => x.date !== date);
      save(KEYS.measures, next);
      return next;
    });
  }, []);

  const toggleShopping = useCallback((id: string) => {
    setShoppingChecked((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      save(KEYS.shopping, next);
      return next;
    });
  }, []);

  const addShoppingExtra = useCallback((name: string, amount?: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setShoppingExtra((prev) => {
      const next = [...prev, { id: uid(), name: trimmed, amount: amount?.trim() || undefined }];
      save(KEYS.shoppingExtra, next);
      return next;
    });
  }, []);

  const removeShoppingExtra = useCallback((id: string) => {
    setShoppingExtra((prev) => {
      const next = prev.filter((x) => x.id !== id);
      save(KEYS.shoppingExtra, next);
      return next;
    });
  }, []);

  const clearShopping = useCallback(() => {
    setShoppingChecked([]);
    save(KEYS.shopping, []);
  }, []);

  // ---- Tahliller -------------------------------------------------------------

  const addLabNote = useCallback((title: string, text: string) => {
    const t = title.trim();
    if (!t) return;
    setLabNotes((prev) => {
      const next = [...prev, { id: uid(), title: t, text: text.trim() }];
      save(KEYS.labNotes, next);
      return next;
    });
  }, []);

  const updateLabNote = useCallback((id: string, patch: Partial<Omit<LabNote, 'id'>>) => {
    setLabNotes((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, ...patch } : n));
      save(KEYS.labNotes, next);
      return next;
    });
  }, []);

  const removeLabNote = useCallback((id: string) => {
    setLabNotes((prev) => {
      const next = prev.filter((n) => n.id !== id);
      save(KEYS.labNotes, next);
      return next;
    });
  }, []);

  const addLabFile = useCallback((entry: Omit<LabFile, 'id' | 'addedAt'>): LabFile => {
    // Kimlik dışarıda üretiliyor ki çağıran yeni kaydı hemen kullanabilsin
    // (ör. tahlil eklenir eklenmez Mini'ye yorumlatmak için).
    const created: LabFile = { ...entry, id: uid(), addedAt: new Date().toISOString() };
    setLabFiles((prev) => {
      const next = [...prev, created].sort((a, b) => b.date.localeCompare(a.date));
      save(KEYS.labFiles, next);
      return next;
    });
    return created;
  }, []);

  /** Tahlil kaydının bir kısmını günceller — Mini yorumu ve öneri kararları için. */
  const updateLabFile = useCallback((id: string, patch: Partial<Omit<LabFile, 'id'>>) => {
    setLabFiles((prev) => {
      const next = prev.map((f) => (f.id === id ? { ...f, ...patch } : f));
      save(KEYS.labFiles, next);
      return next;
    });
  }, []);

  const removeLabFile = useCallback((id: string) => {
    setLabFiles((prev) => {
      const next = prev.filter((f) => f.id !== id);
      save(KEYS.labFiles, next);
      return next;
    });
  }, []);

  const addUserFood = useCallback((food: Omit<UserFood, 'id' | 'createdAt'>) => {
    setUserFoods((prev) => {
      const next = [...prev, { ...food, id: uid(), createdAt: new Date().toISOString() }];
      save(KEYS.userFoods, next);
      return next;
    });
  }, []);

  const addRecipe = useCallback((r: Omit<Recipe, 'id' | 'createdAt'>) => {
    setRecipes((prev) => {
      const next = [...prev, { ...r, id: uid(), createdAt: new Date().toISOString() }];
      save(KEYS.recipes, next);
      return next;
    });
  }, []);

  const updateRecipe = useCallback((id: string, patch: Pick<Recipe, 'name' | 'items' | 'portions'>) => {
    setRecipes((prev) => {
      const next = prev.map((x) => (x.id === id ? { ...x, ...patch } : x));
      save(KEYS.recipes, next);
      return next;
    });
  }, []);

  const removeRecipe = useCallback((id: string) => {
    setRecipes((prev) => {
      const next = prev.filter((x) => x.id !== id);
      save(KEYS.recipes, next);
      return next;
    });
  }, []);

  const removeUserFood = useCallback((id: string) => {
    setUserFoods((prev) => {
      const next = prev.filter((f) => f.id !== id);
      save(KEYS.userFoods, next);
      return next;
    });
  }, []);

  // ---- Diyet kaydı -----------------------------------------------------------

  /** Bir günün öğün kaydını değiştirip boş kalan günleri listeden atar. */
  const patchDietLog = useCallback(
    (date: string, meal: string, patch: (prev: DietDay['meals'][number] | undefined) => DietDay['meals'][number] | null) => {
      setDietLogs((prev) => {
        const day = prev.find((d) => d.date === date);
        const current = day?.meals.find((m) => m.meal === meal);
        const updated = patch(current);

        const others = (day?.meals ?? []).filter((m) => m.meal !== meal);
        const meals = updated ? [...others, updated] : others;

        const rest = prev.filter((d) => d.date !== date);
        const next = (meals.length ? [...rest, { date, meals }] : rest).sort(byDateAsc);
        save(KEYS.dietLogs, next);
        return next;
      });
    },
    []
  );

  const applyWidgetActions = useCallback(
    (actions: WidgetAction[]) => {
      const drinks = actions.flatMap((a) =>
        a.kind === 'water' ? [{ id: a.id, date: a.date, at: a.at, ml: a.ml }] : []
      );
      if (drinks.length) {
        setWater((prev) => {
          const known = new Set(prev.map((x) => x.id));
          const next = [...prev, ...drinks.filter((x) => !known.has(x.id))].sort(byDateAsc);
          save(KEYS.water, next);
          return next;
        });
      }
      for (const a of actions) {
        if (a.kind !== 'meal') continue;
        // Bu arada uygulamadan doldurulduysa kişinin girdiği kalır
        patchDietLog(a.date, a.meal, (prev) =>
          prev?.items?.length
            ? prev
            : { ...(prev ?? { meal: a.meal, state: 'pending' as MealLogState }), items: a.items }
        );
      }
    },
    [patchDietLog]
  );

  const setMealState = useCallback(
    (date: string, meal: string, state: MealLogState) => {
      const now = new Date();
      const at = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      patchDietLog(date, meal, (prev) => {
        // 'pending' = işareti geri al. O güne özel besin değişikliği varsa korunur.
        if (state === 'pending') {
          if (!prev?.items) return null;
          return { ...prev, meal, state: 'pending', at: undefined };
        }
        return { ...(prev ?? { meal }), meal, state, at };
      });
    },
    [patchDietLog]
  );

  const setMealItems = useCallback(
    (date: string, meal: string, items: Food[] | null) => {
      patchDietLog(date, meal, (prev) => {
        if (items == null) {
          if (!prev || prev.state === 'pending') return null;
          return { ...prev, items: undefined };
        }
        return { ...(prev ?? { meal, state: 'pending' as MealLogState }), meal, items };
      });
    },
    [patchDietLog]
  );

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      save(KEYS.settings, next);
      return next;
    });
  }, []);

  /**
   * Her şeyi sıfırla. Spor programı ve haftalık menü `plan` içinde durduğu
   * için `setPlanState(null)` ikisini birden siler; antrenman günleri, salon
   * seansları ve diyet kayıtları ayrıca temizlenir.
   *
   * Bulut kopyası BEKLETİLMEDEN yazılır: normalde yazma 2,5 saniye gecikmeli,
   * kullanıcı sıfırlamadan hemen sonra uygulamayı kapatırsa silinen program
   * bir sonraki açılışta buluttan geri geliyordu.
   */
  const resetAll = useCallback(() => {
    setWeights([]);
    setDiets([]);
    setMeasures([]);
    setShoppingChecked([]);
    setShoppingExtra([]);
    setPlanState(null);
    setAnalyses([]);
    setWorkouts([]);
    setWater([]);
    setGymSessions([]);
    setGymDraftState(null);
    setLabNotes([]);
    setLabFiles([]);
    setDietLogs([]);
    setUserFoods([]);
    setRecipes([]);
    setSettings(DEFAULT_SETTINGS);
    save(KEYS.labNotes, []);
    save(KEYS.labFiles, []);
    save(KEYS.dietLogs, []);
    save(KEYS.userFoods, []);
    save(KEYS.recipes, []);
    save(KEYS.water, []);
    save(KEYS.gymSessions, []);
    save(KEYS.gymDraft, null);
    save(KEYS.weights, []);
    save(KEYS.diets, []);
    save(KEYS.measures, []);
    save(KEYS.shopping, []);
    save(KEYS.shoppingExtra, []);
    save(KEYS.plan, null);
    save(KEYS.analyses, []);
    save(KEYS.workouts, []);
    save(KEYS.settings, DEFAULT_SETTINGS);
    // Mini'nin sohbeti ve rapor işareti de kişisel: sıfırlamada gider,
    // böylece Mini günün raporuyla yeniden karşılar.
    save(KEYS.miniChat, []);
    save(KEYS.miniReportDay, null);
    // Rozetler yeniden kazanılınca tekrar kutlansın.
    save(KEYS.badgesSeen, null);
    // Oturum açıksa buluttaki kopya da hemen boşaltılır. Gönderilemezse özet eski
    // kalır; sonraki eşitleme kayıtların silindiğini oradan anlar.
    if (baseRef.current) setBase({ ...baseRef.current, reset: true });
    if (user) void enqueue(() => pushAs(user.id, makeEmptySnapshot()));
  }, [user, enqueue, pushAs, setBase]);

  // ---- Bulut senkronizasyonu -------------------------------------------------

  const snapshot = useMemo<Snapshot>(
    () => ({
      version: 1,
      weights,
      diets,
      analyses,
      workouts,
      measures,
      shoppingChecked,
      shoppingExtra,
      plan,
      water,
      gymSessions,
      gymDraft,
      labNotes,
      labFiles,
      dietLogs,
      userFoods,
      recipes,
      settings,
    }),
    [weights, diets, analyses, workouts, measures, shoppingChecked, shoppingExtra, plan, water, gymSessions, gymDraft, labNotes, labFiles, dietLogs, userFoods, recipes, settings]
  );
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const getSnapshot = useCallback(() => snapshotRef.current, []);

  const emptySnapshot = useCallback((): Snapshot => makeEmptySnapshot(), []);

  const applySnapshot = useCallback((s: Snapshot) => {
    const w = [...(s.weights ?? [])].sort(byDateAsc);
    const d = [...(s.diets ?? [])].sort((x, y) => y.startDate.localeCompare(x.startDate));
    const a = [...(s.analyses ?? [])].sort(byDateAsc);
    const wo = [...(s.workouts ?? [])].sort(byDateAsc);
    const me = [...(s.measures ?? [])].sort(byDateAsc);
    const wa = [...(s.water ?? [])].sort(byDateAsc);
    const gs = [...(s.gymSessions ?? [])].sort(byDateAsc);
    const sh = s.shoppingChecked ?? [];
    const sx = s.shoppingExtra ?? [];
    const pl = s.plan ?? null;
    const ln = s.labNotes ?? [];
    const lf = s.labFiles ?? [];
    const dl = [...(s.dietLogs ?? [])].sort(byDateAsc);
    const uf = s.userFoods ?? [];
    const st = mergeSettings(s.settings);

    setWeights(w);
    setDiets(d);
    setAnalyses(a);
    setWorkouts(wo);
    setMeasures(me);
    setWater(wa);
    setGymSessions(gs);
    setGymDraftState(s.gymDraft ?? null);
    setShoppingChecked(sh);
    setShoppingExtra(sx);
    setPlanState(pl);
    setLabNotes(ln);
    setLabFiles(lf);
    setDietLogs(dl);
    setUserFoods(uf);
    setRecipes(s.recipes ?? []);
    setSettings(st);

    save(KEYS.weights, w);
    save(KEYS.diets, d);
    save(KEYS.analyses, a);
    save(KEYS.workouts, wo);
    save(KEYS.measures, me);
    save(KEYS.water, wa);
    save(KEYS.gymSessions, gs);
    save(KEYS.gymDraft, s.gymDraft ?? null);
    save(KEYS.shopping, sh);
    save(KEYS.shoppingExtra, sx);
    save(KEYS.plan, pl);
    save(KEYS.labNotes, ln);
    save(KEYS.labFiles, lf);
    save(KEYS.dietLogs, dl);
    save(KEYS.userFoods, uf);
    save(KEYS.recipes, s.recipes ?? []);
    save(KEYS.settings, st);
  }, []);

  /**
   * Tek eşitleme adımı: bulutta başka cihazın yazdığı bir şey varsa önce onu
   * birleştirir, sonra farkı gönderir. Hata metni ya da null döner.
   */
  const syncOnce = useCallback(
    async (userId: string, pulled?: PullResult): Promise<string | null> => {
      let err: string | null = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        const st = await cloudStamp(userId);
        if ('error' in st) return st.error;

        let remote: PullResult | null = null;
        if (st.stamp && st.stamp !== baseRef.current?.stamp) {
          // Önceden indirilen kopya yalnız hâlâ güncelse kullanılır
          remote =
            pulled?.kind === 'found' && pulled.updatedAt === st.stamp ? pulled : await pullCloud(userId);
          if (remote.kind === 'error') return remote.message;
        }

        let target = snapshotRef.current;
        if (remote?.kind === 'found') {
          const merged = mergeSnapshots(target, remote.snapshot, baseRef.current);
          merged.settings = mergeSettings(merged.settings);
          const hashes = snapshotHashes(merged);
          if (!sameHashes(hashes, snapshotHashes(target))) applySnapshot(merged);
          target = merged;
          if (sameHashes(snapshotHashes(remote.snapshot), hashes)) {
            setBase({ stamp: remote.updatedAt, hashes });
            return null;
          }
        } else if (st.stamp && baseRef.current && sameHashes(baseRef.current.hashes, snapshotHashes(target))) {
          return null; // gönderilecek bir şey yok
        }
        const expected = remote?.kind === 'found' ? remote.updatedAt : (st.stamp ?? undefined);
        err = await pushAs(userId, target, expected);
        if (err !== CONFLICT) return err;
      }
      return err;
    },
    [applySnapshot, pushAs, setBase]
  );

  /** Giriş yapıldığında bulutla uzlaş: indir, yoksa yükle, hesap değiştiyse temizle. */
  useEffect(() => {
    if (!ready || !authReady) return;
    if (!user) {
      setCloudReady(false);
      setSyncStatus('idle');
      return;
    }

    let alive = true;
    (async () => {
      setSyncStatus('syncing');
      const lastUser = await load<string | null>(KEYS.lastUser, null);
      const switched = lastUser != null && lastUser !== user.id;
      const base = await load<SyncBase | null>(KEYS.syncBase, null);
      if (!alive) return;
      // Çıkışta silinen depoda hesap işareti de yoktur; geride kalmış bir özete güvenilmez
      if (lastUser !== user.id) setBase(null);
      else baseRef.current = base;
      const res = await pullCloud(user.id);
      if (!alive) return;

      if (res.kind === 'error') {
        // Çevrimdışıyız. Başka bir hesaba geçildiyse önceki kullanıcının
        // verisini göstermemek için yereli temizliyoruz.
        if (switched) applySnapshot(emptySnapshot());
        else if (!baseRef.current && hasContent(snapshotRef.current)) {
          // Eski sürümden ilk açılış çevrimdışı: bundan sonraki düzenlemeler ayırt edilebilsin
          setBase({ stamp: '', hashes: snapshotHashes(snapshotRef.current), provisional: true });
        }
        setSyncError(res.message);
        setSyncStatus('offline');
        setCloudReady(!switched);
        return;
      }

      if (res.kind === 'found') {
        if (switched) {
          // Hesap değişti: önceki kişinin kaydı yeni hesaba karışmasın, yalnız bulut
          const cloud = { ...res.snapshot, settings: mergeSettings(res.snapshot.settings) };
          applySnapshot(cloud);
          setBase({ stamp: res.updatedAt, hashes: snapshotHashes(cloud) });
        } else {
          // Gönderim başarısızsa özet eski kalır, sonraki eşitlemede yeniden denenir
          await enqueue(() => syncOnce(user.id, res));
        }
      } else if (switched || !hasContent(snapshotRef.current)) {
        // Yeni hesap, taşınacak veri yok
        applySnapshot(emptySnapshot());
        await enqueue(() => pushAs(user.id, emptySnapshot()));
      } else {
        // Bulut boş ama cihazda kayıt var — kullanıcıya soralım
        const migrate = await new Promise<boolean>((resolve) => {
          Alert.alert(
            t('app.store.migrateTitle'),
            t('app.store.migrateBody'),
            [
              { text: t('app.store.startEmpty'), style: 'destructive', onPress: () => resolve(false) },
              { text: t('app.store.migrate'), onPress: () => resolve(true) },
            ],
            { cancelable: false }
          );
        });
        if (!alive) return;
        const toPush = migrate ? snapshotRef.current : emptySnapshot();
        if (!migrate) applySnapshot(toPush);
        await enqueue(() => pushAs(user.id, toPush));
      }

      await save(KEYS.lastUser, user.id);
      if (!alive) return;
      setSyncError(null);
      setSyncStatus('synced');
      setLastSyncedAt(new Date().toISOString());
      setCloudReady(true);
    })();

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, authReady, user?.id]);

  /** Veri değiştikçe buluta yaz — yazma trafiğini kısmak için gecikmeli. */
  useEffect(() => {
    if (!user || !cloudReady) return;
    const t = setTimeout(async () => {
      setSyncStatus('syncing');
      const err = await enqueue(() => syncOnce(user.id));
      if (err) {
        setSyncError(err);
        setSyncStatus('offline');
      } else {
        setSyncError(null);
        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
      }
    }, 2500);
    return () => clearTimeout(t);
    // user nesnesi jeton yenilenince değişir; yalnız id'ye bakılır
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot, user?.id, cloudReady, enqueue, syncOnce]);

  /** Efektlerin güncel updateSettings'e erişmesi için. */
  const updateSettingsRef = useRef(updateSettings);
  updateSettingsRef.current = updateSettings;

  const setPlan = useCallback((next: UserPlan | null) => {
    setPlanState(next);
    save(KEYS.plan, next);
  }, []);

  /** Hesaptaki ad boşsa kayıt sırasında girilen adı kullan. */
  useEffect(() => {
    if (!cloudReady || !user || settings.name) return;
    const metaName = (user.user_metadata as { name?: string } | undefined)?.name;
    if (metaName) updateSettingsRef.current({ name: metaName });
  }, [cloudReady, user, settings.name]);

  /** Bekleyen veriyi buluta gönderir. Başarılıysa true; çıkış gibi işlemler bunu bekleyebilir. */
  const syncNow = useCallback(async (): Promise<boolean> => {
    if (!user) return true;
    setSyncStatus('syncing');
    const err = await enqueue(() => syncOnce(user.id));
    if (err) {
      setSyncError(err);
      setSyncStatus('offline');
      return false;
    }
    setSyncError(null);
    setSyncStatus('synced');
    setLastSyncedAt(new Date().toISOString());
    return true;
  }, [user, enqueue, syncOnce]);

  /** Uygulamaya dönünce başka cihazda (web, ikinci telefon) yazılanlar alınır, bekleyenler gönderilir. */
  const syncNowRef = useRef(syncNow);
  useEffect(() => {
    syncNowRef.current = syncNow;
  }, [syncNow]);
  useEffect(() => {
    if (!user?.id || !cloudReady) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void syncNowRef.current();
    });
    return () => sub.remove();
  }, [user?.id, cloudReady]);

  const value = useMemo<Store>(
    () => ({
      ready,
      weights,
      diets,
      analyses,
      workouts,
      settings,
      measures,
      shoppingChecked,
      shoppingExtra,
      water,
      gymSessions,
      gymDraft,
      labNotes,
      labFiles,
      dietLogs,
      userFoods,
      recipes,
      addRecipe,
      updateRecipe,
      removeRecipe,
      addUserFood,
      removeUserFood,
      addLabNote,
      updateLabNote,
      removeLabNote,
      addLabFile,
      updateLabFile,
      removeLabFile,
      setMealState,
      setMealItems,
      addWater,
      applyWidgetActions,
      addWaterOn,
      removeWater,
      clearWaterDay,
      setGymDraft,
      finishGymSession,
      removeGymSession,
      upsertMeasure,
      removeMeasure,
      toggleShopping,
      plan,
      setPlan,
      addShoppingExtra,
      removeShoppingExtra,
      clearShopping,
      setWeight,
      removeWeight,
      importWeights,
      getSnapshot,
      upsertDiet,
      removeDiet,
      upsertAnalysis,
      removeAnalysis,
      upsertWorkouts,
      removeWorkout,
      toggleWorkoutDone,
      updateSettings,
      resetAll,
      syncStatus,
      syncError,
      lastSyncedAt,
      syncNow,
    }),
    [
      labNotes,
      labFiles,
      dietLogs,
      userFoods,
      recipes,
      addRecipe,
      updateRecipe,
      removeRecipe,
      addUserFood,
      removeUserFood,
      addLabNote,
      updateLabNote,
      removeLabNote,
      addLabFile,
      updateLabFile,
      removeLabFile,
      setMealState,
      setMealItems,
      measures,
      shoppingChecked,
      shoppingExtra,
      water,
      gymSessions,
      gymDraft,
      addWater,
      applyWidgetActions,
      addWaterOn,
      removeWater,
      clearWaterDay,
      setGymDraft,
      finishGymSession,
      removeGymSession,
      upsertMeasure,
      removeMeasure,
      toggleShopping,
      plan,
      setPlan,
      addShoppingExtra,
      removeShoppingExtra,
      clearShopping,
      ready,
      weights,
      diets,
      analyses,
      workouts,
      settings,
      setWeight,
      removeWeight,
      importWeights,
      getSnapshot,
      upsertDiet,
      removeDiet,
      upsertAnalysis,
      removeAnalysis,
      upsertWorkouts,
      removeWorkout,
      toggleWorkoutDone,
      updateSettings,
      resetAll,
      syncStatus,
      syncError,
      lastSyncedAt,
      syncNow,
    ]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore, StoreProvider içinde kullanılmalı');
  return v;
}

/** Günlük sabah tartısı. date = 'YYYY-MM-DD' (gün başına tek kayıt). */
export type WeightEntry = {
  date: string;
  kg: number;
  note?: string;
  /** Apple Sağlık / Health Connect'ten geldiyse; elle girilen kayıtta yok. */
  source?: 'health';
};

/** Bir öğünün alternatif menülerinden biri. */
export type MealOption = {
  label?: string;
  items: string[];
};

export type Meal = {
  id: string;
  name: string;
  time?: string;
  options: MealOption[];
};

/** Haftalık diyet programı. startDate = programın başladığı gün. */
export type DietProgram = {
  id: string;
  title: string;
  startDate: string;
  meals: Meal[];
  createdAt: string;
};

export type Segment = {
  fatPct?: number;
  fat?: number;
  muscle?: number;
};

export type Segments = {
  rightLeg: Segment;
  leftLeg: Segment;
  rightArm: Segment;
  leftArm: Segment;
  trunk: Segment;
};

/** TANITA Perfecto segmental vücut analizi ölçümü. */
export type BodyAnalysis = {
  id: string;
  date: string; // 'YYYY-MM-DD'
  time?: string; // 'HH:mm'

  weight?: number;
  height?: number;
  bmi?: number;
  idealWeight?: number;

  fatFreeMass?: number;
  fatFreePct?: number;
  muscle?: number;
  musclePct?: number;
  fat?: number;
  fatPct?: number;
  water?: number;
  waterPct?: number;
  protein?: number;
  proteinPct?: number;
  mineral?: number;
  mineralPct?: number;

  icw?: number;
  ecw?: number;

  metabolicAge?: number;
  bmr?: number;
  bodyDensity?: number;
  obesityDegree?: number;
  visceralFat?: number;

  softLeanMass?: number;
  skeletalMuscle?: number;
  organMuscle?: number;

  fitScore?: number;
  hr?: number;
  bmrPerWeight?: number;
  waist?: number;
  waistHip?: number;
  waistHeight?: number;

  segments?: Segments;
  note?: string;
};

/** Bir güne planlanan antrenman. Aynı güne birden fazla eklenebilir. */
export type Workout = {
  id: string;
  date: string; // 'YYYY-MM-DD'
  type: string; // WORKOUT_TYPES içindeki anahtar
  /** Hangi program günü planlandı — kişinin kendi gün adı ("Tüm Vücut A"). */
  programDay?: string;
  time?: string; // '18:30'
  duration?: number; // dakika
  /** Mesafeli türlerde (yürüyüş, koşu, bisiklet, yüzme) km. */
  distanceKm?: number;
  /** Tür seçimi: tenis (match/practice), pilates (mat/reformer). */
  variant?: string;
  note?: string;
  done: boolean;
};

/** Mezura ölçümü: bölge anahtarı (plan.ts MEASURE_SITES) → cm/kg/%. */
export type MeasureEntry = {
  date: string;
  values: Record<string, number>;
};

/** Tek bir su girişi. */
export type WaterEntry = {
  id: string;
  date: string; // 'YYYY-MM-DD'
  ml: number;
  at: string; // 'HH:mm'
};

/** Salon modunda girilen tek bir set. */
export type SetEntry = {
  id: string;
  exercise: string;
  reps?: number;
  weight?: number;
  /** Zorlanma 1-10 */
  rpe?: number;
  /**
   * Kardiyo satırları set/tekrar yerine süreyle ölçülür; bu iki alan yalnızca
   * kardiyo hareketlerinde dolar, ağırlık satırlarında boş kalır.
   */
  minutes?: number;
  kcal?: number;
  /** Hızlı modda: sayı girilmeden "yaptım" olarak işaretlendi. */
  done?: boolean;
};

/** Salonda geçirilen bir antrenman seansı. */
export type GymSession = {
  id: string;
  date: string; // 'YYYY-MM-DD'
  type: string; // 'push' | 'pull' | 'leg' | 'pushpull' | 'other'
  /** Hangi program günü çalışılıyor — kişinin kendi program günü adı. */
  programDay?: string;
  /**
   * 'detail' kilo/tekrar/zorluk girilir, 'quick' yalnızca "yaptım" işaretlenir.
   * Eski seanslarda yok — okunurken 'detail' varsayılır.
   */
  mode?: 'detail' | 'quick';
  startedAt: string; // 'HH:mm'
  endedAt?: string; // 'HH:mm'
  sets: SetEntry[];
  /** Yalnızca bu seansta değiştirilen hareketler: `gün|programdaki ad` → yapılan hareketin adı. */
  swaps?: Record<string, string>;
  note?: string;
  /** Seans sonunda "ağrı oldu mu" sorusunun cevabı. Eşik ya da puan yok; yalnızca evet/hayır. */
  pain?: boolean;
};

// ---- Kişiye özel program ----------------------------------------------------

/**
 * Programdaki tek bir hareket satırı.
 *
 * `start` ve `note` artık program düzenleyicide gösterilmiyor, ama tipten
 * **silinmedi**: hem eski kayıtlar bu alanlarla kaydedildi hem de
 * `programGen.ts` üretirken hâlâ ikisini de yazıyor. Silinirse derleme kırılır
 * ve buluttaki eski programlar okunamaz hâle gelir. Ekranda yer vermemek yeterli.
 *
 * `kcal` ve `minutes` metin olarak tutuluyor — `sets`/`rpe` gibi doğrudan
 * form alanından geliyorlar, boş dize "girilmemiş" demek. `kcal` boşken
 * tahmini kalori `src/calories.ts` ile hesaplanır.
 */
export type Exercise = {
  name: string;
  sets: string;
  rpe: string;
  start: string;
  note: string;
  /** Tahmini kalori (kcal). Boşsa otomatik hesaplanır, doluysa kullanıcının değeri. */
  kcal?: string;
  /** Kardiyo hareketlerinde süre (dakika). Ağırlık hareketlerinde boş. */
  minutes?: string;
};
export type TrainingDay = { day: string; exercises: Exercise[]; cardio: string | null };
export type CardioType = {
  type: string;
  steps: { part: string; time: string; setting: string; note: string }[];
};

export type Food = {
  name: string;
  kcal: number;
  p: number;
  c: number;
  f: number;
  /** İsteğe bağlı ek değerler (g). Eski kayıtlarda yok. */
  fiber?: number;
  sugar?: number;
  /** Sodyum (mg). */
  sodium?: number;
};

export type Targets = {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: string;
  satFat?: string;
  salt?: string;
  water?: string;
};


/**
 * Kullanıcının kendi programı. Buluttaki kişisel verinin parçası —
 * herkes kendi diyetini, antrenmanını ve hedeflerini görür.
 */
export type UserPlan = {
  targets: Targets;
  program: TrainingDay[];
  cardio: CardioType[];
  cardioNotes: string[];
  /** Kişinin hedefine göre yazılmış antrenman notları. */
  notes: string[];
  createdAt: string;
};

/** Alışveriş listesine elle eklenen malzeme. */
export type ShoppingExtra = {
  id: string;
  name: string;
  amount?: string;
};

/**
 * Kullanıcının kendi eklediği besin. Hazır havuzda olmayan yemekler
 * buraya yazılır ve diyet düzenleyicide havuzdakilerle birlikte listelenir.
 */
export type UserFood = {
  id: string;
  name: string;
  unit: 'g' | 'ml' | 'adet';
  /** Değerlerin karşılık geldiği miktar (örn. 100 g). */
  per: number;
  kcal: number;
  p: number;
  c: number;
  f: number;
  /** İsteğe bağlı ek değerler, `per` miktarı için (lif ve şeker g, sodyum mg). */
  fiber?: number;
  sugar?: number;
  sodium?: number;
  /** Paketli üründen eklendiyse barkod ve kaynak. */
  barcode?: string;
  source?: 'off';
  createdAt: string;
};

export type MealLogState = 'pending' | 'eaten' | 'skipped';

/**
 * Bir öğünün o güne ait kaydı. `items` yalnızca o gün için programdan
 * sapıldıysa doldurulur; haftalık program hiçbir zaman değişmez.
 */
export type MealLog = {
  /** Menüdeki öğün adı: "Kahvaltı", "Öğle"… */
  meal: string;
  state: MealLogState;
  items?: Food[];
  /** İşaretlendiği saat 'HH:mm'. */
  at?: string;
  note?: string;
};

/** Bir günün diyet kaydı. */
export type DietDay = {
  date: string; // 'YYYY-MM-DD'
  meals: MealLog[];
};

/** Tahlil notu — doktor/diyetisyen yorumu ya da kendi çıkardığın madde. */
export type LabNote = {
  id: string;
  title: string;
  text: string;
};

/**
 * Eklenen tahlil dosyası. Dosyanın kendisi telefonda saklanır
 * (buluta yalnızca kaydın bilgileri gider), bu yüzden `uri` cihaza özeldir.
 */
export type LabFile = {
  id: string;
  /** Kullanıcının verdiği ad: "Ekim 2026 kan tahlili". */
  name: string;
  /** Tahlil tarihi 'YYYY-MM-DD'. */
  date: string;
  /** Dosyanın uygulama klasöründeki adı. */
  file: string;
  /** Orijinal dosya adı — paylaşırken kullanılır. */
  original?: string;
  size?: number;
  note?: string;
  addedAt: string;
  /** Mini'nin bu tahlil için yazdığı yorum ve önerileri. Eski kayıtlarda yok. */
  review?: LabReview;
};

/** Mini'nin tahlilden çıkardığı tek bulgu — rapordaki değer olduğu gibi. */
export type LabFinding = { name: string; value: string; status: 'low' | 'normal' | 'high' | 'unknown' };

/**
 * Mini'nin önerdiği değişiklik. Kullanıcı onaylamadan uygulanmaz; `state`
 * kararı saklar ki aynı öneri her açılışta yeniden sorulmasın.
 */
export type LabChange =
  | { kind: 'water_goal'; reason: string; ml: number; state: LabChangeState }
  | {
      kind: 'targets';
      reason: string;
      kcal: number;
      protein: number;
      carbs: number;
      fat: number;
      state: LabChangeState;
    }
  | { kind: 'note'; reason: string; title: string; text: string; state: LabChangeState };

export type LabChangeState = 'pending' | 'applied' | 'declined' | 'blocked';

export type LabReview = {
  at: string;
  comment: string;
  findings: LabFinding[];
  changes: LabChange[];
  seeDoctor: boolean;
  unreadable: boolean;
  /** Yorumun yazıldığı dil — dil değişince yeniden sormak için. */
  lang?: string;
};

export type TimeOfDay = { hour: number; minute: number };

export type MealReminder = {
  key: string;
  label: string;
  enabled: boolean;
} & TimeOfDay;

export type Reminders = {
  weight: { enabled: boolean } & TimeOfDay;
  water: {
    enabled: boolean;
    start: TimeOfDay;
    end: TimeOfDay;
    /** Kaç saatte bir hatırlatılsın (son su girişinden itibaren). */
    intervalHours: number;
  };
  measure: {
    enabled: boolean;
    /** 0 = Pazartesi … 6 = Pazar */
    days: number[];
  } & TimeOfDay;
  meals: {
    enabled: boolean;
    /** Öğünden kaç dakika önce haber verilsin. */
    leadMinutes: number;
    /** Öğün saatinden sonra "yedin mi?" diye sorulsun mu. */
    followUp?: boolean;
    /** Öğünden kaç dakika sonra sorulsun. */
    followUpMinutes?: number;
    items: MealReminder[];
  };
};

/** Haftalık beslenme programı: gün ("0" pazartesi … "6" pazar) → öğün adı → besinler. */
export type WeekMenu = Record<string, Record<string, Food[]>>;

/** "Bana program öner" yanıtları; hareket değiştirirken yer ve seviye buradan okunur. */
export type SportSetup = {
  place: 'gym' | 'home' | 'bodyweight';
  days: 2 | 3 | 4 | 5 | 6;
  minutes: 30 | 45 | 60 | 75 | 90;
  level: 'beginner' | 'intermediate' | 'advanced';
};

export type Settings = {
  heightCm: number;
  targetWeight: number;
  /** Kurulum sırasında alınan profil bilgileri. */
  age?: number;
  sex?: 'male' | 'female';
  activity?: 'sedentary' | 'light' | 'moderate' | 'active' | 'veryActive';
  goal?: 'lose' | 'maintain' | 'muscle' | 'gain';
  /** Hedefe ilerleme hızı — haftalık kilo değişimini belirler. */
  pace?: 'slow' | 'steady' | 'fast';
  /** Kurulumda girilen güncel vücut yağ oranı (%). */
  currentBodyFat?: number;
  /** Ulaşmak istenen vücut yağ oranı (%). */
  targetBodyFat?: number;
  /** Karşılama akışı tamamlandıysa tarihi; boşsa kurulum gösterilir. */
  onboardedAt?: string;
  /** Haftada kaç antrenman hedefleniyor. */
  weeklySportGoal: number;
  /** Günlük su hedefi (ml). */
  waterGoalMl: number;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  reminders: Reminders;
  name: string;
  /**
   * Kullanıcının seçtiği 1–3 tema rengi. İlk renk ana vurgu,
   * fazlası gradyanda kullanılır. Boşsa uygulamanın varsayılan maviye döner.
   */
  theme?: string[];
  /** Görünüm: theme.ts içindeki `Scheme` — 'dark' ya da 'light'. */
  themeBg?: string;
  /** Kişinin kurduğu haftalık beslenme programı; her hafta yinelenir. */
  weekMenu?: WeekMenu;
  sportSetup?: SportSetup;
  /** Uygulama içi tanıtım turu tamamlandıysa tarihi. */
  tourDoneAt?: string;
  /**
   * Kullanıcının kendi cümleleriyle yazdığı sakatlık / ağrı bilgisi. Mini bunu
   * okuyup `cautions` bölgelerine eşler; kullanıcı onaylayınca kaydedilir.
   */
  injuryText?: string;
  /** Antrenman programında korunacak bölgeler (exercises.ts → Caution). */
  cautions?: ('knee' | 'lowBack' | 'shoulder' | 'elbow' | 'wrist')[];
  /** Mini'nin sakatlık metni için yazdığı kısa özet. */
  injurySummary?: string;
  /** Uygulama dili: 'tr' | 'en' | 'de' | 'es' | 'ar' | 'zh' | 'ja'. Eski kayıtlarda yok → 'tr'. */
  lang?: string;
  /** Kilo hatırlatma sıklığı (ana ekrandaki kilo daveti). Varsayılan 'weekly'. */
  weightReminder?: 'off' | 'weekly' | 'daily';
  /**
   * Favori besinler: miktarsız havuz ya da kullanıcı besini adları
   * ("Tavuk göğsü (ızgara)"). Besin seçicinin en üstünde gösterilir.
   */
  favoriteFoods?: string[];
  /** Hedefe kalan kilo gösterilsin mi. Varsayılan gizli (false). */
  showGoalRemaining?: boolean;
  /** Dinlenme sayacı varsayılan süresi (saniye, 30–300). Varsayılan 60. */
  restSeconds?: number;
  /** Kilo daveti en son hangi dönemde reddedildi (ör. '2026-W45'); aynı dönemde tekrar gösterilmez. */
  weightPromptDeclinedPeriod?: string;
  /** Kullanıcının seçtiği ülke (ISO 3166-1 alpha-2). */
  country?: string;
  /** Apple Sağlık / Health Connect'ten adım okuma izni verildi mi. */
  stepsConnected?: boolean;
  /** Koç paylaşımı: açıkken yönetici hedef, kilo, öğün ve antrenmanı görür, program gönderebilir. Sunucu bu alana bakar. */
  coachShare?: boolean;
  /** Kilo kayıtları Apple Sağlık / Health Connect'ten alınsın mı. */
  healthWeight?: boolean;
  /** Sağlık'tan alınıp kullanıcının sildiği günler; yeniden eklenmez. */
  healthWeightSkip?: string[];
  /** Tahlil dosyalarını Mini'ye yorumlatmak için verilen açık izin. */
  labAiConsent?: boolean;
  /** Mini, yemek fotoğrafı ve tahlil için yapay zekâ sağlayıcısına gönderim izni. */
  aiConsent?: boolean;
  /** Kişisel veri, sağlık bilgisi uyarısı ve kullanım onayının verildiği an (ISO). */
  consentAt?: string;
};

/**
 * Kendi tarifin: besinler gramajlarıyla birlikte, toplamı porsiyon sayısına
 * bölünerek bir porsiyon hesaplanır. Öğüne tek kalem olarak eklenir.
 */
export type Recipe = {
  id: string;
  name: string;
  /** Her satır bir besin ve kendi miktarı (ad içinde gramajıyla). */
  items: Food[];
  portions: number;
  createdAt: string;
};

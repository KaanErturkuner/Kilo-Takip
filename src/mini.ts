/**
 * Mini — kullanıcının yardımcısı.
 *
 * Bu dosya **taşıyıcı**dır: Mini'nin hangi modelle konuştuğunu bilmez, yalnızca
 * "soru gir, cevap ve eylem çık" sözleşmesini tanımlar. Model bağlanınca
 * `MiniProvider`'ı uygulayan yeni bir sağlayıcı yazılır ve `Mini.tsx` içindeki
 * tek satır değişir; arayüzün geri kalanı aynı kalır.
 *
 * ---
 * GÜVENLİK — API ANAHTARI BU DOSYAYA (ya da herhangi bir istemci dosyasına)
 * YAZILMAZ.
 *
 * Uygulama paketi kullanıcının cihazında durur; içine gömülen anahtar herkese
 * açıktır, APK'yı açan kişi anahtarı okur ve fatura bizim hesabımıza yazılır.
 * `app.json`/`EXPO_PUBLIC_*` değişkenleri de pakete gömülür — onlar da gizli
 * değildir.
 *
 * Doğru yol sunucu tarafı: projede hâlihazırda Supabase var, dolayısıyla bir
 * **Supabase Edge Function** (`functions/mini-ask`) yazılır. Anahtar oranın
 * ortam değişkeninde (`supabase secrets set`) durur, istemci yalnızca kendi
 * oturum jetonuyla o işleve istek atar. Böylece anahtar hiç cihaza inmez,
 * kullanım kullanıcı başına sınırlanabilir ve model istenince değiştirilebilir.
 * Bu iş yapılana kadar `OfflineProvider` devrede.
 */

import { getLang, getLocale, Lang, t } from './i18n';
import { functionErrorText, supabase } from './supabase';

/**
 * Sohbetteki tek mesaj. `at` (ms) geçmişin 20 dakikalık penceresi için;
 * `choices` Mini'nin sorduğu seçenekler — kullanıcı birine dokunursa o metin
 * yeni mesaj olarak gider. Modele yalnızca `role` ve `text` gönderilir.
 */
export type MiniMessage = {
  role: 'user' | 'assistant';
  text: string;
  at?: number;
  choices?: string[];
  /** Yalnızca arayüzde görünür (ör. gün raporu); modele gönderilmez. */
  local?: boolean;
};

/**
 * Mini'nin kullanıcı adına yapabileceği iş. `kind` aşağıdaki kataloğun
 * anahtarlarından biri olur; `args` o işin beklediği alanları taşır.
 *
 * Tür bilerek gevşek (`Record<string, unknown>`): eylemler modelden, yani
 * uygulamanın dışından geliyor. Gelen veriye güvenilmez — eylemi uygulayacak
 * taraf her alanı kendisi doğrulamak zorundadır.
 */
export type MiniAction = { kind: string; args: Record<string, unknown> };

/** Katalogdaki eylem adları — derleme sırasında yazım hatasını yakalamak için. */
export type MiniActionKind =
  | 'water.add'
  | 'meal.state'
  | 'weight.set'
  | 'workout.add'
  | 'workout.done'
  | 'water.goal'
  | 'food.add'
  | 'food.remove'
  | 'meal.set'
  | 'workout.remove'
  | 'ask.choice'
  | 'app.open';

/**
 * Mini'nin yapabileceği işlerin tamamı. Liste `useStore()`'daki gerçek
 * fonksiyonlardan türetildi; karşılığı olmayan bir eylem buraya yazılmadı.
 *
 * `store` alanı hangi depo fonksiyonunun çağrılacağını söylüyor — eylemi
 * uygulayan katman yazılırken tek tek eşleme buradan okunur.
 */
export const MINI_ACTIONS: Record<
  MiniActionKind,
  { store: string; what: string; args: string }
> = {
  'water.add': {
    store: 'addWater(ml) · addWaterOn(date, ml)',
    what: 'Bugüne (ya da verilen güne) su ekler.',
    args: 'ml: number (1–3000), date?: "YYYY-MM-DD"',
  },
  'meal.state': {
    store: 'setMealState(date, meal, state)',
    what: 'Bir öğünü yendi ya da atlandı olarak işaretler.',
    args: 'meal: string (öğün adı), state: "eaten" | "skipped", date?: "YYYY-MM-DD"',
  },
  'weight.set': {
    store: 'setWeight({ date, kg })',
    what: 'Günün kilosunu kaydeder; aynı güne ikinci kez yazılırsa günceller.',
    args: 'kg: number (20–400), date?: "YYYY-MM-DD"',
  },
  'workout.add': {
    store: 'upsertWorkouts([workout])',
    what: 'Bir güne antrenman planı ekler.',
    args: 'type: string (workouts.ts tür anahtarı), date?: "YYYY-MM-DD", duration?: number, note?: string',
  },
  'workout.done': {
    store: 'toggleWorkoutDone(id)',
    what: 'Bir antrenmanı yapıldı olarak işaretler. Kimlik kullanıcıya görünmediği için "o günün sıradaki yapılmamış antrenmanı" diye de hedeflenebilir.',
    args: 'date?: "YYYY-MM-DD", which?: "next" | string (antrenman kimliği)',
  },
  'water.goal': {
    store: 'updateSettings({ waterGoalMl })',
    what: 'Günlük su hedefini değiştirir.',
    args: 'ml: number (500–6000)',
  },
  'food.add': {
    store: 'setMealItems(date, meal, items)',
    what: 'Bir öğüne besin ekler. Besin değerlerini gramajına göre tahmin edip ver.',
    args: 'meal: string (öğün adı), name: string (gramajıyla, ör. "Tavuk göğsü 200 g"), kcal, p, c, f: number, date?: "YYYY-MM-DD"',
  },
  'food.remove': {
    store: 'setMealItems(date, meal, items)',
    what: 'Bir öğünden adıyla besin çıkarır.',
    args: 'meal: string (öğün adı), name: string (öğündeki besin adının bir parçası), date?: "YYYY-MM-DD"',
  },
  'meal.set': {
    store: 'setMealItems(date, meal, items)',
    what: 'Bir öğünün o günkü besinlerini tümüyle değiştirir; boş liste öğünü boşaltır.',
    args: 'meal: string, items: { name, kcal, p, c, f }[] (en fazla 12), date?: "YYYY-MM-DD"',
  },
  'workout.remove': {
    store: 'removeWorkout(id)',
    what: 'Bir antrenman planını kaldırır. Kimlik bağlamdaki listeden alınır.',
    args: 'id: string',
  },
  'ask.choice': {
    store: '— (yalnızca sorar; depoya dokunmaz)',
    what: 'Kullanıcıya dokunarak seçeceği seçenekler sunar. Belirsiz bir işte (hangi öğün, hangi antrenman) tahmin etmek yerine bunu kullan.',
    args: 'question: string, options: string[] (en fazla 4, her biri kısa)',
  },
  'app.open': {
    store: '— (gezinme; depoya dokunmaz)',
    what: 'İlgili bölümü açar.',
    args: 'tab: "home" | "chart" | "water" | "sport" | "diet" | "menu" | "settings"',
  },
};

/**
 * Mini'nin konuştuğu model: Claude Haiku 5.5.
 *
 * Seçim gerekçesi — araç çağırmada Sonnet ile aynı güvenilirlikte, belirgin
 * daha hızlı ve yaklaşık yirmide bir maliyetli. Yüzen bir yardımcıda hız
 * derinlikten önce geliyor.
 *
 * Burada **yalnızca kimlik** var ve asıl kaynak sunucu tarafındaki
 * `MINI_MODEL` ortam değişkeni; model değişince yeniden dağıtım bile
 * gerekmiyor. Bu sabit yalnızca arayüzde göstermek ve belgelemek için.
 */
export const MINI_MODEL = 'claude-haiku-5-5';

/** Talimatta geçen dil adı — talimat Türkçe olduğu için adlar da Türkçe. */
const PROMPT_LANG: Record<Lang, string> = {
  tr: 'Türkçe',
  en: 'İngilizce',
  de: 'Almanca',
  es: 'İspanyolca',
  ar: 'Arapça (fusha)',
  zh: 'basitleştirilmiş Çince',
  ja: 'Japonca',
};

/**
 * Modele verilecek görev tanımı. İstemcide tutuluyor ki ürün dili burada,
 * tek yerde görünsün; isteği atan Edge Function bunu olduğu gibi kullanır.
 *
 * Sabit değil fonksiyon: cevap dili kullanıcının o anki arayüz diline göre
 * değişir. Bağlamdaki veri anahtarları (öğün adları) Türkçe kalır; model
 * eylem argümanlarında onları birebir geri göndermeli, yoksa eşleşme bozulur.
 */
export function miniSystemPrompt(lang: Lang = getLang()): string {
  const dil = PROMPT_LANG[lang] ?? PROMPT_LANG.tr;
  return [
    'Sen Mini, bir kilo ve diyet takip uygulamasının içindeki yardımcısın.',
    `Kullanıcıyla ${dil} konuş; kısa ve somut ol. Uydurma sayı verme.`,
    `Bağlam ve araç açıklamaları Türkçe olsa da cevaplarını ve ask.choice seçeneklerini ${dil} yaz.`,
    'Kullanıcı bir iş yapılmasını istiyorsa cevabında o işi eylem olarak bildir;',
    'tıbbi teşhis koyma, ilaç ya da takviye dozu önermezsin.',
    'Belirsiz bir istekte (hangi öğün, hangi antrenman, hangi gün) tahmin yürütme;',
    'ask.choice ile kullanıcıya seçenek sun. Antrenman isteğinde tüm programı',
    'ekleme, yalnızca kullanıcının seçtiği tek antrenmanı ekle.',
    'Besin eklerken öğün adı belli değilse önce öğünü sor; besin değerini gramaja göre tahmin et.',
    'Araç argümanlarında öğün adını (meal) bağlamdaki adla birebir aynı yaz, çevirme',
    '(ör. "Kahvaltı", "Öğle", "Akşam"); kullanıcıya yazdığın metinde öğünü onun dilinde anabilirsin.',
    'Silme işlerinde bağlamdaki kimliği ya da adı kullan; emin değilsen önce sor.',
    'Kullanıcıya bir soru sorduğunda HER ZAMAN 2–4 kısa seçenek sun: ask.choice aracını kullan;',
    'araç yoksa cevabının en sonuna seçenekleri {{Seçenek 1|Seçenek 2|Seçenek 3}} biçiminde yaz.',
    'Kullanıcı bir seçeneğe dokunduğunda o metin sana cevap olarak gelir; işi o seçimle yap.',
    'Bir öğünün içeriğini tümüyle değiştirmek ya da silmek için meal.set kullan (eski besinler kalkar).',
    'İstenen işe uyan bir araç yoksa BAŞKA BİR ARACI KULLANMA; yapamadığını açıkça söyle.',
    'Kullanıcının istemediği hiçbir işi (antrenman ekleme, ekran açma gibi) kendiliğinden yapma.',
  ].join(' ');
}

/**
 * Sağlayıcı sözleşmesi. Sohbetin tamamını alır (geçmiş bağlam modelde değil
 * burada tutuluyor), bir cevap metni ve istenirse yapılacak işleri döner.
 *
 * `context` kullanıcının bugünkü durumunun kısa bir özeti (kaç ml su içti,
 * hangi öğün işaretlenmedi gibi). Modele bağlam olarak verilir ki "bir
 * bardak daha" ya da "öğlen yedim" gibi eksiltili cümleleri çözebilsin.
 */
export interface MiniProvider {
  ask(
    messages: MiniMessage[],
    context?: string
  ): Promise<{ text: string; actions?: MiniAction[] }>;
}

/** Mini bağlı değilken arayüzün gösterdiği durum. */
export type MiniStatus = 'ok' | 'not_configured' | 'offline' | 'rate_limited' | 'daily_limit' | 'error';

/** Sağlayıcı hatası — arayüz buna göre farklı metin gösterir. */
export class MiniError extends Error {
  constructor(readonly status: MiniStatus, message: string) {
    super(message);
    this.name = 'MiniError';
  }
}

/**
 * Kullanıcının isteğinde hangi eylemin geçtiğini tahmin eden küçük bir
 * anahtar sözcük eşlemesi. **Bu bir model değil**, yalnızca yer tutucunun
 * "ne istediğini anladım" diyebilmesi için var; cevap üretmez.
 */
const HINTS: { kind: MiniActionKind; words: string[]; saidKey: string }[] = [
  {
    kind: 'water.add',
    words: ['su', 'bardak', 'litre', 'water', 'glass', 'wasser', 'agua', 'vaso', 'ماء', '水'],
    saidKey: 'mini.hint.water',
  },
  {
    kind: 'meal.state',
    words: ['yedim', 'öğün', 'atladım', 'kahvaltı', 'akşam', 'meal', 'breakfast', 'mahlzeit', 'comida', 'وجبة', '餐', '食事'],
    saidKey: 'mini.hint.meal',
  },
  {
    kind: 'weight.set',
    words: ['kilo', 'tartı', 'kg', 'weight', 'gewicht', 'peso', 'وزن', '体重'],
    saidKey: 'mini.hint.weight',
  },
  {
    kind: 'workout.add',
    words: ['antrenman', 'spor', 'plan', 'program', 'workout', 'training', 'entrenamiento', 'تمرين', '训练', 'トレーニング'],
    saidKey: 'mini.hint.workoutAdd',
  },
  { kind: 'workout.done', words: ['yaptım', 'tamamladım'], saidKey: 'mini.hint.workoutDone' },
];

/**
 * Model bağlanana kadarki yer tutucu. Hiçbir ağ isteği atmaz ve **cevap
 * uydurmaz**: ne istendiğini geri söyler, bağlı olmadığını açıkça belirtir.
 * Model varmış gibi davranmak kullanıcıyı yanlış yönlendirirdi.
 */
export class OfflineProvider implements MiniProvider {
  async ask(messages: MiniMessage[]): Promise<{ text: string; actions?: MiniAction[] }> {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    // Türkçede getLocale() 'tr-TR' döner: Türkçe davranış aynı kalır.
    const text = (lastUser?.text ?? '').toLocaleLowerCase(getLocale());
    const hit = HINTS.find((h) => h.words.some((w) => text.includes(w)));

    if (!text.trim()) {
      return { text: t('mini.offline.empty') };
    }

    return {
      text: hit ? t('mini.offline.understood', { what: t(hit.saidKey) }) : t('mini.offline.noted'),
      // Eylem DÖNMÜYOR: isteği anlamak, onu yapma yetkisi anlamına gelmez.
    };
  }
}

/**
 * Gerçek sağlayıcı: isteği Supabase Edge Function'a atar.
 *
 * İstemci anahtarı GÖRMEZ. Supabase istemcisi isteğe kullanıcının kendi
 * oturum jetonunu ekliyor; işlev `verify_jwt` ile korunduğu için oturumsuz
 * çağrı 401 alıyor. Anahtar yalnızca sunucudaki ortam değişkeninde.
 *
 * Hata durumları uydurma cevapla örtülmez: ne olduğu `MiniError` ile
 * yukarı taşınır, arayüz dürüst bir metin gösterir.
 */
export class EdgeProvider implements MiniProvider {
  async ask(
    messages: MiniMessage[],
    context?: string
  ): Promise<{ text: string; actions?: MiniAction[] }> {
    const { data, error } = await supabase.functions.invoke<{
      text?: string;
      actions?: MiniAction[];
      error?: string;
    }>(MINI_FUNCTION, {
      body: {
        messages,
        context,
        system: miniSystemPrompt(),
      },
    });

    if (error) {
      // Supabase hatayı HTTP durumuyla birlikte sarmalıyor; gövdeyi
      // okuyamadığımız durumlar için metne de bakıyoruz.
      const raw = functionErrorText(error);
      if (raw.includes('503')) throw new MiniError('not_configured', raw);
      if (raw.includes('403')) throw new MiniError('daily_limit', raw);
      if (raw.includes('429')) throw new MiniError('rate_limited', raw);
      throw new MiniError('offline', raw);
    }

    if (data?.error === 'not_configured') {
      throw new MiniError('not_configured', 'Sunucuda anahtar kurulu değil');
    }

    const text = typeof data?.text === 'string' ? data.text.trim() : '';
    const actions = Array.isArray(data?.actions) ? data.actions : undefined;

    if (!text && !actions?.length) {
      throw new MiniError('error', 'Boş cevap');
    }
    return { text, actions };
  }
}

/** Edge Function'ın adı — `supabase functions deploy mini` ile eşleşir. */
const MINI_FUNCTION = 'mini';

/**
 * Kullanılan sağlayıcı. Yer tutucu `OfflineProvider` dosyada duruyor:
 * işlev henüz dağıtılmadıysa arayüz ona düşüp dürüst bir metin gösterebilir.
 */
export const miniProvider: MiniProvider = new EdgeProvider();
export const miniFallback: MiniProvider = new OfflineProvider();

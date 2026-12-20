import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  GestureResponderEvent,
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { useKeyboardPad } from '../keyboard';
import { dayMeals, dayMealsWithSlots, dayTotalsOf, mealKeyOf } from '../dietLog';
import { localFoodLog } from '../foodText';
import { Food } from '../types';
import { ensureAiConsent } from '../aiConsent';
import { formatNumber, getLang, getLocale, t } from '../i18n';
import { MiniAction, MiniError, MiniMessage, miniFallback, miniProvider } from '../mini';
import { useStore } from '../store';
import { todayKey, fmt, uid } from '../utils';
import { totalFor } from '../water';
import { KEYS, load, save } from '../storage';
import { useTour } from '../tour';
import { radius } from '../theme';
import { themedStyles, usePalette } from '../themeContext';
import KeyboardScroll, { ScrollLike } from './KeyboardScroll';
import { Button, DismissBackdrop, Field, Row } from './ui';
import { WORKOUT_TYPES } from '../workouts';

/** Topun çapı. Dokunma hedefi olarak 44'ün üstünde kalmalı. */
const BALL = 56;
/** Topun ekran kenarına ve güvenli alana bırakacağı pay. */
const EDGE = 12;
/**
 * Alt sekme çubuğunun güvenli alan DIŞINDAKİ yüksekliği. App.tsx'teki
 * ölçülerden geliyor: paddingTop 9 + simge 22 + aralık 3 + etiket ~12.
 * Top bu bandın üstünde kalsın ki sekmelerin önünü kapatmasın.
 */
const TAB_BAR = 46;

/**
 * Konum anahtarı. `storage.ts`'teki `KEYS` listesine yeni anahtar eklemek
 * başka bir ajanın dosyasına yazmak olurdu; bu yüzden anahtar burada, aynı
 * `kilotakip:` önekiyle tanımlı. İki sonucu var ve ikisi de kabul edilebilir:
 * anahtar `wipe()`'ın temizlediği listede olmadığı için hesap değişiminde
 * silinmez (topun yeri kişisel bir arayüz tercihi, kullanıcı verisi değil) ve
 * buluta da gitmez — her cihazda ayrı durur, ki doğrusu da bu.
 */
const POS_KEY = 'kilotakip:mini-pos';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Sürükleme mi dokunma mı: bu eşiklerin altında kalan hareket dokunuş sayılır. */
const TAP_SLOP = 8;
const TAP_MS = 350;


type Side = 'left' | 'right';

/**
 * Mini — ekranın kenarında duran yüzen yardımcı.
 *
 * Sürüklenir, bırakıldığı yerden en yakın kenara (sol/sağ) yapışır ve yeri
 * hatırlanır. Kısa dokunuş sohbet sayfasını açar; sürükleme açmaz.
 *
 * **Model bağlı değil.** Sohbet `src/mini.ts`'teki sağlayıcı sözleşmesi
 * üzerinden çalışıyor ve şimdilik yer tutucu `OfflineProvider` devrede: cevap
 * uydurmaz, bağlı olmadığını söyler. Model bağlanınca bu dosya değişmez,
 * yalnızca `mini.ts`'teki sağlayıcı değişir.
 *
 * Yeni paket kullanılmadı: sürükleme `Animated` + görünümün kendi responder
 * olaylarıyla yapıldı. `gesture-handler`/`reanimated` eklemek yeni bir native
 * yapı gerektirirdi (CLAUDE.md'deki OTA kısıtı), `PanResponder.create` ise
 * render sırasında kurulduğu için yeni hooks kurallarına takılıyordu.
 */
/**
 * Sohbetin açılış mesajı. Arayüze ait — modele GÖNDERİLMEZ, çünkü ilk
 * mesajın kullanıcıdan olması gerekiyor. Gönderimde metne göre eleniyor.
 * Fonksiyon: dil değişince yeni dilde gelsin (modül düzeyinde `t()` yok).
 */
const greeting = () => t('mini.greeting');

/** Kullanıcı metnini dilin kurallarıyla küçültür; Türkçede 'tr-TR' (eskisiyle aynı). */
const lower = (s: string) => s.toLocaleLowerCase(getLocale());

/** Arapça, Çince, Japonca: sözcük sınırı aranmaz, alt dize yeter. */
const NO_SPACE_SCRIPT = /[؀-ۿ぀-ヿ㐀-鿿]/;

/**
 * Sohbet geçmişi yalnızca son 20 dakikayı tutar. Cihazda, buluta gitmeden
 * saklanır: sohbet kişisel bir yardımcı penceresi, kalıcı bir kayıt değil.
 */
const CHAT_WINDOW_MS = 20 * 60 * 1000;

/** Kayıtlı mesajlardan pencere içinde kalanları alır. */
const recent = (list: MiniMessage[]): MiniMessage[] =>
  list.filter((m) => m.at != null && Date.now() - m.at < CHAT_WINDOW_MS);

/**
 * Metindeki {{A|B|C}} işaretini seçeneklere çevirir ve metinden çıkarır.
 * Model işareti her zaman sona koymuyor; birden çok varsa sonuncusu geçerli.
 * İkiden az seçenek varsa metin olduğu gibi kalır.
 */
/** Eylem sonucu listesinde onay değil bilgi notu olduğunu işaretler. */
const NOTE_MARK = '\u0001';

function splitInlineChoices(text: string): { text: string; options?: string[] } {
  const all = [...text.matchAll(/\{\{([^{}]+)\}\}/g)];
  const last = all[all.length - 1];
  if (!last) return { text };
  const options = last[1]
    .split('|')
    .map((o) => o.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 4);
  if (options.length < 2) return { text };
  const rest = text
    .replace(/\{\{[^{}]+\}\}/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { text: rest, options };
}

/**
 * Eylem türü → kullanıcının mesajında geçmesi gereken sözcüklerden biri.
 * Listede olmayan türler (besin, öğün, seçenek sorma) serbest: zaten
 * kullanıcının istediği işin kendisi. Eşleşme sözcük başında aranır.
 */
/**
 * Arayüz yedi dilde olduğu için kullanıcı da yedi dilde yazar: her türün
 * Türkçe sözcüklerinin yanında diğer dillerin karşılıkları da var. Yoksa
 * "I drank a glass of water" gibi bir istek burada elenirdi.
 */
const WORKOUT_WORDS = [
  'antrenman', 'idman', 'spor', 'egzersiz', 'push', 'pull', 'leg', 'kardiyo', 'cardio', 'koşu',
  // en / de / es
  'workout', 'train', 'exercis', 'gym', 'run', 'übung', 'lauf', 'jogg', 'entren', 'ejercic', 'gimnas', 'correr',
  // Salon dışı sporlar (tr)
  'kalisten', 'pilates', 'koş', 'yürü', 'yüz', 'tenis', 'bisiklet',
  // ar / zh / ja
  'تمرين', 'تمارين', 'رياضة', '训练', '锻炼', '运动', '健身', '跑步', 'トレーニング', 'ワークアウト', '運動', '筋トレ', 'ランニング',
];
const INTENT: Record<string, string[]> = {
  'workout.add': [
    ...WORKOUT_WORDS,
    'bacak', 'göğüs', 'sırt', 'omuz', 'yürüyüş', 'program',
    'walk', 'chest', 'shoulder', 'brust', 'schulter', 'rücken', 'bein', 'pierna', 'pecho', 'espalda', 'hombro', 'camin',
    'مشي', 'جري', '散步', 'ウォーキング',
  ],
  'workout.done': WORKOUT_WORDS,
  'workout.remove': [...WORKOUT_WORDS, 'program'],
  // `$` ile biten sözcük tam eşleşmeli: "su" "sucuk"ta yakalanmasın.
  'water.add': [
    'su$', 'suy', 'bardak', 'litre', 'ml$', 'şişe',
    'water$', 'glass', 'bottle', 'liter', 'wasser', 'glas', 'flasche', 'agua', 'vaso', 'botella', 'litro',
    'ماء', 'مياه', 'كوب', 'لتر', 'زجاجة', '水', '杯', '升', 'コップ', 'ボトル', 'リットル',
  ],
  'water.goal': [
    'su$', 'suy', 'litre', 'ml$', 'hedef',
    'water$', 'liter', 'goal', 'target', 'wasser', 'ziel', 'agua', 'litro', 'objetivo', 'meta$',
    'ماء', 'مياه', 'لتر', 'هدف', '水', '升', '目标', '目標', 'リットル',
  ],
  'weight.set': [
    'kilo', 'kg', 'tartı', 'tartıl',
    'weigh', 'gewicht', 'wiege', 'waage', 'peso', 'pesa', 'báscula',
    'وزن', 'كيلو', '体重', '称', '公斤', 'キロ',
  ],
  'app.open': [
    'aç', 'göster', 'git', 'ekran', 'sekme', 'sayfa', 'menü',
    'open', 'show', 'go$', 'screen', 'tab$', 'page', 'menu', 'öffne', 'zeig', 'geh', 'bildschirm', 'seite',
    'abr', 'muestra', 'mostrar', 'ir$', 'pantalla', 'página', 'pestaña', 'menú',
    'افتح', 'اعرض', 'شاشة', 'صفحة', 'قائمة', '打开', '显示', '页面', '菜单', '開', '表示', '画面', 'ページ', 'メニュー',
  ],
};

/**
 * Mesajda geçen öğün sözcüğü → öğün türü (`mealKeyOf` ile aynı anahtarlar).
 * Alt dize olarak aranır; diğer dillerin karşılıkları da burada.
 */
const MEAL_WORDS: Record<string, string> = {
  kahvalt: 'breakfast',
  öğle: 'lunch',
  akşam: 'dinner',
  breakfast: 'breakfast',
  frühstück: 'breakfast',
  desayun: 'breakfast',
  الفطور: 'breakfast',
  早餐: 'breakfast',
  朝食: 'breakfast',
  朝ごはん: 'breakfast',
  lunch: 'lunch',
  mittag: 'lunch',
  almuerz: 'lunch',
  الغداء: 'lunch',
  午餐: 'lunch',
  午饭: 'lunch',
  昼食: 'lunch',
  昼ごはん: 'lunch',
  dinner: 'dinner',
  abendessen: 'dinner',
  cena: 'dinner',
  العشاء: 'dinner',
  晚餐: 'dinner',
  晚饭: 'dinner',
  夕食: 'dinner',
  晩ごはん: 'dinner',
};
const FOOD_KINDS = ['food.add', 'food.remove', 'meal.set', 'meal.state'];

/** Metinde anılan öğün türleri (küçük harfli metin beklenir). */
const namedMeals = (text: string): string[] =>
  Object.entries(MEAL_WORDS)
    .filter(([w]) => text.includes(w))
    .map(([, key]) => key);

/** Mesaj "rapor" istiyor mu — rapor modele gitmez, kayıtlardan kurulur. */
const REPORT_WORDS = ['rapor', 'report', 'bericht', 'informe', 'تقرير', '报告', 'レポート'];

/** Sözcük mesajda geçiyor mu: Latin alfabesinde sözcük başında, `$` ile bitiyorsa tam sözcük. */
function hasWord(text: string, w: string): boolean {
  const whole = w.endsWith('$');
  const stem = whole ? w.slice(0, -1) : w;
  if (NO_SPACE_SCRIPT.test(stem)) return text.includes(stem);
  return new RegExp(`(^|[^\\p{L}])${stem}${whole ? '($|[^\\p{L}])' : ''}`, 'u').test(text);
}

/**
 * Saklanan öğün adı → ekranda görünen ad. Kayıttaki ad Türkçe kalır (anahtar);
 * bilinen bir öğün adıysa çevirisi, değilse kullanıcının kendi yazdığı ad.
 */
const MEAL_LABEL: Record<string, string> = {
  Kahvaltı: 'mini.meal.breakfast',
  Öğle: 'mini.meal.lunch',
  Akşam: 'mini.meal.dinner',
  'Ara öğün': 'mini.meal.snack',
  Kuşluk: 'mini.meal.midMorning',
  İkindi: 'mini.meal.afternoon',
  Gece: 'mini.meal.night',
};
const mealLabel = (name: string): string => (MEAL_LABEL[name] ? t(MEAL_LABEL[name]) : name);

/**
 * Eylem, kullanıcının son mesajıyla uyumlu mu?
 *
 * Besin eylemlerinde ek bir kural var: mesaj bir öğünün adını anıyorsa,
 * eylem yalnızca o öğüne dokunabilir. Model sohbet geçmişindeki eski bir
 * isteği ("akşam yemeğini değiştir") yeni mesajla birlikte uygulamasın.
 */
function intentAllows(kind: string, userText: string, meal?: unknown): boolean {
  const text = lower(userText);
  if (FOOD_KINDS.includes(kind)) {
    const named = namedMeals(text);
    if (!named.length || typeof meal !== 'string') return true;
    // Model öğün adını bağlamdaki Türkçe adla gönderir; çevirisini gönderdiyse
    // de türü çıkarılabilsin diye çok dilli sözcüklere de bakılır.
    const kindOfMeal = mealKeyOf(meal);
    const fallback = namedMeals(lower(meal))[0];
    return named.includes(kindOfMeal !== 'snack' || !fallback ? kindOfMeal : fallback);
  }
  const words = INTENT[kind];
  if (!words) return true;
  return words.some((w) => hasWord(text, w));
}

/** Mini'nin sorduğu seçenekleri doğrular: en fazla dört kısa metin, en az iki. */
function readChoice(a: MiniAction | undefined): { question: string; options: string[] } | null {
  if (!a) return null;
  const question = typeof a.args.question === 'string' ? a.args.question.trim().slice(0, 200) : '';
  const raw = Array.isArray(a.args.options) ? a.args.options : [];
  const options = raw
    .filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
    .map((o) => o.trim().slice(0, 40))
    .slice(0, 4);
  return question && options.length >= 2 ? { question, options } : null;
}

/** Mini'nin açabileceği ekranlar; `tool` şemasındaki `app_open` ile aynı liste. */
const APP_TABS = ['home', 'chart', 'water', 'sport', 'diet', 'menu', 'settings'];

/** Sallama: bu sürede bu kadar yön değişimi olursa başı döner. */
const SHAKE_FLIPS = 4;
const SHAKE_WINDOW_MS = 1200;
/** Bir yön değişiminin sayılması için iki dönüş arasındaki en kısa yol. */
const SHAKE_MIN_PX = 16;
const DIZZY_MS = 8000;
/**
 * Kendine gelme süresi: baş dönmesi bitince yeşillik bu sürede söner,
 * pizzalar da aynı sürede dönerek kaybolur — bulantıyla birlikte biterler.
 */
const RECOVER_MS = 1200;

/**
 * Kısa gün raporu. Model çağrılmıyor: sayılar doğrudan kayıtlardan geliyor,
 * anında çıkıyor, ücretsiz ve uydurma riski yok.
 */
function buildDayReport(store: ReturnType<typeof useStore>, hour = new Date().getHours()): string {
  const today = todayKey();
  const hello = t(
    hour < 12 ? 'mini.report.morning' : hour < 18 ? 'mini.report.afternoon' : 'mini.report.evening'
  );
  const ml = totalFor(store.water, today);
  const goal = store.settings.waterGoalMl ?? 0;
  const meals = dayMeals(store.dietLogs, today);
  const totals = dayTotalsOf(meals);
  const workouts = store.workouts.filter((w) => w.date === today);
  const done = workouts.filter((w) => w.done).length;
  return [
    t('mini.report.title', { hello }),
    goal ? t('mini.report.waterGoal', { ml, goal }) : t('mini.report.water', { ml }),
    meals.length
      ? t('mini.report.meals', {
          eaten: totals.eaten,
          expected: totals.expected,
          status: totals.pendingCount
            ? t('mini.report.pending', { n: totals.pendingCount })
            : t('mini.report.mealsDone'),
        })
      : t('mini.report.noMenu'),
    workouts.length
      ? t('mini.report.workouts', { done, total: workouts.length })
      : t('mini.report.noWorkout'),
  ].join('\n');
}

/**
 * Tanıtım turunda konuşan Mini: yüzen topla aynı görünüm, ama yeri dışarıdan
 * verilir ve sürüklenmez. Tur sırasında yüzen top gizlenir, anlatıcı bu olur.
 */
export function MiniAvatar() {
  return (
    <View style={[s.ball, { position: 'relative' }]} pointerEvents="none">
      <MiniFace
        asleep={false}
        dizzy={false}
        dizzyKey={0}
        pizzas={false}
        wakeKey={0}
        stayAwake
        onBored={() => {}}
      />
    </View>
  );
}

export default function Mini({ openTab }: { openTab?: (tab: string) => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  /** Tur açıkken anlatıcı Mini turun içinde; yüzen top çekilir. */
  const { active: touring } = useTour();

  /** Topun durabileceği alan: yatayda iki kenar, dikeyde güvenli bant. */
  const area = useMemo(() => {
    const minY = insets.top + EDGE;
    const bottomBand = TAB_BAR + Math.max(insets.bottom, 10);
    return {
      minY,
      maxY: Math.max(minY, height - bottomBand - BALL - EDGE),
      leftX: EDGE,
      rightX: Math.max(EDGE, width - BALL - EDGE),
    };
  }, [width, height, insets.top, insets.bottom]);

  /**
   * Konum değeri bir kez üretilir — `ui.tsx`'teki `useSmoothValue` ile aynı
   * kalıp. `useRef(...).current` render sırasında ref okumak sayılıyor.
   */
  const pan = useMemo(() => new Animated.ValueXY({ x: 0, y: 0 }), []);

  /**
   * Jest durumu. Sürükleme sırasında yeniden çizime gerek yok ama değerler
   * render'lar arası yaşamalı — tam olarak ref'in işi. `.current`'a yalnızca
   * olay işleyicilerinin ve efektlerin içinden dokunuluyor; render sırasında
   * hiç okunmuyor (hooks kuralları bunu istiyor).
   */
  const g = useRef({
    /** Topun o anki yeri — Animated dinleyicisinden güncellenir. */
    pos: { x: 0, y: 0 },
    /** Jest başlarken topun yeri. */
    from: { x: 0, y: 0 },
    /** Jest başlarken parmağın yeri. */
    touch: { x: 0, y: 0 },
    /** Jest boyunca birikmiş hareket — dokunuş/sürükleme ayrımı buradan. */
    moved: 0,
    downAt: 0,
    side: 'right' as Side,
    inited: false,
    /** Sallama algısı: son yön, son dönüş noktası, son konum ve dönüş anları. */
    shake: { dir: 0, turnX: 0, lastX: 0, flips: [] as number[] },
  });

  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [asleep, setAsleep] = useState(false);
  /** Her dokunuşta artar; yüz bunu görünce etrafa bakma döngüsünü baştan başlatır. */
  const [wakeKey, setWakeKey] = useState(0);

  /** Uyandır ve döngüyü baştan başlat. */
  const wakeUp = useCallback(() => {
    setAsleep(false);
    setWakeKey((k) => k + 1);
  }, []);

  const [dizzy, setDizzy] = useState(false);
  /** Her sallamada artar: baş dönerken yeniden sallanırsa pizzalar baştan başlar. */
  const [dizzyKey, setDizzyKey] = useState(0);
  const dizzyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Pizzalar baş dönmesinden biraz uzun yaşar: bulantı geçince kaybolurlar. */
  const [pizzas, setPizzas] = useState(false);
  const pizzaTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Başı döner, bir süre sonra kendine gelir. */
  const makeDizzy = useCallback(() => {
    setDizzy(true);
    setPizzas(true);
    setDizzyKey((k) => k + 1);
    if (dizzyTimer.current) clearTimeout(dizzyTimer.current);
    dizzyTimer.current = setTimeout(() => {
      setDizzy(false);
      wakeUp();
    }, DIZZY_MS);
    if (pizzaTimer.current) clearTimeout(pizzaTimer.current);
    pizzaTimer.current = setTimeout(() => setPizzas(false), DIZZY_MS + RECOVER_MS);
  }, [wakeUp]);

  useEffect(
    () => () => {
      if (dizzyTimer.current) clearTimeout(dizzyTimer.current);
      if (pizzaTimer.current) clearTimeout(pizzaTimer.current);
    },
    []
  );

  // Animated değerinin anlık hâlini takip et; özel alan okumadan.
  useEffect(() => {
    const idX = pan.x.addListener(({ value }) => (g.current.pos.x = value));
    const idY = pan.y.addListener(({ value }) => (g.current.pos.y = value));
    return () => {
      pan.x.removeListener(idX);
      pan.y.removeListener(idY);
    };
  }, [pan]);

  /** Yapıştığı kenarı ve dikey yerini **oran** olarak saklar. */
  const persist = useCallback(
    (sd: Side, y: number) => {
      const span = Math.max(1, area.maxY - area.minY);
      // Oran olarak: başka boyutta bir ekranda da göreli olarak aynı yerde durur.
      save(POS_KEY, { side: sd, yRatio: clamp((y - area.minY) / span, 0, 1) });
    },
    [area]
  );

  /** Kenarına yayla oturtur. */
  const settle = useCallback(
    (sd: Side, y: number) => {
      Animated.spring(pan, {
        toValue: { x: sd === 'left' ? area.leftX : area.rightX, y },
        useNativeDriver: false,
        friction: 7,
        tension: 70,
      }).start();
    },
    [pan, area]
  );

  // Kayıtlı konumu bir kez oku; yoksa sağ kenarın biraz altı (başparmak hizası).
  useEffect(() => {
    if (g.current.inited) return;
    g.current.inited = true;
    let alive = true;
    (async () => {
      const saved = await load<{ side?: string; yRatio?: number } | null>(POS_KEY, null);
      if (!alive) return;
      const side: Side = saved?.side === 'left' ? 'left' : 'right';
      g.current.side = side;
      const ratio = typeof saved?.yRatio === 'number' ? clamp(saved.yRatio, 0, 1) : 0.62;
      pan.setValue({
        x: side === 'left' ? area.leftX : area.rightX,
        y: area.minY + (area.maxY - area.minY) * ratio,
      });
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [pan, area]);

  // Ekran döndüğünde/boyut değiştiğinde top kendi kenarına geri otursun.
  useEffect(() => {
    if (!ready) return;
    pan.setValue({
      x: g.current.side === 'left' ? area.leftX : area.rightX,
      y: clamp(g.current.pos.y, area.minY, area.maxY),
    });
  }, [area, pan, ready]);

  return (
    <>
      {/*
        Kap `box-none`: dokunuşlar yalnızca topun kendisinde yakalanır, geri
        kalan her yerde altındaki ekrana geçer. Böylece top içeriği kapatmaz.
      */}
      {ready && !touring ? (
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          <Animated.View
            style={[s.ball, { transform: pan.getTranslateTransform() }]}
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => true}
            // Jesti başka kimse devralmasın; top sürüklenirken kaçmasın
            onResponderTerminationRequest={() => false}
            onResponderGrant={(e: GestureResponderEvent) => {
              wakeUp();
              const c = g.current;
              c.from = { x: c.pos.x, y: c.pos.y };
              c.touch = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
              c.moved = 0;
              c.downAt = Date.now();
              c.shake = { dir: 0, turnX: 0, lastX: 0, flips: [] };
            }}
            onResponderMove={(e: GestureResponderEvent) => {
              const c = g.current;
              const dx = e.nativeEvent.pageX - c.touch.x;
              const dy = e.nativeEvent.pageY - c.touch.y;
              c.moved = Math.max(c.moved, Math.abs(dx) + Math.abs(dy));
              // Sürükleme sırasında da ekranın ve güvenli alanın dışına çıkmaz.
              pan.setValue({
                x: clamp(c.from.x + dx, area.leftX, area.rightX),
                y: clamp(c.from.y + dy, area.minY, area.maxY),
              });

              // Sallama: yatay yön kısa sürede birkaç kez, yeterli genişlikte
              // değişirse başı döner. Küçük titremeler sayılmaz.
              const sh = c.shake;
              const step = dx - sh.lastX;
              sh.lastX = dx;
              if (Math.abs(step) < 2) return;
              const dir = step > 0 ? 1 : -1;
              if (sh.dir !== 0 && dir !== sh.dir) {
                // Dönüşten hemen önceki nokta tepedir; genlik iki tepe arası.
                const peak = dx - step;
                if (Math.abs(peak - sh.turnX) >= SHAKE_MIN_PX) {
                  const now = Date.now();
                  sh.flips = [...sh.flips.filter((t) => now - t < SHAKE_WINDOW_MS), now];
                  if (sh.flips.length >= SHAKE_FLIPS) {
                    sh.flips = [];
                    makeDizzy();
                  }
                }
                sh.turnX = peak;
              }
              sh.dir = dir;
            }}
            onResponderRelease={() => {
              const c = g.current;
              // Kısa ve yerinde kalan dokunuş sayfayı açar; sürükleme açmaz.
              const tap = c.moved < TAP_SLOP && Date.now() - c.downAt < TAP_MS;
              const mid = (area.leftX + area.rightX) / 2;
              // Ortada bırakıldıysa en yakın kenara yapışır.
              if (!tap) c.side = c.pos.x < mid ? 'left' : 'right';
              const y = clamp(c.pos.y, area.minY, area.maxY);
              settle(c.side, y);
              persist(c.side, y);
              if (tap) setOpen(true);
            }}
            onResponderTerminate={() => {
              // Jest iptal edildi: sayfayı açmadan yalnızca kenarına dön.
              const c = g.current;
              settle(c.side, clamp(c.pos.y, area.minY, area.maxY));
            }}
            accessibilityRole="button"
            accessibilityLabel={t('mini.a11y.open')}
            accessibilityHint={t('mini.a11y.openHint')}
          >
            <MiniFace
              asleep={asleep && !open && !dizzy}
              dizzy={dizzy}
              dizzyKey={dizzyKey}
              pizzas={pizzas}
              wakeKey={wakeKey}
              stayAwake={open}
              onBored={() => setAsleep(true)}
            />
          </Animated.View>
        </View>
      ) : null}

      {open ? (
        <MiniSheet
          openTab={openTab}
          onClose={() => {
            setOpen(false);
            wakeUp();
          }}
        />
      ) : null}
    </>
  );
}

/**
 * Topun yüzü. Uyanıkken bir kez etrafa bakar: sola, sağa bakar, bir şeye
 * odaklanır, sonra vazgeçer. Tepki gelmezse (dokunulmazsa) uykuya geçer:
 * gözler ve ağız çizgiye döner, yüz yavaşça nefes alır. Dokununca uyanır.
 *
 * Kapalı göz, beyaz gözün ezilmiş hâli değil, ayrı bir çizgi: açık göz
 * sönerken çizgi belirir. Dönüşümler ve saydamlık yerel sürücüde çalışır.
 *
 * Süs amaçlı: bilgi taşımaz, bu yüzden ekran okuyucuya görünmez.
 */
function MiniFace({
  asleep,
  dizzy,
  dizzyKey,
  pizzas,
  wakeKey,
  stayAwake,
  onBored,
}: {
  asleep: boolean;
  /** Sallandı: baş döner, üstünde pizza dilimleri dolaşır. */
  dizzy: boolean;
  /** Her sallamada değişir; pizza yörüngesini baştan başlatır. */
  dizzyKey: number;
  /** Pizza yörüngesi görünür mü — baş dönmesi bittikten sonra da kısa süre kalır. */
  pizzas: boolean;
  /** Her dokunuşta değişir; döngü baştan başlar. */
  wakeKey: number;
  /** Sohbet açıkken uyumaz, yalnızca ara ara göz kırpar. */
  stayAwake: boolean;
  /** Etrafa bakma bitti ve tepki gelmedi. */
  onBored: () => void;
}) {
  const v = useMemo(
    () => ({
      /** Göz kapağı: 1 açık, 0 kapalı (çizgi). */
      lidL: new Animated.Value(1),
      lidR: new Animated.Value(1),
      /** Göz bebeğinin bakış yönü. */
      x: new Animated.Value(0),
      y: new Animated.Value(0),
      /** Odaklanınca gözler hafifçe büyür. */
      focus: new Animated.Value(1),
      /** 1 olunca ağız gülümseme yerine düz çizgi. */
      sleepy: new Animated.Value(0),
      /** Uykuda nefesle birlikte ağzın açılması (0 kapalı, 1 açık). */
      snore: new Animated.Value(0),
      breath: new Animated.Value(1),
      /** Baş dönmesi: yüzün sağa sola yalpalaması (-1…1). */
      wobble: new Animated.Value(0),
      /** Spiral gözlerin dönüşü: 0→1 bir tam tur. */
      swirl: new Animated.Value(0),
      /** Mide bulantısı: top yavaşça yeşile döner (0…1). */
      queasy: new Animated.Value(0),
    }),
    []
  );
  const dizzyTurn = useMemo(
    () => ({
      face: v.wobble.interpolate({ inputRange: [-1, 1], outputRange: ['-12deg', '12deg'] }),
      eyes: v.swirl.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }),
      tint: v.queasy.interpolate({ inputRange: [0, 1], outputRange: [0, 0.85] }),
    }),
    [v]
  );

  useEffect(() => {
    if (!dizzy) return;
    const t = (val: Animated.Value, toValue: number, duration: number) =>
      Animated.timing(val, { toValue, duration, useNativeDriver: true });
    const sway = Animated.loop(
      Animated.sequence([t(v.wobble, 1, 350), t(v.wobble, -1, 700), t(v.wobble, 0, 350)])
    );
    const swirl = Animated.loop(
      Animated.timing(v.swirl, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: true })
    );
    // Bulantı: yeşillik yavaşça yayılır.
    const tint = t(v.queasy, 1, 1500);
    sway.start();
    swirl.start();
    tint.start();
    return () => {
      sway.stop();
      swirl.stop();
      tint.stop();
      v.wobble.setValue(0);
      v.swirl.setValue(0);
      // Yeşillik birden kaybolmasın: kendine gelirken yavaşça söner.
      // Pizzalar da tam bu sürede kaybolur (bkz. PizzaOrbit).
      t(v.queasy, 0, RECOVER_MS).start();
    };
  }, [dizzy, v]);
  const mouth = useMemo(
    () => ({
      smile: { opacity: v.sleepy.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) },
      // Ağız açıldıkça düz çizgi söner, yerine küçük yuvarlak ağız gelir.
      flat: {
        opacity: Animated.subtract(v.sleepy, v.snore).interpolate({
          inputRange: [0, 1],
          outputRange: [0, 1],
          extrapolate: 'clamp',
        }),
      },
      open: {
        opacity: v.snore,
        transform: [{ scale: v.snore.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }],
      },
    }),
    [v]
  );

  // Geri çağırmayı efektin bağımlılığına sokmadan en güncelini kullan.
  const bored = useRef(onBored);
  useEffect(() => {
    bored.current = onBored;
  });

  useEffect(() => {
    const t = (val: Animated.Value, toValue: number, duration: number) =>
      Animated.timing(val, { toValue, duration, useNativeDriver: true });
    const lids = (to: number, d: number) =>
      Animated.parallel([t(v.lidL, to, d), t(v.lidR, to, d)]);
    const blink = () => Animated.sequence([lids(0, 90), lids(1, 110)]);
    const gaze = (x: number, y: number, d: number) =>
      Animated.parallel([t(v.x, x, d), t(v.y, y, d)]);

    if (asleep) {
      const fall = Animated.parallel([
        lids(0, 600),
        t(v.sleepy, 1, 600),
        gaze(0, 1, 600),
        t(v.focus, 1, 300),
      ]);
      // Nefes alırken ağız açılır, verirken kapanır — horlar gibi.
      const breathe = Animated.loop(
        Animated.sequence([
          Animated.parallel([t(v.breath, 1.05, 1700), t(v.snore, 1, 1700)]),
          Animated.parallel([t(v.breath, 1, 1700), t(v.snore, 0, 1700)]),
        ])
      );
      fall.start();
      breathe.start();
      return () => {
        fall.stop();
        breathe.stop();
      };
    }

    const wake = Animated.parallel([
      lids(1, 160),
      t(v.sleepy, 0, 200),
      t(v.snore, 0, 150),
      t(v.breath, 1, 250),
      gaze(0, 0, 200),
      t(v.focus, 1, 200),
    ]);

    if (stayAwake) {
      const idle = Animated.loop(
        Animated.sequence([
          Animated.delay(2200),
          blink(),
          Animated.delay(1600),
          gaze(-2, 0, 300),
          Animated.delay(700),
          gaze(0, 0, 300),
        ])
      );
      wake.start();
      idle.start();
      return () => {
        wake.stop();
        idle.stop();
      };
    }

    // Etrafa bakma: sola, sağa, bir şeye odaklan, vazgeç — sonra uykuya geç.
    const routine = Animated.sequence([
      wake,
      Animated.delay(700),
      blink(),
      Animated.delay(300),
      gaze(-3, 0, 280),
      Animated.delay(600),
      gaze(3, 0, 380),
      Animated.delay(600),
      // Bir şey gördü: yukarı sağa kilitlenir, gözler büyür.
      Animated.parallel([gaze(2, -2, 240), t(v.focus, 1.15, 240)]),
      Animated.delay(1100),
      blink(),
      Animated.delay(500),
      // Vazgeçti: bakış aşağı iner, gözler yarı kapanır.
      Animated.parallel([gaze(0, 1.5, 500), t(v.focus, 1, 400), lids(0.5, 500)]),
      Animated.delay(900),
      lids(1, 200),
      Animated.delay(1200),
    ]);
    routine.start(({ finished }) => {
      if (finished) bored.current();
    });
    return () => routine.stop();
  }, [asleep, stayAwake, wakeKey, v]);

  return (
    <>
    {/* Yeşil bulantı katmanı yüzün ARKASINDA: gözler ve ağız üstte kalır. */}
    <Animated.View style={[s.queasy, { opacity: dizzyTurn.tint }]} pointerEvents="none" />
    <Animated.View
      style={[
        s.face,
        {
          transform: [
            { scale: v.breath },
            { rotate: dizzyTurn.face },
          ],
        },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {dizzy ? (
        // Başı dönerken: dönen spiral gözler ve dalgalı ağız.
        <>
          <View style={s.eyes}>
            <DizzyEye turn={dizzyTurn.eyes} />
            <DizzyEye turn={dizzyTurn.eyes} />
          </View>
          <WavyMouth />
        </>
      ) : (
        <>
          <View style={s.eyes}>
            <Eye lid={v.lidL} x={v.x} y={v.y} focus={v.focus} />
            <Eye lid={v.lidR} x={v.x} y={v.y} focus={v.focus} />
          </View>
          <View style={s.mouthBox}>
            <Animated.View style={[s.smile, mouth.smile]} />
            <Animated.View style={[s.flat, mouth.flat]} />
            <Animated.View style={[s.snoreMouth, mouth.open]} />
          </View>
        </>
      )}
      {asleep ? <Zzz /> : null}
      <View style={s.cheeks}>
        <View style={s.cheek} />
        <View style={s.cheek} />
      </View>
    </Animated.View>
    {/* Yörünge dönen yüzün dışında: dilimler başla birlikte dönmesin. */}
    {/* Anahtar her sallamada değişir: yeniden sallanınca dilimler baştan başlar. */}
    {pizzas ? <PizzaOrbit key={dizzyKey} /> : null}
    </>
  );
}

/** Spiral göz: merkezden dışa iki tur. Bir kez hesaplanır. */
const SPIRAL = (() => {
  const steps = 60;
  const turns = 2.25;
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const th = t * turns * 2 * Math.PI;
    const r = 0.6 + t * 7.4;
    pts.push(`${(9 + Math.cos(th) * r).toFixed(2)},${(9 + Math.sin(th) * r).toFixed(2)}`);
  }
  return `M${pts.join(' L')}`;
})();

/** Dalgalı ağız: üç küçük dalga. */
const WAVE = 'M1,4 Q3.5,0.5 6,4 T11,4 T16,4';

type Turn = ReturnType<Animated.Value['interpolate']>;

function DizzyEye({ turn }: { turn: Turn }) {
  const colors = usePalette();
  return (
    <Animated.View style={[s.eyeBox, { transform: [{ rotate: turn }] }]}>
      <Svg width={18} height={18} viewBox="0 0 18 18">
        <Path d={SPIRAL} stroke={colors.onAccent} strokeWidth={1.8} strokeLinecap="round" fill="none" />
      </Svg>
    </Animated.View>
  );
}


function WavyMouth() {
  const colors = usePalette();
  return (
    <View style={s.mouthBox}>
      <Svg width={17} height={7} viewBox="0 0 17 7">
        <Path d={WAVE} stroke={colors.onAccent} strokeWidth={2} strokeLinecap="round" fill="none" />
      </Svg>
    </View>
  );
}

/** Kafanın üstünde dönen üç pizza dilimi; arkaya geçen dilim söner. */
const SLICES = 3;
const ORBIT_STEPS = 12;

function PizzaOrbit() {
  const a = useMemo(() => new Animated.Value(0), []);
  /** 1 → 0: baş dönmesi geçince dönerek küçülüp kaybolur. */
  const fade = useMemo(() => new Animated.Value(1), []);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(a, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: true })
    );
    const out = Animated.sequence([
      Animated.delay(DIZZY_MS),
      Animated.timing(fade, {
        toValue: 0,
        duration: RECOVER_MS,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]);
    loop.start();
    out.start();
    return () => {
      loop.stop();
      out.stop();
    };
  }, [a, fade]);

  const leave = useMemo(
    () => ({
      opacity: fade,
      transform: [
        { translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) },
        { scale: fade.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) },
      ],
    }),
    [fade]
  );

  // Daire, örnek noktalarla çiziliyor: `interpolate` sinüs bilmiyor.
  const slices = useMemo(() => {
    const input = Array.from({ length: ORBIT_STEPS + 1 }, (_, k) => k / ORBIT_STEPS);
    return Array.from({ length: SLICES }, (_, i) => {
      const angle = (k: number) => (input[k] + i / SLICES) * 2 * Math.PI;
      const map = (f: (k: number) => number) =>
        a.interpolate({ inputRange: input, outputRange: input.map((_, k) => f(k)) });
      return {
        opacity: map((k) => 0.45 + 0.55 * ((Math.sin(angle(k)) + 1) / 2)),
        transform: [
          { translateX: map((k) => Math.cos(angle(k)) * 22) },
          { translateY: map((k) => Math.sin(angle(k)) * 6) },
        ],
      };
    });
  }, [a]);

  return (
    <Animated.View style={[s.orbit, leave]} pointerEvents="none">
      {slices.map((st, i) => (
        <Animated.Text key={i} style={[s.slice, st]}>
          🍕
        </Animated.Text>
      ))}
    </Animated.View>
  );
}

/** Uykudaki üç "z": sırayla belirir, yukarı süzülür ve söner. */
const Z_SPOTS = [
  { left: 0, top: 18, size: 9 },
  { left: 10, top: 9, size: 11 },
  { left: 21, top: 0, size: 13 },
];

function Zzz() {
  const zs = useMemo(() => Z_SPOTS.map(() => new Animated.Value(0)), []);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.stagger(
        600,
        zs.map((z) =>
          Animated.sequence([
            Animated.timing(z, { toValue: 1, duration: 1800, useNativeDriver: true }),
            Animated.timing(z, { toValue: 0, duration: 0, useNativeDriver: true }),
          ])
        )
      )
    );
    loop.start();
    return () => loop.stop();
  }, [zs]);

  return (
    <View style={s.zzz} pointerEvents="none">
      {zs.map((z, i) => (
        <Animated.Text
          key={i}
          style={[
            s.zLetter,
            {
              left: Z_SPOTS[i].left,
              top: Z_SPOTS[i].top,
              fontSize: Z_SPOTS[i].size,
              opacity: z.interpolate({ inputRange: [0, 0.2, 0.75, 1], outputRange: [0, 1, 1, 0] }),
              transform: [{ translateY: z.interpolate({ inputRange: [0, 1], outputRange: [4, -8] }) }],
            },
          ]}
        >
          {i === Z_SPOTS.length - 1 ? 'Z' : 'z'}
        </Animated.Text>
      ))}
    </View>
  );
}

function Eye({
  lid,
  x,
  y,
  focus,
}: {
  lid: Animated.Value;
  x: Animated.Value;
  y: Animated.Value;
  focus: Animated.Value;
}) {
  // Kapak 0,3'ün altına inince açık göz söner, yerine çizgi belirir.
  const look = useMemo(
    () => ({
      open: {
        opacity: lid.interpolate({ inputRange: [0, 0.2, 0.3, 1], outputRange: [0, 0, 1, 1] }),
        transform: [{ scaleY: lid.interpolate({ inputRange: [0, 1], outputRange: [0.15, 1] }) }],
      },
      line: {
        opacity: lid.interpolate({ inputRange: [0, 0.2, 0.3, 1], outputRange: [1, 1, 0, 0] }),
      },
    }),
    [lid]
  );

  return (
    <Animated.View style={[s.eyeBox, { transform: [{ scale: focus }] }]}>
      <Animated.View style={[s.eye, look.open]}>
        <Animated.View style={[s.pupil, { transform: [{ translateX: x }, { translateY: y }] }]}>
          <View style={s.shine} />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[s.lidLine, look.line]} />
    </Animated.View>
  );
}

/**
 * Sohbet alt sayfası. Mesaj listesi + tek giriş alanı + gönder düğmesi.
 * Sayfa kapalıyken hiç kurulmaz, böylece her açılışta tazedir.
 */
function MiniSheet({ onClose, openTab }: { onClose: () => void; openTab?: (tab: string) => void }) {
  const insets = useSafeAreaInsets();
  const pad = useKeyboardPad(insets.bottom + 18);
  const listRef = useRef<ScrollLike | null>(null);

  const [messages, setMessages] = useState<MiniMessage[]>(() => [{ role: 'assistant', text: greeting() }]);
  const [restored, setRestored] = useState(false);
  /** Zaman damgası olmayan mesajların ilk görülme anı (bkz. kayıt efekti). */
  const stamps = useRef(new WeakMap<MiniMessage, number>());
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);

  const store = useStore();
  // Geri yükleme efekti yalnızca açılışta çalışmalı; depoyu bağımlılığa
  // koymak her kayıtta sohbeti baştan kurardı. En güncel hâli ref'ten okunur.
  const storeRef = useRef(store);
  useEffect(() => {
    storeRef.current = store;
  });

  // Açılışta son 20 dakikanın sohbetini geri yükle; karşılama hep başta durur.
  // Günün ilk açılışında karşılamanın altına gün raporu eklenir.
  useEffect(() => {
    let alive = true;
    (async () => {
      const saved = recent(await load<MiniMessage[]>(KEYS.miniChat, []));
      const reportedOn = await load<string | null>(KEYS.miniReportDay, null);
      if (!alive) return;
      const list: MiniMessage[] = [{ role: 'assistant', text: greeting() }, ...saved];
      const today = todayKey();
      if (reportedOn !== today) {
        list.push({
          role: 'assistant',
          text: buildDayReport(storeRef.current, new Date().getHours()),
          at: Date.now(),
          local: true,
        });
        save(KEYS.miniReportDay, today);
      }
      setMessages(list);
      setRestored(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Yalnızca pencere içindeki mesajlar saklanır. Hata mesajları `at`
  // taşımadığı için kayıt anında damgalanır.
  useEffect(() => {
    if (!restored) return;
    const keep = messages
      .filter((m) => m.text !== greeting())
      .map((m) => {
        if (m.at != null) return m;
        // İlk kayıtta damgala ve aynı nesneye sadık kal: her kayıtta yeniden
        // damgalanırsa eski mesaj hiç düşmez.
        if (!stamps.current.has(m)) stamps.current.set(m, Date.now());
        return { ...m, at: stamps.current.get(m) };
      });
    save(KEYS.miniChat, recent(keep));
  }, [messages, restored]);

  const close = () => {
    Keyboard.dismiss();
    onClose();
  };

  /**
   * Modelden gelen eylemleri uygular.
   *
   * Gelen veri uygulamanın DIŞINDAN geliyor: her alan burada yeniden
   * doğrulanır. Sunucudaki şema zaten sınırlıyor ama tek savunma hattı
   * olmamalı — şema değişir, model yanılır, istek araya girer.
   */
  const runActions = useCallback(
    (actions: MiniAction[]): string[] => {
      const done: string[] = [];
      const num = (v: unknown): number | null => {
        const n = typeof v === 'number' ? v : Number(v);
        return Number.isFinite(n) ? n : null;
      };
      const day = (v: unknown): string => {
        const s = typeof v === 'string' ? v : '';
        return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : todayKey();
      };

      // Aynı cevapta birden çok besin gelebilir ("pizza ve kola"). Depo bu
      // döngü bitmeden güncellenmediği için öğünün son hâlini burada tutuyoruz;
      // yoksa her ekleme ilk hâlin üstüne yazılır ve yalnızca sonuncusu kalır.
      const edited = new Map<string, Food[]>();
      /** Öğünü bulur: önce tam ad, sonra tür ("Öğle yemeği" → "Öğle"). */
      const mealOf = (d: string, raw: unknown) => {
        const want = typeof raw === 'string' ? raw.trim() : '';
        if (!want) return null;
        const meals = dayMealsWithSlots(store.dietLogs, d);
        const wantLower = want.toLocaleLowerCase('tr-TR');
        // Son çare: model öğünü çevirip gönderdiyse ("Lunch") türünden bul.
        const wantKind = namedMeals(lower(want))[0];
        const hit =
          meals.find((m) => m.name.toLocaleLowerCase('tr-TR') === wantLower) ??
          meals.find((m) => mealKeyOf(m.name) === mealKeyOf(want) && mealKeyOf(want) !== 'snack') ??
          (wantKind ? meals.find((m) => mealKeyOf(m.name) === wantKind) : undefined);
        if (!hit) return null;
        const key = `${d}|${hit.name}`;
        return { name: hit.name, key, items: edited.get(key) ?? hit.items };
      };

      /** Modelden gelen besini doğrular; sınır dışı ya da eksikse atar. */
      const toFood = (o: unknown): Food | null => {
        const r = (o ?? {}) as Record<string, unknown>;
        const name = typeof r.name === 'string' ? r.name.trim().slice(0, 120) : '';
        const vals = [num(r.kcal), num(r.p), num(r.c), num(r.f)];
        if (!name || vals.some((x) => x == null || x < 0 || x > 3000)) return null;
        const [kcal, p, c, f] = vals as number[];
        const one = (x: number) => Math.round(x * 10) / 10;
        return { name, kcal: Math.round(kcal), p: one(p), c: one(c), f: one(f) };
      };

      for (const a of actions) {
        switch (a.kind) {
          case 'water.add': {
            const ml = num(a.args.ml);
            if (ml == null || ml < 1 || ml > 3000) break;
            const d = day(a.args.date);
            if (d === todayKey()) store.addWater(Math.round(ml));
            else store.addWaterOn(d, Math.round(ml));
            done.push(t('mini.done.water', { ml: Math.round(ml) }));
            break;
          }
          case 'meal.state': {
            const meal = typeof a.args.meal === 'string' ? a.args.meal : '';
            const state = a.args.state;
            if (!meal || (state !== 'eaten' && state !== 'skipped')) break;
            store.setMealState(day(a.args.date), meal, state);
            done.push(
              t(state === 'eaten' ? 'mini.done.mealEaten' : 'mini.done.mealSkipped', {
                meal: mealLabel(meal),
              })
            );
            break;
          }
          case 'weight.set': {
            const kg = num(a.args.kg);
            if (kg == null || kg < 20 || kg > 400) break;
            store.setWeight({ date: day(a.args.date), kg });
            // Türkçede eski biçim (`fmt`: her zaman bir ondalık) aynen kalır.
            done.push(
              t('mini.done.weight', { kg: getLang() === 'tr' ? fmt(kg) : formatNumber(kg, 1) })
            );
            break;
          }
          case 'workout.add': {
            const type = typeof a.args.type === 'string' ? a.args.type : '';
            // Kabul listesi WORKOUT_TYPES'tan gelir: yeni tür eklenince Mini de öğrenir.
            if (!WORKOUT_TYPES.some((wt) => wt.key === type)) {
              // Tanınmayan tür: kayıt açılmaz, kullanıcıya nötr bir bilgi verilir.
              done.push(NOTE_MARK + t('mini.done.unknownType'));
              break;
            }
            const dur = num(a.args.duration);
            store.upsertWorkouts([
              {
                id: uid(),
                date: day(a.args.date),
                type,
                duration: dur != null && dur >= 5 && dur <= 300 ? Math.round(dur) : undefined,
                note: typeof a.args.note === 'string' ? a.args.note.slice(0, 200) : undefined,
                // Bugün ya da geçmiş bir gün için "yaptım" demektir; ileri tarihli plan yapılmamış olarak kalır.
                done: day(a.args.date) <= todayKey(),
              },
            ]);
            done.push(t('mini.done.workoutAdd'));
            break;
          }
          case 'workout.done': {
            const d = day(a.args.date);
            const which = typeof a.args.which === 'string' ? a.args.which : 'next';
            const mine = store.workouts.filter((w) => w.date === d);
            const target = which !== 'next' ? mine.find((w) => w.id === which) : mine.find((w) => !w.done);
            if (!target) break;
            // Yalnızca yapılmamışı işaretler; "yaptım" iki kez gelirse kayıt geri alınmaz.
            if (!target.done) store.toggleWorkoutDone(target.id);
            done.push(t('mini.done.workoutDone'));
            break;
          }
          case 'water.goal': {
            const ml = num(a.args.ml);
            if (ml == null || ml < 500 || ml > 6000) break;
            store.updateSettings({ waterGoalMl: Math.round(ml) });
            done.push(t('mini.done.waterGoal', { ml: Math.round(ml) }));
            break;
          }
          case 'food.add': {
            const d = day(a.args.date);
            const target = mealOf(d, a.args.meal);
            const food = toFood(a.args);
            if (!target || !food) break;
            const items = [...target.items, food];
            edited.set(target.key, items);
            store.setMealItems(d, target.name, items);
            done.push(t('mini.done.foodAdd', { meal: mealLabel(target.name), food: food.name }));
            break;
          }
          case 'meal.set': {
            const d = day(a.args.date);
            const target = mealOf(d, a.args.meal);
            if (!target || !Array.isArray(a.args.items)) break;
            const raw = a.args.items.slice(0, 12);
            const items = raw.map(toFood).filter((x): x is Food => x != null);
            // Biri bile geçersizse hiçbirini yazma: yarım öğün yanıltıcı olur.
            if (items.length !== raw.length) break;
            edited.set(target.key, items);
            store.setMealItems(d, target.name, items);
            done.push(
              items.length
                ? t('mini.done.mealSet', {
                    meal: mealLabel(target.name),
                    foods: items.map((x) => x.name).join(', '),
                  })
                : t('mini.done.mealCleared', { meal: mealLabel(target.name) })
            );
            break;
          }
          case 'food.remove': {
            const d = day(a.args.date);
            const name = typeof a.args.name === 'string' ? a.args.name.trim().toLocaleLowerCase('tr-TR') : '';
            const target = mealOf(d, a.args.meal);
            if (!target || !name) break;
            const idx = target.items.findIndex((it) =>
              it.name.toLocaleLowerCase('tr-TR').includes(name)
            );
            if (idx < 0) break;
            const items = target.items.filter((_, i) => i !== idx);
            edited.set(target.key, items);
            store.setMealItems(d, target.name, items);
            done.push(
              t('mini.done.foodRemove', { meal: mealLabel(target.name), food: target.items[idx].name })
            );
            break;
          }
          case 'workout.remove': {
            const id = typeof a.args.id === 'string' ? a.args.id : '';
            if (!store.workouts.some((w) => w.id === id)) break;
            store.removeWorkout(id);
            done.push(t('mini.done.workoutRemove'));
            break;
          }
          case 'app.open': {
            const tab = typeof a.args.tab === 'string' ? a.args.tab : '';
            if (!APP_TABS.includes(tab) || !openTab) break;
            openTab(tab);
            done.push(t('mini.done.appOpen'));
            break;
          }
          default:
            break;
        }
      }
      return done;
    },
    [store, openTab]
  );

  /**
   * Modele verilen bugün özeti. Eksiltili cümleleri ("bir bardak daha",
   * "öğlen yedim") çözebilmesi için gerekli; kişisel veri sohbetin
   * doğasında zaten var, fazlasını göndermiyoruz.
   */
  const buildContext = useCallback((): string => {
    const today = todayKey();
    const meals = dayMealsWithSlots(store.dietLogs, today);
    const totals = dayTotalsOf(meals);
    const pending = meals.filter((m) => m.state === 'pending').map((m) => m.name);
    const ml = totalFor(store.water, today);
    const w = store.weights[store.weights.length - 1];
    const todayWorkouts = store.workouts.filter((x) => x.date === today);
    return [
      `Tarih: ${today}`,
      `Su: ${ml} ml / hedef ${store.settings.waterGoalMl ?? 0} ml`,
      `Öğünler: ${meals.map((m) => `${m.name} [${m.items.map((it) => it.name).join(', ') || 'boş'}]`).join('; ')}. İşaretlenmemiş: ${pending.length ? pending.join(', ') : 'yok'}. Alınan ${totals.eaten} kcal.`,
      w ? `Son kilo: ${fmt(w.kg)} kg (${w.date})` : 'Kilo kaydı yok.',
      todayWorkouts.length
        ? `Bugünün antrenmanları (kimlik:tür): ${todayWorkouts.map((x) => `${x.id}:${x.type}${x.done ? ' (yapıldı)' : ''}`).join(', ')}`
        : 'Bugüne antrenman planı yok.',
    ].join('\n');
  }, [store]);
  /** `override` seçenek düğmesinden gelir; o zaman taslak yerinde kalır. */
  const send = async (override?: string) => {
    const text = (override ?? draft).trim();
    if (!text || busy) return;
    const lowered = lower(text);
    const wantsReport = REPORT_WORDS.some((w) => hasWord(lowered, w));
    const next: MiniMessage[] = [...messages, { role: 'user', text, local: wantsReport || undefined }];
    setMessages(next);
    if (override === undefined) setDraft('');
    // "Rapor" isteği modele gitmez: sayılar doğrudan kayıtlardan gelir —
    // anında, ücretsiz ve uydurma riski yok. İki mesaj da yalnızca arayüzde kalır.
    if (wantsReport) {
      setMessages([...next, { role: 'assistant', text: buildDayReport(store), local: true }]);
      return;
    }
    // "150 g tavuk, 1 yumurta" gibi düz besin kaydı modele gitmez: havuzdan
    // hesaplanır, rıza gerekmez. Eşleşmezse akış aşağıda modele devam eder.
    const local = localFoodLog(text, new Date());
    if (local) {
      const logged = runActions(
        local.foods.map((food) => ({ kind: 'food.add', args: { meal: local.meal, ...food } }))
      );
      if (logged.length) {
        setMessages([...next, { role: 'assistant', text: `✓ ${logged.join(' · ')}`, local: true }]);
        return;
      }
    }
    // Mini yanıtı için veri Anthropic'e gider: önce açık rıza. Rıza yoksa hiçbir şey gönderilmez.
    const consented = await ensureAiConsent(store.settings.aiConsent, () =>
      store.updateSettings({ aiConsent: true })
    );
    if (!consented) {
      setMessages([...next, { role: 'assistant', text: t('aiConsent.declined'), local: true }]);
      return;
    }
    setBusy(true);
    try {
      // Karşılama mesajı arayüze ait, sohbetin parçası değil: modele
      // gönderilirse ilk mesaj asistandan olur ve istek reddedilir.
      const forModel = next
        // Karşılama ve gün raporu arayüze ait; modele gitmez.
        .filter((x) => x.text !== greeting() && !x.local)
        .map(({ role, text }) => ({ role, text }));
      const res = await miniProvider.ask(forModel, buildContext());
      // Model yanlış aracı seçebiliyor (yemek için antrenman eklemek gibi).
      // Kullanıcının mesajıyla uyuşmayan eylem hiç çalıştırılmaz.
      const allowed = (res.actions ?? []).filter((a) => intentAllows(a.kind, text, a.args.meal));
      const blocked = (res.actions?.length ?? 0) - allowed.length;
      const didText = allowed.length ? runActions(allowed) : [];
      // Bilgi notları (NOTE_MARK ile işaretli) onay satırına karışmaz, ayrı yazılır.
      const oks = didText.filter((x) => !x.startsWith(NOTE_MARK));
      const notes = didText.filter((x) => x.startsWith(NOTE_MARK)).map((x) => x.slice(NOTE_MARK.length));
      const suffix =
        (oks.length ? `\n\n✓ ${oks.join(' · ')}` : '') + (notes.length ? `\n\n${notes.join('\n')}` : '');
      const refusal =
        blocked > 0 && didText.length === 0
          ? t('mini.refusal')
          : '';
      // Seçenekler iki yoldan gelebilir: `ask_choice` aracı ya da metnin
      // sonundaki {{A|B|C}} işareti — araç sunucuda yokken de çalışsın diye.
      const inline = splitInlineChoices(res.text);
      const ask = readChoice(res.actions?.find((a) => a.kind === 'ask.choice'));
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          // Engellenen eylemin "Tamamdır" metni yalan olur; yerine dürüst cevap.
          text: (refusal || inline.text || ask?.question || t('mini.okay')) + suffix,
          at: Date.now(),
          choices: ask?.options ?? inline.options,
        },
      ]);
    } catch (e) {
      // Hata uydurma cevapla örtülmez: ne olduğunu açıkça söylüyoruz.
      const status = e instanceof MiniError ? e.status : 'error';
      if (status === 'not_configured') {
        // Sunucu tarafı henüz kurulmamış — yer tutucu en azından isteği anlar.
        const fb = await miniFallback.ask(next).catch(() => null);
        setMessages((m) => [
          ...m,
          {
            role: 'assistant',
            text: fb?.text ?? t('mini.err.notConnected'),
          },
        ]);
      } else {
        setMessages((m) => [
          ...m,
          {
            role: 'assistant',
            text:
              status === 'rate_limited'
                ? t('mini.err.rateLimited')
                : status === 'offline'
                ? t('mini.err.offline')
                : t('mini.err.generic'),
          },
        ]);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible animationType="slide" transparent onRequestClose={close}>
      <View style={s.bg}>
        <View style={[s.sheet, { paddingBottom: pad }]}>
          {/* İçeriğin ALTINDA duruyor: boşluğa dokunulunca klavyeyi kapatır */}
          <DismissBackdrop />

          <Row style={{ alignItems: 'center' }}>
            <Text style={s.title}>Mini</Text>
            <View style={{ flex: 1 }} />
            <Pressable
              onPress={close}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('mini.a11y.close')}
            >
              <Text style={s.close}>{t('common.close')}</Text>
            </Pressable>
          </Row>

          <KeyboardScroll
            ref={listRef}
            // Alt boşluğu sayfanın kendisi (`pad`) veriyor; ikinci kez vermeyelim
            padKeyboard={false}
            style={s.list}
            contentContainerStyle={{ paddingVertical: 12, gap: 10 }}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => listRef.current?.scrollTo({ y: 99999, animated: true })}
          >
            {messages.map((m, i) => (
              <View
                // Mesajlar yalnızca sona eklendiği için sıra numarası kararlı bir anahtar
                key={i}
                accessible
                accessibilityLabel={`${m.role === 'user' ? t('mini.a11y.you') : 'Mini'}: ${m.text}`}
                style={[s.msg, m.role === 'user' ? s.msgMine : s.msgTheirs]}
              >
                <Text style={m.role === 'user' ? s.msgMineText : s.msgText}>{m.text}</Text>
                {/* Seçenekler yalnızca son mesajda durur; eskiden kalan düğmeler kafa karıştırır. */}
                {m.choices && i === messages.length - 1 && !busy ? (
                  <View style={s.choices}>
                    {m.choices.map((c) => (
                      <Pressable
                        key={c}
                        onPress={() => send(c)}
                        accessibilityRole="button"
                        accessibilityLabel={c}
                        style={({ pressed }) => [s.choice, pressed && { opacity: 0.7 }]}
                      >
                        <Text style={s.choiceText}>{c}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>
            ))}
            {busy ? (
              <View style={[s.msg, s.msgTheirs]} accessible accessibilityLabel={t('mini.a11y.typing')}>
                <Text style={s.msgText}>…</Text>
              </View>
            ) : null}
          </KeyboardScroll>

          <Row style={{ alignItems: 'flex-end' }}>
            <Field
              label={t('mini.input.label')}
              value={draft}
              onChangeText={setDraft}
              placeholder={t('mini.input.placeholder')}
              returnKeyType="send"
              onSubmitEditing={() => send()}
              accessibilityLabel={t('mini.input.a11y')}
            />
            <Button title={t('mini.send')} onPress={() => send()} disabled={!draft.trim() || busy} />
          </Row>
        </View>
      </View>
    </Modal>
  );
}

const s = themedStyles((colors) => ({
  ball: {
    position: 'absolute',
    width: BALL,
    height: BALL,
    borderRadius: BALL / 2,
    backgroundColor: colors.accentDeep,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    ...colors.shadow,
  },
  /** Yüz: gözler, ağız ve yanaklar. Çizgiler topun üstünde açık renkle çiziliyor. */
  face: { alignItems: 'center', justifyContent: 'center' },
  eyes: { flexDirection: 'row', gap: 6 },
  eyeBox: { width: 18, height: 20, alignItems: 'center', justifyContent: 'center' },
  eye: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 10,
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pupil: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.ink },
  /** Göz parlaması: bebeğin üst sağında küçük bir nokta, gözü canlı gösterir. */
  shine: {
    position: 'absolute',
    top: 1.5,
    right: 1.5,
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.paper,
  },
  /** Kapalı göz: ince, yuvarlak uçlu çizgi. */
  lidLine: { width: 14, height: 2.5, borderRadius: 2, backgroundColor: colors.onAccent },
  mouthBox: { width: 10, height: 6, marginTop: 3, alignItems: 'center', justifyContent: 'center' },
  /** Gülümseyen ağız: yalnızca alt kenarı çizilen yay. */
  smile: {
    position: 'absolute',
    top: 0,
    width: 10,
    height: 5,
    borderBottomWidth: 2.5,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    borderColor: colors.onAccent,
  },
  /** Uykudaki ağız: düz çizgi. */
  flat: { width: 8, height: 2.5, borderRadius: 2, backgroundColor: colors.onAccent },
  /** Horlarken açılan küçük yuvarlak ağız. */
  snoreMouth: {
    position: 'absolute',
    width: 6,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.onAccent,
  },
  /** Uykudaki "zzz": topun üst sağından yukarı süzülür. */
  zzz: {
    position: 'absolute',
    top: -30,
    right: -8,
    width: 34,
    height: 30,
  },
  zLetter: { position: 'absolute', color: colors.accent, fontWeight: '900' },
  /** Pizza yörüngesi topun tepesinde, ortalı. */
  orbit: {
    position: 'absolute',
    top: -24,
    left: 0,
    right: 0,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slice: { position: 'absolute', fontSize: 13 },
  /** Yanaklar gözlerin alt dış kenarında, yarı saydam bir vurgu. */
  cheeks: {
    position: 'absolute',
    top: 15,
    width: 54,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cheek: { width: 8, height: 6, borderRadius: 4, backgroundColor: colors.accent, opacity: 0.55 },
  /** Mide bulantısında topu kaplayan yeşil katman. */
  queasy: {
    position: 'absolute',
    top: -1,
    left: -1,
    width: BALL,
    height: BALL,
    borderRadius: BALL / 2,
    backgroundColor: colors.good,
  },
  /**
   * Ağzı kapatan el. Yüz kutusunun altına oturur (gözler 20 + boşluk 3 +
   * ağız 6); topun açık tonunda, çizgili parmaklarla.
   */

  /**
   * Perde rengi: uygulamanın bütün alt sayfalarında aynı değer kullanılıyor
   * (WorkoutSheet, WaterScreen, DietEditor…). Perde iki temada da koyu olmalı
   * — açık temada açık bir perde arkadaki ekranı ayırmıyor. `theme.ts` başka
   * ajanın dosyası olduğu için belirteç ekleyemedim; ev kalıbını izliyorum.
   */
  bg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 16,
    maxHeight: '86%',
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  title: { color: colors.text, fontSize: 18, fontWeight: '800' },
  close: { color: colors.accent, fontSize: 14, fontWeight: '700' },

  list: { maxHeight: 360, marginTop: 6 },
  msg: {
    maxWidth: '86%',
    paddingVertical: 10,
    paddingHorizontal: 13,
    borderRadius: radius.md,
  },
  /** Kullanıcının mesajı sağda ve vurgulu, Mini'nin solda ve sakin. */
  msgMine: { alignSelf: 'flex-end', backgroundColor: colors.accentDeep },
  msgTheirs: { alignSelf: 'flex-start', backgroundColor: colors.cardAlt },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  choice: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  choiceText: { color: colors.accent, fontSize: 13.5, fontWeight: '700' },
  msgMineText: { color: colors.onAccent, fontSize: 14.5, lineHeight: 21 },
  msgText: { color: colors.text, fontSize: 14.5, lineHeight: 21 },
}));

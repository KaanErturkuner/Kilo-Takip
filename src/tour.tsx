import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Platform,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from './i18n';
import { useStore } from './store';
import { radius } from './theme';
import { themedStyles } from './themeContext';
import { todayKey } from './utils';

/**
 * Uygulama içi tanıtım; anlatıcı Mini. Ekrandaki gerçek öğe aydınlatılır,
 * Mini konuşma balonuyla "bu ne işe yarar, nasıl kullanılır" anlatır.
 *
 * İki tür adım var:
 *  - Anlatım: ekranın herhangi bir yerine dokununca sonraki adıma geçilir.
 *  - Uygulama (`action`): aydınlık alan dokunmaya açıktır, kullanıcı işi
 *    gerçekten yapar (su ekler, siler, besin ekler, program kurar). Kayıtlar
 *    değişince tur kendiliğinden ilerler. İstemeyen "Bu adımı geç" der.
 *
 * Hedefler `useTourTarget` ile (ya da `MosaicTile`'ın `tourId`'si ile)
 * kendilerini kaydeder; adım gelince konumları ölçülüp aydınlatılır.
 */

/** Uygulama adımında izlenen kayıt ve beklenen değişim. */
type Watch = 'water' | 'diet' | 'program' | 'workouts';

export type TourStep = {
  /** Aydınlatılacak öğenin kimliği; boşsa yalnızca Mini konuşur. */
  id?: string;
  /** Adımdan önce geçilecek sekme. */
  tab?: string;
  /** Sekme çubuğu gibi sabit öğeler — kaydırmaya çalışılmaz. */
  fixed?: boolean;
  /**
   * Balon metinleri çeviri ANAHTARI olarak durur; metin render anında
   * `t()` ile alınır. Liste modül düzeyinde olduğu için dil değişince
   * metnin kendisi saklanmış olsaydı eski dilde kalırdı.
   */
  titleKey: string;
  textKey: string;
  /** Kullanıcıdan gerçek bir iş bekleyen adım. */
  action?: { watch: Watch; dir: 'up' | 'down' | 'change' };
};

export const TOUR_STEPS: TourStep[] = [
  {
    titleKey: 'mini.tour.welcome.title',
    textKey: 'mini.tour.welcome.text',
  },
  {
    id: 'tab.home',
    fixed: true,
    tab: 'home',
    titleKey: 'mini.tour.home.title',
    textKey: 'mini.tour.home.text',
  },
  {
    id: 'home.weight',
    tab: 'home',
    titleKey: 'mini.tour.weight.title',
    textKey: 'mini.tour.weight.text',
  },
  {
    id: 'home.tiles',
    tab: 'home',
    titleKey: 'mini.tour.tiles.title',
    textKey: 'mini.tour.tiles.text',
  },
  {
    id: 'water.add',
    tab: 'water',
    titleKey: 'mini.tour.waterAdd.title',
    textKey: 'mini.tour.waterAdd.text',
    action: { watch: 'water', dir: 'up' },
  },
  {
    id: 'water.undo',
    tab: 'water',
    titleKey: 'mini.tour.waterUndo.title',
    textKey: 'mini.tour.waterUndo.text',
    action: { watch: 'water', dir: 'down' },
  },
  {
    id: 'diet.meals',
    tab: 'diet',
    titleKey: 'mini.tour.dietMeals.title',
    textKey: 'mini.tour.dietMeals.text',
    action: { watch: 'diet', dir: 'change' },
  },
  {
    id: 'sport.program',
    tab: 'sport',
    titleKey: 'mini.tour.sportProgram.title',
    textKey: 'mini.tour.sportProgram.text',
    action: { watch: 'program', dir: 'change' },
  },
  {
    id: 'tab.sport',
    fixed: true,
    tab: 'sport',
    titleKey: 'mini.tour.sport.title',
    textKey: 'mini.tour.sport.text',
  },
  {
    id: 'tab.diet',
    fixed: true,
    tab: 'diet',
    titleKey: 'mini.tour.diet.title',
    textKey: 'mini.tour.diet.text',
  },
  {
    id: 'tab.menu',
    fixed: true,
    tab: 'menu',
    titleKey: 'mini.tour.menu.title',
    textKey: 'mini.tour.menu.text',
  },
  {
    tab: 'home',
    titleKey: 'mini.tour.end.title',
    textKey: 'mini.tour.end.text',
  },
];

type Rect = { x: number; y: number; w: number; h: number };

/** Ölçülebilir görünüm — RN sürümleri arasında ref tipi değiştiği için kendi tipimiz. */
type Measurable = {
  measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void;
};

type Ctx = {
  active: boolean;
  index: number;
  start: () => void;
  stop: () => void;
  register: (id: string, node: Measurable | null) => void;
  /** Açık ekranın kaydırıcısı — hedef görünür alanın dışındaysa kullanılır. */
  registerScroller: (fn: ((deltaY: number) => void) | null) => void;
};

const TourCtx = createContext<Ctx>({
  active: false,
  index: 0,
  start: () => {},
  stop: () => {},
  register: () => {},
  registerScroller: () => {},
});

export function useTour() {
  return useContext(TourCtx);
}

/** Ekranın kaydırıcısını tanıtıma bildirir; hedef aşağıda kalırsa oraya kaydırılır. */
export function useTourScroller(fn: (deltaY: number) => void) {
  const { registerScroller } = useContext(TourCtx);
  useEffect(() => {
    registerScroller(fn);
    return () => registerScroller(null);
  }, [fn, registerScroller]);
}

/**
 * Tanıtımda gösterilecek öğeyi kaydeder.
 *   const target = useTourTarget('home.weight');
 *   <View {...target}>…</View>
 */
export function useTourTarget(id: string) {
  const { register } = useContext(TourCtx);
  // RN'in ref tipi sürümden sürüme değiştiği için gevşek bırakıp kendi tipimize çeviriyoruz
  const ref = useCallback(
    (node: unknown) => register(id, (node as Measurable | null) ?? null),
    [id, register]
  );
  // Android ölçüm için görünümün sadeleştirilmemesini ister; web bu özelliği tanımıyor
  return Platform.OS === 'android' ? ({ ref, collapsable: false } as const) : ({ ref } as const);
}

/** İzlenen kayıtların karşılaştırılabilir hâli. */
function useWatchValues(): Record<Watch, string | number> {
  const { water, dietLogs, plan, workouts } = useStore();
  const today = todayKey();
  return useMemo(
    () => ({
      water: water.length,
      diet: JSON.stringify(dietLogs.find((d) => d.date === today) ?? null),
      program: JSON.stringify(plan?.program ?? null),
      workouts: workouts.length,
    }),
    [water, dietLogs, plan?.program, workouts, today]
  );
}

export function TourProvider({
  children,
  onNavigate,
  onFinish,
  avatar,
}: {
  children: React.ReactNode;
  /** Adımın sekmesine geçmek için. */
  onNavigate: (tab: string) => void;
  /** Tur bittiğinde ya da atlandığında çağrılır. */
  onFinish: () => void;
  /** Anlatıcı: konuşma balonunun yanında duran Mini. */
  avatar?: React.ReactNode;
}) {
  const [active, setActive] = useState(false);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  /** Uygulama adımı bitti: Mini kısa bir "aferin" der, sonra ilerler. */
  const [cheer, setCheer] = useState(false);
  const nodes = useRef(new Map<string, Measurable>());
  const scroller = useRef<((deltaY: number) => void) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const watched = useWatchValues();
  /** Uygulama adımı başladığında izlenen kaydın değeri. */
  const [baseline, setBaseline] = useState<string | number | null>(null);

  const registerScroller = useCallback((fn: ((deltaY: number) => void) | null) => {
    scroller.current = fn;
  }, []);

  const register = useCallback((id: string, node: Measurable | null) => {
    if (node) nodes.current.set(id, node);
    else nodes.current.delete(id);
  }, []);

  const step = TOUR_STEPS[index];

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  /** Hedefi ölçer; henüz çizilmemişse kısa aralıklarla tekrar dener. */
  const measure = useCallback((id: string, attempt = 0, fixed = false) => {
    const node = nodes.current.get(id);
    if (!node) {
      if (attempt < 15) timer.current = setTimeout(() => measure(id, attempt + 1, fixed), 120);
      else setRect(null);
      return;
    }
    node.measureInWindow((x: number, y: number, w: number, h: number) => {
      if (w === 0 && h === 0) {
        if (attempt < 15) timer.current = setTimeout(() => measure(id, attempt + 1, fixed), 120);
        return;
      }

      // Hedef görünür alanın dışındaysa önce oraya kaydır, sonra tekrar ölç
      const screen = Dimensions.get('window');
      const top = 80;
      const bottom = screen.height - 110;
      if (!fixed && (y < top || y + h > bottom) && scroller.current && attempt < 4) {
        const delta = y < top ? y - top - 16 : y + h - bottom + 16;
        scroller.current(delta);
        timer.current = setTimeout(() => measure(id, attempt + 1, fixed), 300);
        return;
      }

      setRect({ x, y, w, h });
    });
  }, []);

  const stop = useCallback(() => {
    clearTimer();
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    setActive(false);
    setRect(null);
    setCheer(false);
    onFinish();
  }, [onFinish]);

  const next = useCallback(() => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    setCheer(false);
    if (index >= TOUR_STEPS.length - 1) stop();
    else setIndex((i) => i + 1);
  }, [index, stop]);

  // Adım değişince: sekmeye geç, hedefi ölç, uygulama adımıysa başlangıç değerini al.
  useEffect(() => {
    if (!active || !step) return;
    clearTimer();
    setRect(null);
    setBaseline(step.action ? watched[step.action.watch] : null);
    if (step.tab) onNavigate(step.tab);
    if (!step.id) return;
    // Sekme değişimi ve çizim bitsin diye küçük bir gecikme
    timer.current = setTimeout(() => measure(step.id!, 0, step.fixed), 160);
    return clearTimer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, index]);

  // Uygulama adımı: izlenen kayıt beklenen yönde değişince Mini sevinir ve ilerler.
  useEffect(() => {
    if (!active || !step?.action || baseline == null || cheer) return;
    const now = watched[step.action.watch];
    const { dir } = step.action;
    const ok =
      dir === 'change'
        ? now !== baseline
        : typeof now === 'number' && typeof baseline === 'number'
        ? dir === 'up'
          ? now > baseline
          : now < baseline
        : false;
    if (!ok) return;
    // Bir tur ertelenir: efekt içinde senkron state güncellemesi yapılmasın.
    const t = setTimeout(() => {
      setCheer(true);
      advanceTimer.current = setTimeout(next, 1400);
    }, 0);
    return () => clearTimeout(t);
  }, [active, step, baseline, watched, cheer, next]);

  // Pencere açılıp kapanınca (ör. öğün penceresi) hedef yer değiştirmiş olabilir: yeniden ölç.
  useEffect(() => {
    if (!active || !step?.id || !step.action) return;
    const t = setTimeout(() => measure(step.id!, 0, step.fixed), 250);
    return () => clearTimeout(t);
  }, [active, step, watched, measure]);

  useEffect(
    () => () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
    },
    []
  );

  const start = useCallback(() => {
    setIndex(0);
    setRect(null);
    setCheer(false);
    setActive(true);
  }, []);

  const value = useMemo<Ctx>(
    () => ({ active, index, start, stop, register, registerScroller }),
    [active, index, start, stop, register, registerScroller]
  );

  return (
    <TourCtx.Provider value={value}>
      {children}
      {active && step ? (
        <Overlay
          step={step}
          rect={rect}
          index={index}
          total={TOUR_STEPS.length}
          cheer={cheer}
          avatar={avatar}
          onNext={next}
          onSkip={stop}
          onBack={() => setIndex((i) => Math.max(0, i - 1))}
        />
      ) : null}
    </TourCtx.Provider>
  );
}

const PAD = 6;

function Overlay({
  step,
  rect,
  index,
  total,
  cheer,
  avatar,
  onNext,
  onSkip,
  onBack,
}: {
  step: TourStep;
  rect: Rect | null;
  index: number;
  total: number;
  cheer: boolean;
  avatar?: React.ReactNode;
  onNext: () => void;
  onSkip: () => void;
  onBack: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const doing = Boolean(step.action) && !cheer;

  // Balon her adımda hafifçe büyüyerek belirir: Mini yeni bir şey söylüyor.
  const pop = useMemo(() => new Animated.Value(0), []);
  useEffect(() => {
    pop.setValue(0);
    Animated.timing(pop, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.back(1.6)),
      useNativeDriver: true,
    }).start();
  }, [pop, index, cheer]);

  /*
   * Mini ve balonu hedefi kapatmayan yarıya yerleşir: hedef aşağıdaysa üstte,
   * yukarıdaysa altta (sekme çubuğunun üstünde).
   */
  const targetLow = rect ? rect.y + rect.h / 2 > height / 2 : false;
  const atTop = targetLow;
  const dock = atTop
    ? { top: insets.top + 12 }
    : { bottom: Math.max(insets.bottom, 10) + 70 };

  /**
   * Karartma parçası. Dokunuşu her zaman yakalar (arkadaki ekrana geçmez);
   * anlatım adımında bırakınca ilerletir, uygulama adımında hiçbir şey yapmaz.
   */
  const dim = (key: string, style: object) => (
    <View
      key={key}
      style={[s.dim, style]}
      onStartShouldSetResponder={() => true}
      onResponderRelease={doing ? undefined : onNext}
    />
  );

  const avatarEl = <View style={s.avatarRow}>{avatar}</View>;

  return (
    <View style={s.overlay} pointerEvents="box-none">
      {/* Karartma: hedefin dört yanı ayrı ayrı — hedef aydınlık kalır */}
      {rect ? (
        <>
          {dim('t', { left: 0, right: 0, top: 0, height: Math.max(0, rect.y - PAD) })}
          {dim('b', { left: 0, right: 0, top: rect.y + rect.h + PAD, bottom: 0 })}
          {dim('l', {
            left: 0,
            width: Math.max(0, rect.x - PAD),
            top: rect.y - PAD,
            height: rect.h + PAD * 2,
          })}
          {dim('r', {
            left: rect.x + rect.w + PAD,
            right: 0,
            top: rect.y - PAD,
            height: rect.h + PAD * 2,
          })}
          {/* Anlatım adımında aydınlık alana dokunmak da ilerletir; uygulamada alan serbest */}
          {doing ? null : (
            <Pressable
              onPress={onNext}
              accessible={false}
              style={{
                position: 'absolute',
                left: rect.x - PAD,
                top: rect.y - PAD,
                width: rect.w + PAD * 2,
                height: rect.h + PAD * 2,
              }}
            />
          )}
          <View
            pointerEvents="none"
            style={[
              s.ring,
              doing && s.ringAction,
              {
                left: rect.x - PAD,
                top: rect.y - PAD,
                width: rect.w + PAD * 2,
                height: rect.h + PAD * 2,
              },
            ]}
          />
        </>
      ) : (
        dim('all', { left: 0, right: 0, top: 0, bottom: 0 })
      )}

      {/* Mini ve konuşma balonu: Mini balonun ekrana yakın ucunda durur */}
      <View style={[s.dock, dock, { width: Math.min(width - 24, 440) }]} pointerEvents="box-none">
        {atTop ? avatarEl : null}
        <Animated.View
          style={[
            s.bubble,
            {
              opacity: pop,
              transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }],
            },
          ]}
        >
          <Pressable onPress={doing ? undefined : onNext} accessibilityRole="text">
            <Text style={s.counter}>
              {index + 1} / {total}
            </Text>
            <Text style={s.title}>{cheer ? t('mini.tour.cheerTitle') : t(step.titleKey)}</Text>
            <Text style={s.text}>{cheer ? t('mini.tour.cheerText') : t(step.textKey)}</Text>
          </Pressable>

          <View style={s.actions}>
            <Pressable onPress={onSkip} hitSlop={8} accessibilityRole="button">
              <Text style={s.skip}>{t('mini.tour.close')}</Text>
            </Pressable>
            <View style={{ flex: 1 }} />
            {index > 0 && !cheer ? (
              <Pressable onPress={onBack} hitSlop={8} style={{ marginRight: 16 }} accessibilityRole="button">
                <Text style={s.back}>{t('common.back')}</Text>
              </Pressable>
            ) : null}
            {doing ? (
              <Pressable onPress={onNext} hitSlop={8} accessibilityRole="button">
                <Text style={s.back}>{t('mini.tour.skipStep')}</Text>
              </Pressable>
            ) : (
              <Text style={s.tapHint}>
                {index >= total - 1 ? t('mini.tour.tapFinish') : t('mini.tour.tapNext')}
              </Text>
            )}
          </View>
          {/* Balonun Mini'ye bakan kuyruğu */}
          <View style={[s.tail, atTop ? s.tailUp : s.tailDown]} />
        </Animated.View>
        {atTop ? null : avatarEl}
      </View>
    </View>
  );
}

const s = themedStyles((colors) => ({
  overlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  dim: { position: 'absolute', backgroundColor: 'rgba(3,7,16,0.78)' },
  ring: {
    position: 'absolute',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  ringAction: { borderWidth: 3, borderStyle: 'dashed', borderColor: colors.warn },
  dock: { position: 'absolute', alignSelf: 'center', left: 12, alignItems: 'flex-end' },
  bubble: {
    alignSelf: 'stretch',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    ...colors.shadow,
  },
  tail: {
    position: 'absolute',
    right: 30,
    width: 16,
    height: 16,
    backgroundColor: colors.card,
    borderColor: colors.border,
    transform: [{ rotate: '45deg' }],
  },
  tailDown: { bottom: -8, borderRightWidth: 1, borderBottomWidth: 1 },
  tailUp: { top: -8, borderLeftWidth: 1, borderTopWidth: 1 },
  avatarRow: { marginVertical: 10, marginRight: 8 },
  counter: { color: colors.accent, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  title: { color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 6 },
  text: { color: colors.textDim, fontSize: 14, lineHeight: 21, marginTop: 8 },
  actions: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  skip: { color: colors.textFaint, fontSize: 13, fontWeight: '600' },
  back: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  tapHint: { color: colors.textFaint, fontSize: 12, fontWeight: '600' },
}));

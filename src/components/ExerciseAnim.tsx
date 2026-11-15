/**
 * Hareket animasyonları — çöp adam çizgi çizimi.
 *
 * Havuzdaki her harekete ayrı animasyon çizmek anlamsız olurdu;
 * bunun yerine animasyon kalıpları var ve her hareket `(pattern, muscle)`
 * ikilisinden (gerekirse `id` istisnasından) bir kalıba eşleniyor. Kardiyo
 * hareketlerinde animasyon gösterilmez — `animFor` onlar için `null` döner.
 *
 * Çizim Icons.tsx ile aynı dili konuşur: yalnızca `stroke`, dolgu yok,
 * yuvarlak uç ve köşe. Her kalıp iki duruştan (`a` → döngünün iki ucu,
 * `b` → ortası) oluşur; uzuv koordinatları tek bir 0→1 döngü değerinden
 * `interpolate` ile türetilir.
 *
 * Üç şey kalıptan bağımsız, merkezden gelir:
 * 1. Gövde (`neck`→`hip`) her kalıpta kalın ve yuvarlak uçlu çizilir.
 * 2. Eldeki yük, hareketin `equipment` alanına göre plaka / bant / kablo /
 *    makine yığını olarak çizilir — kalıp yalnızca yükün yerini söyler.
 * 3. Kol, kullanılmadığı kalıplarda da gövdeden hafif açıyla sarkar.
 */

import React, { useEffect, useMemo } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import {
  Equipment,
  ExerciseDef,
  exerciseByName,
  exerciseName,
  exerciseNote,
  EXERCISES,
  MUSCLE_LABELS,
} from '../exercises';
import { hasKey, t } from '../i18n';
import { colors, themedStyles } from '../themeContext';

/* ------------------------------------------------------------------ */
/* Çizim altyapısı                                                     */
/* ------------------------------------------------------------------ */

// SVG özellikleri native driver'ı desteklemediği için animasyonlu SVG
// bileşenleri gerekiyor; sürücü ayarı `useLoop` içinde (useNativeDriver: false).
const AnimatedLine = Animated.createAnimatedComponent(Line) as unknown as React.ComponentType<any>;
const AnimatedCircle = Animated.createAnimatedComponent(
  Circle
) as unknown as React.ComponentType<any>;

/** Icons.tsx ile aynı çizgi dili. */
const strokeOf = (color: string, width = 2.1) => ({
  stroke: color,
  strokeWidth: width,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none',
});

/** Uzuv kalınlığı. */
const LIMB_W = 2.1;
/** Gövde kalınlığı — uzuvdan belirgin kalın, yuvarlak uçlu olduğu için silindir görünür. */
const TORSO_W = 6.8;

type Pt = [number, number];
/** Eklem adı → 100×100 tuvaldeki konum. */
type Pose = Record<string, Pt>;
/** İki eklemi birleştiren çizgi. */
type Bone = [string, string];

/**
 * Elde/omuzda/ayakta tutulan yük. Kalıp yalnızca yükün hangi eklemde
 * durduğunu ve ne kadar uzun olduğunu söyler; nasıl çizileceğini
 * hareketin `equipment` alanı belirler (bkz. `loadStyleFor`).
 */
type Load = {
  at: string;
  /** Çubuğun yarı uzunluğu. */
  half: number;
  /** Çubuk yatay mı — varsayılan dikey (örn. yandan görünen bench barı). */
  horizontal?: boolean;
  /** Halter uzun çubuk + büyük plaka, dambıl kısa çubuk + küçük plaka. */
  kind?: 'barbell' | 'dumbbell';
  /** Plaka yarıçapı — verilmezse `kind`'dan türetilir. */
  plate?: number;
  /** Bu yükün bant/kablo çıpası; verilmezse `Spec.anchor` kullanılır. */
  anchor?: Pt;
};

type Spec = {
  /** Hareketin yönünü anlatan kısa Türkçe etiket — liste ve başlık için. */
  label: string;
  /** Hazırlık: duruş, tutuş, ayak ve sırt pozisyonu. */
  setup: string[];
  /** Yapılış: hangi eklem ne yapar, nefes nerede. */
  move: string[];
  /** Sık yapılan hata ve dikkat edilecek nokta. */
  care: string[];
  /** Tek döngünün süresi (ms) — 5 saniyeyi aşmaz. */
  duration: number;
  /** Döngünün iki ucundaki duruş. */
  a: Pose;
  /** Döngünün ortasındaki duruş. */
  b: Pose;
  /** Baş dairesi. */
  head: { at: string; r: number };
  bones: Bone[];
  /** Çalışan kasın üzerinden geçen çizgiler — vurgu rengiyle çizilir. */
  accent?: Bone[];
  /** Sabit donanım: sehpa, bar, zemin. */
  rig?: [Pt, Pt][];
  loads?: Load[];
  /** Bant/kablo/makine yığınının bağlandığı sabit nokta. */
  anchor?: Pt;
};

/** `b` duruşu her zaman `a`'nın üstüne yazılır; böylece iki duruş aynı eklemleri taşır. */
function cycle(a: Pose, diff: Pose): { a: Pose; b: Pose } {
  return { a, b: { ...a, ...diff } };
}

/**
 * Gövdeden hafif açıyla sarkan doğal kol. Kol çalışmayan kalıplarda
 * (baldır, karın, kalça) çöp adamın kolsuz kalmaması için kullanılır.
 * `dir` kolun hangi yana açıldığını, `drop` uzunluğunu belirler.
 */
function arm(
  shoulder: Pt,
  opts?: { dir?: number; drop?: number; suffix?: string; lean?: number }
): Pose {
  const dir = opts?.dir ?? 1;
  const drop = opts?.drop ?? 26;
  const lean = opts?.lean ?? 1;
  const sfx = opts?.suffix ?? '';
  const [sx, sy] = shoulder;
  return {
    [`shoulder${sfx}`]: shoulder,
    [`elbow${sfx}`]: [sx + 2.6 * dir * lean, sy + drop * 0.52],
    [`hand${sfx}`]: [sx + 4.6 * dir * lean, sy + drop],
  };
}

/** `arm` ile üretilen kolun kemikleri. */
function armBones(suffix = ''): Bone[] {
  return [
    [`shoulder${suffix}`, `elbow${suffix}`],
    [`elbow${suffix}`, `hand${suffix}`],
  ];
}

// Sinüs biçimli gidiş-dönüş: döngü başı ve sonu aynı duruş olduğu için
// tekrar kesintisiz görünür, dönüş noktalarında sert kırılma olmaz.
const STOPS = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1];
const WEIGHTS = STOPS.map((s) => (1 - Math.cos(2 * Math.PI * s)) / 2);

/** 0→1 döngü değerini iki duruş arasındaki bir koordinata çevirir. */
function lerp(
  t: Animated.Value,
  from: number,
  to: number,
  offset = 0
): Animated.AnimatedInterpolation<number> {
  return t.interpolate({
    inputRange: STOPS,
    outputRange: WEIGHTS.map((w) => offset + from + (to - from) * w),
  });
}

/** Tek bir 0→1 değerini kesintisiz döndürür. */
function useLoop(duration: number): Animated.Value {
  const value = useMemo(() => new Animated.Value(0), []);
  useEffect(() => {
    // SVG özellikleri (x1, cy, …) native driver'ı desteklemez → zorunlu olarak false.
    const loop = Animated.loop(
      Animated.timing(value, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver: false,
      })
    );
    loop.start();
    return () => {
      loop.stop();
      value.setValue(0);
    };
  }, [value, duration]);
  return value;
}

/* ------------------------------------------------------------------ */
/* Animasyon kalıpları                                                 */
/* ------------------------------------------------------------------ */

export type AnimKey =
  // İtiş
  | 'benchPress'
  | 'overheadPress'
  | 'pushup'
  | 'dip'
  | 'chestFly'
  // Çekiş
  | 'row'
  | 'pulldown'
  | 'uprightRow'
  | 'facePull'
  | 'straightArm'
  | 'shrug'
  // Omuz izolasyonu
  | 'lateralRaise'
  | 'frontRaise'
  // Biceps ve önkol
  | 'curl'
  | 'preacherCurl'
  | 'hammerCurl'
  | 'inclineCurl'
  | 'concentrationCurl'
  | 'wristCurl'
  // Triceps
  | 'tricepsPush'
  | 'overheadExt'
  | 'skullCrusher'
  | 'tricepsKickback'
  // Bacak
  | 'squat'
  | 'hinge'
  | 'lunge'
  | 'legExt'
  | 'legCurl'
  | 'legCurlSeated'
  | 'nordic'
  // Kalça
  | 'hipThrust'
  | 'kickback'
  | 'abduction'
  // Baldır
  | 'calfRaise'
  | 'calfSeated'
  | 'calfLegPress'
  | 'calfSingle'
  // Karın / core
  | 'crunch'
  | 'legRaise'
  | 'hangingRaise'
  | 'twist'
  | 'abWheel'
  | 'hollow'
  | 'plank'
  | 'sidePlank'
  // Taşıma
  | 'carry';

const SPECS: Record<AnimKey, Spec> = {
  /* --- İtiş ------------------------------------------------------- */

  benchPress: {
    label: 'Bar göğse iner, kollar yukarı doğru uzanır',
    setup: [
      'Sehpada sırtüstü yat, kürekleri sık ve göğsü hafif yukarı tut.',
      'Tutuş omuzdan biraz geniş; bilek dirseğin tam üstünde kalsın.',
      'Ayaklar yere tam bassın, kalça sehpaya yapışık.',
    ],
    move: [
      'Nefes alarak barı göğsün alt ucuna kontrollü indir.',
      'Ayakla yeri iterek yukarı bas, çıkışta nefesi ver.',
      'Dirsekler gövdeyle 45–75° arasında kalsın, tam yana açılmasın.',
    ],
    care: [
      'Barı boyna indirme — omuz eklemi sıkışır.',
      'Göğüsten sektirmek ve kalçayı kaldırmak yükü sahte hafifletir.',
    ],
    duration: 2600,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [25, 56],
        neck: [34, 60],
        hip: [58, 64],
        knee: [72, 72],
        ankle: [78, 88],
        shoulder: [34, 60],
        elbow: [28, 52],
        hand: [34, 48],
      },
      { elbow: [34, 42], hand: [34, 28] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
    ],
    accent: [
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    rig: [
      [[14, 68], [70, 68]],
      [[20, 68], [20, 86]],
      [[62, 68], [62, 86]],
    ],
    loads: [{ at: 'hand', half: 11, kind: 'barbell' }],
    anchor: [34, 88],
  },

  overheadPress: {
    label: 'Bar omuzdan baş üstüne çıkar, kaburga kapalı',
    setup: [
      'Ayaklar kalça genişliğinde, kalça ve karın hafif kasılı.',
      'Bar köprücük hizasında; dirsekler barın biraz önünde.',
      'Kaburgayı kapat, bel çukurunu abartma.',
    ],
    move: [
      'Nefesi tutarak barı dik hat üzerinde yukarı it.',
      'Bar başı geçince kafayı hafif öne al, kolları tepede kilitle.',
      'İnişte nefes ver, barı köprücüğe kontrollü getir.',
    ],
    care: [
      'Yük artınca bel geriye kavislenir — karnı sıkmak bunu keser.',
      'Barı öne doğru itmek omzu zorlar; hat kulak hizasından geçmeli.',
    ],
    duration: 2600,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [44, 22],
        neck: [45, 30],
        hip: [47, 56],
        knee: [47, 74],
        ankle: [45, 90],
        shoulder: [45, 30],
        elbow: [56, 38],
        hand: [57, 30],
      },
      { elbow: [56, 24], hand: [57, 12] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
    ],
    accent: [
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    rig: [[[28, 92], [68, 92]]],
    loads: [{ at: 'hand', half: 11, kind: 'barbell' }],
    anchor: [60, 90],
  },

  pushup: {
    label: 'Gövde tek parça; göğüs yere yaklaşır',
    setup: [
      'Eller omuz hizasının biraz dışında, parmaklar ileri.',
      'Topuktan kafaya düz bir hat kur; kalçayı sık.',
      'Zor geliyorsa elleri yükselt, dizden değil eğimden kolaylaştır.',
    ],
    move: [
      'Nefes alarak gövdeyi tek parça indir, göğüs yere yaklaşsın.',
      'Yeri iterek çık, nefesi çıkışta ver.',
      'Dirsekler gövdeye 45° açıyla geride kalsın.',
    ],
    care: [
      'Kalçanın çökmesi ya da havaya kalkması hareketi bozar.',
      'Boyun öne sarkmasın; yere bakan nokta burnun hemen önü olsun.',
    ],
    duration: 2600,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [26, 50],
        neck: [36, 55],
        hip: [60, 66],
        knee: [74, 76],
        ankle: [86, 88],
        shoulder: [36, 55],
        elbow: [33, 73],
        hand: [32, 90],
      },
      {
        head: [24, 62],
        neck: [34, 66],
        hip: [58, 74],
        knee: [73, 81],
        shoulder: [34, 66],
        elbow: [27, 80],
      }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
    ],
    accent: [
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    rig: [[[14, 92], [92, 92]]],
  },

  dip: {
    label: 'Gövde dik, dirsek bükülürken omuz aşağı iner',
    setup: [
      'Paralel barda kollar kilitli, omuzlar kulaktan uzak.',
      'Gövdeyi dik tut — triceps için dik, göğüs için hafif öne eğ.',
      'Bacakları hafif önde çapraz tut, sallanmayı kes.',
    ],
    move: [
      'Nefes alarak dirsekleri bük; omuz dirsek hizasına kadar insin.',
      'Barı iterek yukarı çık ve üstte nefesi ver.',
      'Dirsekler geriye doğru bükülsün, yana savrulmasın.',
    ],
    care: [
      'Omuz dirsekten çok aşağı inerse ön omuz zorlanır.',
      'Zorlanıyorsan lastik bantla ya da sehpada destekli başla.',
    ],
    duration: 2600,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [40, 24],
        neck: [41, 32],
        hip: [45, 58],
        knee: [52, 72],
        ankle: [42, 80],
        shoulder: [41, 32],
        elbow: [37, 37],
        hand: [38, 42],
      },
      {
        head: [40, 34],
        neck: [41, 42],
        hip: [45, 68],
        knee: [52, 82],
        ankle: [42, 90],
        shoulder: [41, 42],
        elbow: [30, 47],
      }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
    ],
    accent: [
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    rig: [
      [[18, 42], [62, 42]],
      [[26, 42], [26, 88]],
    ],
  },

  chestFly: {
    label: 'Kollar hafif bükülü, göğüs önünde birleşir',
    setup: [
      'Göğüs yukarı, kürekler geride ve sabit.',
      'Dirsekleri hafif bükülü kilitle; hareket boyunca açı değişmez.',
      'Kollar omuz hizasında, gövdenin biraz önünde başlasın.',
    ],
    move: [
      'Elleri göğsün önünde birleştirirken nefes ver.',
      'Açılırken nefes al; germe hissini gövde hizasında kes.',
      'Hareket tamamen omuz ekleminden gelsin.',
    ],
    care: [
      'Dirseği açıp kapamak hareketi press hâline çevirir.',
      'Çok geriye açmak ön omuz kapsülünü zorlar.',
    ],
    duration: 2600,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [50, 18],
        neck: [50, 26],
        hip: [50, 56],
        shoulderL: [41, 30],
        shoulderR: [59, 30],
        elbowL: [30, 34],
        handL: [18, 38],
        elbowR: [70, 34],
        handR: [82, 38],
        kneeL: [45, 74],
        ankleL: [44, 90],
        kneeR: [55, 74],
        ankleR: [56, 90],
      },
      {
        elbowL: [38, 33],
        handL: [46, 34],
        elbowR: [62, 33],
        handR: [54, 34],
      }
    ),
    bones: [
      ['shoulderL', 'shoulderR'],
      ['hip', 'kneeL'],
      ['kneeL', 'ankleL'],
      ['hip', 'kneeR'],
      ['kneeR', 'ankleR'],
      ['elbowL', 'handL'],
      ['elbowR', 'handR'],
    ],
    accent: [
      ['shoulderL', 'elbowL'],
      ['shoulderR', 'elbowR'],
    ],
    rig: [[[30, 92], [70, 92]]],
    loads: [
      { at: 'handL', half: 5, kind: 'dumbbell', anchor: [6, 34] },
      { at: 'handR', half: 5, kind: 'dumbbell', anchor: [94, 34] },
    ],
  },

  /* --- Çekiş ------------------------------------------------------ */

  row: {
    label: 'Dirsek gövdeye doğru çekilir, sırt sabit kalır',
    setup: [
      'Kalçadan öne eğil, sırtı düz tut; gövde açısı sabit kalacak.',
      'Dizler hafif bükülü, ağırlık ayak ortasında.',
      'Kollar tam uzamış, kürekler serbest başlasın.',
    ],
    move: [
      'Dirseği gövdeye doğru çek, nefesi çekişte ver.',
      'Kürekleri birbirine yaklaştır, tepede yarım saniye tut.',
      'Nefes alarak kontrollü bırak, kolu tam uzat.',
    ],
    care: [
      'Gövdeyi yukarı doğru sallamak sırt yerine beli çalıştırır.',
      'Ağırlığı dirsekle değil bilekle çekmek kavrama yoruyor demektir.',
    ],
    duration: 2600,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [26, 36],
        neck: [34, 42],
        hip: [56, 56],
        knee: [60, 74],
        ankle: [52, 90],
        shoulder: [34, 42],
        elbow: [36, 58],
        hand: [36, 72],
      },
      { elbow: [47, 50], hand: [38, 56] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['neck', 'hip']],
    rig: [[[40, 92], [72, 92]]],
    loads: [{ at: 'hand', half: 6 }],
    anchor: [88, 76],
  },

  pulldown: {
    label: 'Dirsekler aşağı iner, göğüs bara yaklaşır',
    setup: [
      'Bara omuzdan geniş tutun, kürekleri aşağı ve geri yerleştir.',
      'Göğsü yukarı aç, gövdeyi en çok 10–15° geriye yatır.',
      'Makinede diz pedi uyluğu sabitlesin.',
    ],
    move: [
      'Dirsekleri yere doğru indir, barı köprücüğe getir.',
      'Çekişte nefes ver, tepede kürekleri sık.',
      'Nefes alarak yukarı bırak; omuz kulağa kadar uzasın.',
    ],
    care: [
      'Barı ense arkasına çekme — omuz ve boyun için risklidir.',
      'Geriye yatıp sallanmak hareketi row hâline sokar.',
    ],
    duration: 2800,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [50, 34],
        neck: [50, 42],
        hip: [51, 64],
        knee: [53, 80],
        ankle: [49, 92],
        shoulder: [50, 42],
        elbow: [43, 28],
        hand: [47, 14],
      },
      {
        head: [50, 24],
        neck: [50, 32],
        hip: [51, 54],
        knee: [53, 70],
        ankle: [49, 82],
        shoulder: [50, 32],
        elbow: [40, 34],
      }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
    ],
    accent: [
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    rig: [
      [[26, 14], [74, 14]],
      [[30, 14], [30, 6]],
      [[70, 14], [70, 6]],
    ],
    loads: [{ at: 'hand', half: 7 }],
    anchor: [84, 10],
  },

  uprightRow: {
    label: 'Bar gövdeye yakın; dirsekler yukarı önderlik eder',
    setup: [
      'Barı omuz genişliğinde kavra, kollar aşağıda uzamış.',
      'Dik dur, kürekleri hafif geri çek.',
      'Bar gövdeye yakın duracak, öne savrulmayacak.',
    ],
    move: [
      'Dirsekleri yukarı kaldır, bar göğüs hizasına gelsin.',
      'Çıkışta nefes ver, tepede omuzları kulaktan uzak tut.',
      'Nefes alarak kontrollü indir.',
    ],
    care: [
      'Dirseği omuzdan yukarı çıkarmak omuz sıkışması yapar.',
      'Omuz ağrısı varsa dar tutuş yerine geniş tutuşla çalış.',
    ],
    duration: 2400,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [50, 16],
        neck: [50, 25],
        hip: [50, 55],
        shoulderL: [42, 28],
        shoulderR: [58, 28],
        elbowL: [39, 43],
        handL: [46, 51],
        elbowR: [61, 43],
        handR: [54, 51],
        bar: [50, 51],
        kneeL: [45, 74],
        ankleL: [44, 90],
        kneeR: [55, 74],
        ankleR: [56, 90],
      },
      {
        elbowL: [31, 27],
        handL: [46, 35],
        elbowR: [69, 27],
        handR: [54, 35],
        bar: [50, 35],
      }
    ),
    bones: [
      ['shoulderL', 'shoulderR'],
      ['hip', 'kneeL'],
      ['kneeL', 'ankleL'],
      ['hip', 'kneeR'],
      ['kneeR', 'ankleR'],
      ['elbowL', 'handL'],
      ['elbowR', 'handR'],
    ],
    accent: [
      ['shoulderL', 'elbowL'],
      ['shoulderR', 'elbowR'],
    ],
    rig: [[[30, 92], [70, 92]]],
    loads: [{ at: 'bar', half: 13, horizontal: true, kind: 'barbell' }],
    anchor: [50, 92],
  },

  facePull: {
    label: 'Dirsekler yüksek; kollar yüz hizasında geriye açılır',
    setup: [
      'Halatı yüz hizasına ayarla, başparmaklar geriye bakacak şekilde kavra.',
      'Bir adım geri gel, halat gergin başlasın.',
      'Gövde dik, karın hafif kasılı.',
    ],
    move: [
      'Halatı yüze doğru çekerken dirsekleri omuz hizasında tut.',
      'Tepede elleri kulak yanına getir, kürekleri sık ve nefesi ver.',
      'Nefes alarak kolları kontrollü uzat.',
    ],
    care: [
      'Dirsek düşerse hareket arka omuz yerine sırta kayar.',
      'Ağır yük gövdeyi geri yatırır; hafif yükle temiz tekrar yap.',
    ],
    duration: 2400,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [50, 17],
        neck: [50, 26],
        hip: [50, 56],
        shoulderL: [42, 29],
        shoulderR: [58, 29],
        elbowL: [46, 30],
        handL: [44, 21],
        elbowR: [54, 30],
        handR: [56, 21],
        kneeL: [45, 74],
        ankleL: [44, 90],
        kneeR: [55, 74],
        ankleR: [56, 90],
      },
      {
        elbowL: [34, 29],
        handL: [30, 20],
        elbowR: [66, 29],
        handR: [70, 20],
      }
    ),
    bones: [
      ['shoulderL', 'shoulderR'],
      ['hip', 'kneeL'],
      ['kneeL', 'ankleL'],
      ['hip', 'kneeR'],
      ['kneeR', 'ankleR'],
      ['elbowL', 'handL'],
      ['elbowR', 'handR'],
    ],
    accent: [
      ['shoulderL', 'elbowL'],
      ['shoulderR', 'elbowR'],
    ],
    rig: [[[30, 92], [70, 92]]],
    loads: [
      { at: 'handL', half: 4, anchor: [16, 6] },
      { at: 'handR', half: 4, anchor: [84, 6] },
    ],
  },

  straightArm: {
    label: 'Kollar düz; yük baş üstünden kalçaya doğru süpürülür',
    setup: [
      'Dirsekler neredeyse kilitli, kollar baş üstünde ileride.',
      'Gövdeyi sabitle; kaburgayı kapat, bel kavisini koru.',
      'Kürekler aşağı ve geriye yerleşsin.',
    ],
    move: [
      'Kolları düz tutarak yükü kalçaya doğru süpür ve nefes ver.',
      'Sırt kaslarının kısaldığını kalça hizasında hisset.',
      'Nefes alarak kolları yeniden baş üstüne götür.',
    ],
    care: [
      'Dirseği bükmek hareketi pulldown hâline çevirir.',
      'Beli kavislendirip gövdeyi sallamak yükü sırt yerine bele verir.',
    ],
    duration: 2600,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [45, 20],
        neck: [46, 29],
        hip: [47, 56],
        knee: [47, 75],
        ankle: [46, 90],
        shoulder: [46, 29],
        elbow: [55, 20],
        hand: [63, 12],
      },
      { elbow: [56, 38], hand: [61, 50] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['neck', 'hip']],
    rig: [[[28, 92], [68, 92]]],
    loads: [{ at: 'hand', half: 6 }],
    anchor: [82, 8],
  },

  shrug: {
    label: 'Kollar düz; omuzlar kulağa doğru kalkar',
    setup: [
      'Ağırlığı yanda tut, kollar tamamen uzamış kalacak.',
      'Dik dur, çene hafif içeride, karın kasılı.',
      'Tutuş zayıf kalıyorsa kayış kullan.',
    ],
    move: [
      'Omuzları dümdüz yukarı kaldır, tepede bir saniye sık.',
      'Kaldırırken nefes ver, indirirken al.',
      'Hareket küçüktür; trapezin kısalması yeter.',
    ],
    care: [
      'Omuzu döndürmek (daire çizmek) eklemi gereksiz zorlar.',
      'Dirseği bükmek hareketi row hâline çevirir.',
    ],
    duration: 2200,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [50, 15],
        neck: [50, 25],
        hip: [50, 56],
        shoulderL: [40, 29],
        shoulderR: [60, 29],
        elbowL: [38, 43],
        handL: [37, 57],
        elbowR: [62, 43],
        handR: [63, 57],
        kneeL: [45, 74],
        ankleL: [44, 90],
        kneeR: [55, 74],
        ankleR: [56, 90],
      },
      {
        neck: [50, 22],
        shoulderL: [40, 23],
        shoulderR: [60, 23],
        elbowL: [38, 37],
        handL: [37, 51],
        elbowR: [62, 37],
        handR: [63, 51],
      }
    ),
    bones: [
      ['shoulderL', 'elbowL'],
      ['elbowL', 'handL'],
      ['shoulderR', 'elbowR'],
      ['elbowR', 'handR'],
      ['hip', 'kneeL'],
      ['kneeL', 'ankleL'],
      ['hip', 'kneeR'],
      ['kneeR', 'ankleR'],
    ],
    accent: [
      ['neck', 'shoulderL'],
      ['neck', 'shoulderR'],
    ],
    rig: [[[30, 92], [70, 92]]],
    loads: [
      { at: 'handL', half: 5, anchor: [20, 92] },
      { at: 'handR', half: 5, anchor: [80, 92] },
    ],
  },

  /* --- Omuz izolasyonu -------------------------------------------- */

  lateralRaise: {
    label: 'Kollar yana açılır, omuz hizasında durur',
    setup: [
      'Ağırlığı yanda tut, dirsekler çok hafif bükülü.',
      'Dik dur, gövdeyi sabitle; kalçayla sallanma olmayacak.',
      'Omuzları aşağıda tut, kulağa doğru yükseltme.',
    ],
    move: [
      'Kolları yana aç, dirsek elden hafif yukarıda kalsın.',
      'Omuz hizasında dur, nefesi çıkışta ver.',
      'Nefes alarak yavaş indir; iniş kalkıştan uzun olsun.',
    ],
    care: [
      'Omuz hizasını geçmek trapezi devreye sokar.',
      'Ağırlığı sallayarak atmak hareketi tamamen bozar.',
    ],
    duration: 2600,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [50, 18],
        neck: [50, 26],
        hip: [50, 54],
        shoulderL: [41, 29],
        shoulderR: [59, 29],
        elbowL: [38, 42],
        handL: [36, 56],
        elbowR: [62, 42],
        handR: [64, 56],
        kneeL: [45, 72],
        ankleL: [44, 90],
        kneeR: [55, 72],
        ankleR: [56, 90],
      },
      {
        elbowL: [32, 32],
        handL: [21, 30],
        elbowR: [68, 32],
        handR: [79, 30],
      }
    ),
    bones: [
      ['shoulderL', 'shoulderR'],
      ['hip', 'kneeL'],
      ['kneeL', 'ankleL'],
      ['hip', 'kneeR'],
      ['kneeR', 'ankleR'],
      ['elbowL', 'handL'],
      ['elbowR', 'handR'],
    ],
    accent: [
      ['shoulderL', 'elbowL'],
      ['shoulderR', 'elbowR'],
    ],
    rig: [[[30, 92], [70, 92]]],
    loads: [
      { at: 'handL', half: 5, anchor: [12, 92] },
      { at: 'handR', half: 5, anchor: [88, 92] },
    ],
  },

  frontRaise: {
    label: 'Kollar önden omuz hizasına kalkar',
    setup: [
      'Ağırlığı uyluk önünde tut, avuç içleri gövdeye dönük.',
      'Dirsekler neredeyse düz, kollar gövdeye yakın.',
      'Karnı sık, kaburgayı kapat.',
    ],
    move: [
      'Kolları önden omuz hizasına kaldır, nefesi çıkışta ver.',
      'Tepede bir an dur, bilek düz kalsın.',
      'Nefes alarak kontrollü indir.',
    ],
    care: [
      'Beli geriye atıp ağırlığı fırlatmak en sık hata.',
      'Omuz hizasını çok geçmek faydasız, boyun kaslarını devreye sokar.',
    ],
    duration: 2400,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [50, 18],
        neck: [50, 26],
        hip: [50, 55],
        shoulderL: [42, 29],
        shoulderR: [58, 29],
        elbowL: [43, 43],
        handL: [44, 57],
        elbowR: [57, 43],
        handR: [56, 57],
        kneeL: [45, 73],
        ankleL: [44, 90],
        kneeR: [55, 73],
        ankleR: [56, 90],
      },
      {
        elbowL: [42, 35],
        handL: [43, 27],
        elbowR: [58, 35],
        handR: [57, 27],
      }
    ),
    bones: [
      ['shoulderL', 'shoulderR'],
      ['hip', 'kneeL'],
      ['kneeL', 'ankleL'],
      ['hip', 'kneeR'],
      ['kneeR', 'ankleR'],
      ['elbowL', 'handL'],
      ['elbowR', 'handR'],
    ],
    accent: [
      ['shoulderL', 'elbowL'],
      ['shoulderR', 'elbowR'],
    ],
    rig: [[[30, 92], [70, 92]]],
    loads: [
      { at: 'handL', half: 5, horizontal: true, anchor: [30, 92] },
      { at: 'handR', half: 5, horizontal: true, anchor: [70, 92] },
    ],
  },

  /* --- Biceps ve önkol -------------------------------------------- */

  curl: {
    label: 'Dirsek gövdenin yanında sabit, önkol kalkar',
    setup: [
      'Ayakta dur, dirsekler gövdenin yanında ve sabit.',
      'Avuç içleri öne dönük, bilek düz.',
      'Kürekleri hafif geri çek, karnı sık.',
    ],
    move: [
      'Yalnızca önkolu kaldır, nefesi kalkışta ver.',
      'Tepede bicepsi bir an sık, dirseği öne kaçırma.',
      'Nefes alarak yavaş indir, kolu tam uzat.',
    ],
    care: [
      'Dirseği öne çıkarmak yükü ön omuza aktarır.',
      'Gövdeyi geri yatırıp sallamak tekrarı sahte kolaylaştırır.',
    ],
    duration: 2400,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [43, 20],
        neck: [44, 28],
        hip: [46, 56],
        knee: [46, 74],
        ankle: [44, 90],
        shoulder: [44, 28],
        elbow: [50, 46],
        hand: [56, 62],
      },
      { hand: [52, 36] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['elbow', 'hand'],
    ],
    accent: [['shoulder', 'elbow']],
    rig: [[[30, 92], [62, 92]]],
    loads: [{ at: 'hand', half: 6, horizontal: true }],
    anchor: [64, 92],
  },

  preacherCurl: {
    label: 'Kol yastıkta destekli; dirsek hiç kaymaz',
    setup: [
      'Göğsü yastığa yerleştir, koltuk altı pedin üst kenarına otursun.',
      'Üst kol yastığa tam yapışık, dirsek sabit bir noktada.',
      'Omuz yüksekliğini ayarla; omuz kulağa doğru kalkmasın.',
    ],
    move: [
      'Önkolu yukarı kıvır, nefesi kalkışta ver.',
      'Alt noktada kolu neredeyse tam uzat ama dirseği kilitleme.',
      'İnişi 2–3 saniyeye yay — en çok kazanç burada.',
    ],
    care: [
      'Alt noktada kolu tamamen bırakmak dirseği zorlar.',
      'Yastıktan kalkıp gövdeyi geri atmak desteğin anlamını yok eder.',
    ],
    duration: 2600,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [28, 23],
        neck: [32, 31],
        hip: [33, 60],
        knee: [36, 76],
        ankle: [33, 90],
        shoulder: [32, 31],
        elbow: [52, 50],
        hand: [64, 62],
      },
      { hand: [58, 38] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['elbow', 'hand'],
    ],
    accent: [['shoulder', 'elbow']],
    rig: [
      [[38, 38], [60, 56]],
      [[56, 56], [56, 88]],
      [[18, 92], [74, 92]],
    ],
    loads: [{ at: 'hand', half: 6, horizontal: true }],
    anchor: [76, 90],
  },

  hammerCurl: {
    label: 'El nötr (çekiç) tutuşta; dambıl dik kalır',
    setup: [
      'Dambılları yanda, avuç içleri birbirine dönük tut.',
      'Dirsekler gövdeye yakın, bilek nötr ve düz.',
      'Dik dur, omuzlar geride.',
    ],
    move: [
      'Dambılı dik tutarak omuza doğru kıvır, nefesi ver.',
      'Bilek hiç dönmesin; tutuş baştan sona nötr kalır.',
      'Nefes alarak kontrollü indir.',
    ],
    care: [
      'Avuç içini yukarı çevirmek hareketi normal curl yapar.',
      'Omuzu öne atmak yükü brachialisten alır.',
    ],
    duration: 2400,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [43, 20],
        neck: [44, 28],
        hip: [46, 56],
        knee: [46, 74],
        ankle: [44, 90],
        shoulder: [44, 28],
        elbow: [49, 46],
        hand: [54, 62],
      },
      { hand: [47, 38] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['elbow', 'hand'],
    ],
    accent: [['shoulder', 'elbow']],
    rig: [[[30, 92], [62, 92]]],
    loads: [{ at: 'hand', half: 5, kind: 'dumbbell' }],
    anchor: [64, 92],
  },

  inclineCurl: {
    label: 'Gövde yatık; kol geride, biceps baştan gergin',
    setup: [
      'Sehpayı 45–60° eğimle ayarla, sırtı tam yerleştir.',
      'Kollar serbest aşağı sarksın — omuz gövdenin hafif gerisinde.',
      'Omuzları geride ve aşağıda sabitle.',
    ],
    move: [
      'Önkolu kıvır, dirsek gövdenin gerisinde kalmaya devam etsin.',
      'Kalkışta nefes ver, tepede kısa bir sıkma yap.',
      'Nefes alarak tam uzamaya kadar indir.',
    ],
    care: [
      'Dirseği öne çekmek gerginliği kaybettirir.',
      'Bu duruşta ağırlık düşer; hafif dambılla temiz çalış.',
    ],
    duration: 2600,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [28, 32],
        neck: [34, 39],
        hip: [56, 58],
        knee: [70, 66],
        ankle: [76, 86],
        shoulder: [34, 39],
        elbow: [31, 56],
        hand: [29, 71],
      },
      { elbow: [32, 54], hand: [43, 50] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['elbow', 'hand'],
    ],
    accent: [['shoulder', 'elbow']],
    rig: [
      [[20, 40], [52, 62]],
      [[32, 52], [32, 88]],
      [[14, 92], [86, 92]],
    ],
    loads: [{ at: 'hand', half: 5, horizontal: true }],
    anchor: [20, 90],
  },

  concentrationCurl: {
    label: 'Oturmuş; dirsek uyluğun içine dayanır',
    setup: [
      'Sehpada otur, bacakları aç, gövdeyi öne eğ.',
      'Çalışan kolun dirseğini uyluğun iç yüzüne daya.',
      'Diğer eli dizine koyup gövdeyi sabitle.',
    ],
    move: [
      'Dambılı omuza doğru kıvır, nefesi kalkışta ver.',
      'Tepede avuç içini hafif dışa çevir, bir an sık.',
      'Nefes alarak tam uzamaya indir.',
    ],
    care: [
      'Dirseği uyluktan kaldırmak hareketi serbest curl yapar.',
      'Gövdeyi geri doğrultup ağırlığı yukarı fırlatmak en sık hata.',
    ],
    duration: 2500,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [32, 24],
        neck: [35, 32],
        hip: [38, 58],
        knee: [62, 58],
        ankle: [64, 84],
        shoulder: [35, 32],
        elbow: [48, 55],
        hand: [52, 74],
      },
      { hand: [44, 44] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['elbow', 'hand'],
    ],
    accent: [['shoulder', 'elbow']],
    rig: [
      [[30, 61], [52, 61]],
      [[34, 61], [34, 88]],
      [[18, 90], [82, 90]],
    ],
    loads: [{ at: 'hand', half: 5, kind: 'dumbbell' }],
    anchor: [66, 90],
  },

  wristCurl: {
    label: 'Önkol dizde sabit; yalnızca bilek çalışır',
    setup: [
      'Otur, önkolu uyluğa ya da sehpaya tam yerleştir.',
      'El bileği dizin hemen önünde serbest kalsın.',
      'Avuç içi yukarı (bilek curl) ya da aşağı (ters) baksın.',
    ],
    move: [
      'Ağırlığı parmak uçlarına kadar bırak, sonra bileği kıvır.',
      'Tepede bir saniye tut, kontrollü geri bırak.',
      'Hareket küçüktür; tempo yavaş olmalı.',
    ],
    care: [
      'Önkolu dizden kaldırmak hareketi curl hâline çevirir.',
      'Ağır yük bilek tendonunu zorlar; yüksek tekrarla çalış.',
    ],
    duration: 2200,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [32, 24],
        neck: [35, 32],
        hip: [38, 58],
        knee: [62, 58],
        ankle: [64, 84],
        shoulder: [35, 32],
        elbow: [44, 54],
        hand: [66, 56],
        fist: [72, 63],
      },
      { fist: [72, 47] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['hand', 'fist']],
    rig: [
      [[30, 61], [52, 61]],
      [[34, 61], [34, 88]],
      [[18, 90], [82, 90]],
    ],
    loads: [{ at: 'fist', half: 5, horizontal: true }],
    anchor: [84, 88],
  },

  /* --- Triceps ----------------------------------------------------- */

  tricepsPush: {
    label: 'Dirsek gövdeye yapışık, önkol aşağı açılır',
    setup: [
      'Makaranın karşısında dik dur, bir adım geri gel.',
      'Dirsekler gövdeye yapışık ve sabit.',
      'Gövdeyi çok öne eğme; karnı sık.',
    ],
    move: [
      'Önkolu aşağı doğru aç, nefesi aşağıda ver.',
      'Altta tricepsi bir an sık, dirseği kilitleme.',
      'Nefes alarak kontrollü yukarı bırak.',
    ],
    care: [
      'Dirseğin öne geri gitmesi yükü sırta ve omuza taşır.',
      'Gövdeyi yukarı aşağı sallamak hareketi press yapar.',
    ],
    duration: 2400,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [43, 20],
        neck: [44, 28],
        hip: [46, 56],
        knee: [46, 74],
        ankle: [44, 90],
        shoulder: [44, 28],
        elbow: [50, 46],
        hand: [52, 34],
      },
      { hand: [56, 62] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
    ],
    accent: [['elbow', 'hand']],
    rig: [
      [[46, 10], [70, 10]],
      [[30, 92], [62, 92]],
    ],
    loads: [{ at: 'hand', half: 5, horizontal: true }],
    anchor: [58, 11],
  },

  overheadExt: {
    label: 'Dirsek baş üstünde; önkol tepeye uzanır',
    setup: [
      'Ağırlığı iki elle baş üstüne al, dirsekler kulak hizasında.',
      'Üst kol dikey ve sabit kalacak.',
      'Kaburgayı kapat, beli geriye atma.',
    ],
    move: [
      'Önkolu tepeye doğru uzat, nefesi uzatırken ver.',
      'Üstte dirseği sertçe kilitlemeden bir an dur.',
      'Nefes alarak ense arkasına kadar indir.',
    ],
    care: [
      'Dirseklerin yana açılması yükü dağıtır; paralel tut.',
      'Dirsek ağrısı varsa derin inişi kıs ya da kabloya geç.',
    ],
    duration: 2600,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [44, 24],
        neck: [45, 32],
        hip: [47, 58],
        knee: [47, 75],
        ankle: [45, 90],
        shoulder: [45, 32],
        elbow: [52, 18],
        hand: [42, 14],
      },
      { hand: [55, 7] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
    ],
    accent: [['elbow', 'hand']],
    rig: [[[28, 92], [68, 92]]],
    loads: [{ at: 'hand', half: 5, horizontal: true }],
    anchor: [18, 90],
  },

  skullCrusher: {
    label: 'Sırtüstü; dirsek yerinde, bar alna iner',
    setup: [
      'Sehpada sırtüstü yat, kolları dikey olarak kilitle.',
      'Tutuş omuz genişliğinde, bilekler düz.',
      'Dirsekleri hafif baş tarafına yatır — gerginlik korunsun.',
    ],
    move: [
      'Nefes alarak barı alna/baş üstüne doğru indir.',
      'Üst kolu yerinde tutarak yukarı uzat ve nefesi ver.',
      'Tempo yavaş; bar ivme kazanmasın.',
    ],
    care: [
      'Dirsekleri açarak barı göğse indirmek hareketi press yapar.',
      'Dirsek ağrısında EZ bar ya da halat tercih et.',
    ],
    duration: 2600,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [25, 56],
        neck: [34, 60],
        hip: [58, 64],
        knee: [72, 72],
        ankle: [78, 88],
        shoulder: [34, 60],
        elbow: [36, 42],
        hand: [36, 28],
      },
      { hand: [23, 42] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
    ],
    accent: [['elbow', 'hand']],
    rig: [
      [[14, 68], [70, 68]],
      [[20, 68], [20, 86]],
      [[62, 68], [62, 86]],
    ],
    loads: [{ at: 'hand', half: 9, kind: 'barbell' }],
    anchor: [10, 86],
  },

  tricepsKickback: {
    label: 'Gövde öne eğik; üst kol sabit, önkol geriye açılır',
    setup: [
      'Kalçadan öne eğil, sırtı düz tut.',
      'Üst kolu gövdeye paralel, dirseği 90° bükülü yerleştir.',
      'Serbest eli sehpaya dayayıp gövdeyi sabitle.',
    ],
    move: [
      'Önkolu geriye doğru aç, nefesi açarken ver.',
      'Sonda kol gövdeyle aynı hatta gelsin, bir an sık.',
      'Nefes alarak kontrollü geri bük.',
    ],
    care: [
      'Üst kolun aşağı düşmesi hareketi işe yaramaz hâle getirir.',
      'Ağırlığı sallamak yerine hafif yükle tam uzatma yap.',
    ],
    duration: 2400,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [26, 36],
        neck: [34, 42],
        hip: [56, 56],
        knee: [60, 74],
        ankle: [52, 90],
        shoulder: [34, 42],
        elbow: [46, 48],
        hand: [43, 62],
      },
      { hand: [59, 55] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
    ],
    accent: [['elbow', 'hand']],
    rig: [[[40, 92], [72, 92]]],
    loads: [{ at: 'hand', half: 5, kind: 'dumbbell' }],
    anchor: [78, 90],
  },

  /* --- Bacak ------------------------------------------------------ */

  squat: {
    label: 'Kalça geriye oturur, göğüs yukarı bakar',
    setup: [
      'Bar üst sırta otursun, eller barı sıkıca kavrasın.',
      'Ayaklar omuz genişliğinde, parmaklar hafif dışa dönük.',
      'Göğsü aç, karnı sık, bakış ileride.',
    ],
    move: [
      'Nefes alıp kalçayı geriye ve aşağıya götür.',
      'Diz ayak parmağı hattında dışa doğru açılsın.',
      'Uyluk en az yere paralel olunca yeri it ve nefesi ver.',
    ],
    care: [
      'Dizin içe çökmesi ve topuğun kalkması en sık iki hata.',
      'Alt noktada belin kavisini kaybetmek bele yük biner.',
    ],
    duration: 3000,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [45, 18],
        neck: [45, 26],
        hip: [47, 54],
        knee: [50, 72],
        ankle: [47, 90],
        shoulder: [45, 27],
        elbow: [37, 34],
        hand: [35, 26],
      },
      {
        head: [44, 32],
        neck: [44, 40],
        hip: [47, 70],
        knee: [58, 76],
        shoulder: [44, 41],
        elbow: [36, 48],
        hand: [34, 40],
      }
    ),
    bones: [
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['hip', 'knee']],
    rig: [[[26, 92], [70, 92]]],
    loads: [{ at: 'neck', half: 11, kind: 'barbell' }],
    anchor: [20, 90],
  },

  hinge: {
    label: 'Dizler hafif bükülü; hareket kalçadan gelir',
    setup: [
      'Ayaklar kalça genişliğinde, bar baldıra yakın.',
      'Dizleri hafif bük ve o açıda sabitle.',
      'Kürekleri geri çek, bel kavisini koru.',
    ],
    move: [
      'Kalçayı geriye gönder; bar bacağa temas ederek aşağı insin.',
      'Arka bacakta gerginlik hissedince dur, kalçayı öne sıkarak doğrul.',
      'İnişte nefes al, doğrulurken ver.',
    ],
    care: [
      'Sırtın yuvarlanması bel için en büyük risk.',
      'Hareketi dizden yapmak squat olur; menteşe kalçadan gelmeli.',
    ],
    duration: 3000,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [43, 20],
        neck: [44, 28],
        hip: [48, 56],
        knee: [50, 74],
        ankle: [47, 90],
        shoulder: [44, 28],
        elbow: [50, 41],
        hand: [54, 54],
      },
      {
        head: [27, 38],
        neck: [31, 44],
        hip: [50, 54],
        knee: [54, 72],
        ankle: [50, 90],
        shoulder: [31, 44],
        elbow: [44, 60],
        hand: [55, 76],
      }
    ),
    bones: [
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [
      ['neck', 'hip'],
      ['hip', 'knee'],
    ],
    rig: [[[26, 92], [70, 92]]],
    loads: [{ at: 'hand', half: 6 }],
    anchor: [74, 90],
  },

  lunge: {
    label: 'Arka diz yere iner, gövde dik kalır',
    setup: [
      'Ayaklar önde arkada, aralık bir adım boyu olsun.',
      'Gövde dik, karın kasılı; bakış ileride.',
      'Ağırlık ön ayağın tamamında, arka ayak parmak ucunda.',
    ],
    move: [
      'Nefes alarak arka dizi yere doğru indir.',
      'Ön diz ayak bileğinin üstünde kalsın, çok öne kaçmasın.',
      'Ön ayakla yeri iterek kalk, nefesi ver.',
    ],
    care: [
      'Gövdeyi öne yatırmak yükü dizden alır ama beli zorlar.',
      'Adım çok kısa olursa ön diz ileri kaçar, diz ağrısı yapar.',
    ],
    duration: 3000,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [41, 20],
        neck: [42, 28],
        hip: [44, 54],
        kneeF: [58, 70],
        ankleF: [60, 88],
        kneeB: [34, 72],
        ankleB: [27, 88],
        shoulder: [42, 29],
        elbow: [45, 42],
        hand: [47, 55],
      },
      {
        head: [41, 28],
        neck: [42, 36],
        hip: [44, 62],
        kneeF: [58, 76],
        kneeB: [31, 84],
        shoulder: [42, 37],
        elbow: [45, 50],
        hand: [47, 63],
      }
    ),
    bones: [
      ['kneeF', 'ankleF'],
      ['hip', 'kneeB'],
      ['kneeB', 'ankleB'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['hip', 'kneeF']],
    rig: [[[18, 90], [74, 90]]],
    loads: [{ at: 'hand', half: 5, kind: 'dumbbell' }],
    anchor: [52, 90],
  },

  legExt: {
    label: 'Oturmuş; diz açılırak baldır öne kalkar',
    setup: [
      'Sırtı pedin arkasına tam yerleştir, kalça açısı sabit.',
      'Diz eklemi makinenin dönme ekseniyle aynı hizada olsun.',
      'Ayak pedi ayak bileğinin hemen üstünde.',
    ],
    move: [
      'Dizi açarak bacağı öne kaldır, nefesi kalkışta ver.',
      'Tepede ön bacağı bir saniye sık ama dizi sertçe kilitleme.',
      'Nefes alarak kontrollü indir.',
    ],
    care: [
      'Ağırlığı sallayarak atmak diz bağlarını zorlar.',
      'Kalçayı koltuktan kaldırmak hareketi bozar.',
    ],
    duration: 2400,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [26, 28],
        neck: [30, 36],
        hip: [38, 54],
        knee: [60, 54],
        ankle: [60, 74],
        shoulder: [30, 36],
        elbow: [26, 47],
        hand: [31, 56],
      },
      { ankle: [80, 56] }
    ),
    bones: [
      ['hip', 'knee'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['knee', 'ankle']],
    rig: [
      [[22, 56], [42, 56]],
      [[22, 56], [22, 34]],
      [[28, 56], [28, 86]],
      [[14, 90], [86, 90]],
    ],
    loads: [{ at: 'ankle', half: 5 }],
    anchor: [90, 72],
  },

  legCurl: {
    label: 'Yüzüstü; topuk kalçaya doğru çekilir',
    setup: [
      'Yüzüstü yat, diz sehpanın kenarının hemen dışında kalsın.',
      'Ped aşil tendonunun üstüne, baldırın alt ucuna otursun.',
      'Kalçayı sehpaya yapışık tut, tutamakları kavra.',
    ],
    move: [
      'Topuğu kalçaya doğru çek, nefesi çekişte ver.',
      'Tepede arka bacağı bir an sık.',
      'Nefes alarak yavaş indir, dizi tam kilitlemeden dur.',
    ],
    care: [
      'Kalçanın havaya kalkması yükü belden alır — yere yapışık kal.',
      'Çok ağır yük hareketi yarım bırakır; tam aralıkla çalış.',
    ],
    duration: 2400,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [16, 58],
        neck: [25, 60],
        hip: [50, 62],
        knee: [68, 62],
        ankle: [86, 62],
        shoulder: [25, 60],
        elbow: [22, 70],
        hand: [28, 76],
      },
      { ankle: [74, 46] }
    ),
    bones: [
      ['hip', 'knee'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['knee', 'ankle']],
    rig: [
      [[12, 66], [78, 66]],
      [[18, 66], [18, 86]],
      [[70, 66], [70, 86]],
      [[8, 90], [94, 90]],
    ],
    loads: [{ at: 'ankle', half: 5 }],
    anchor: [92, 74],
  },

  legCurlSeated: {
    label: 'Oturmuş; diz 90° bükülür, baldır aşağı iner',
    setup: [
      'Otur, uyluk pedini sıkıca kapat; kalça yerinde kalsın.',
      'Diz dönme eksenine hizalı, ped baldırın alt ucunda.',
      'Sırt destekli, gövde dik.',
    ],
    move: [
      'Topukları geriye ve aşağı doğru kıvır, nefesi ver.',
      'En sonda arka bacağı bir saniye sık.',
      'Nefes alarak kontrollü geri bırak.',
    ],
    care: [
      'Kalçayı koltuktan kaldırmak hareketi kısaltır.',
      'Parmak ucunu yukarı çekmek arka bacağı daha iyi hissettirir.',
    ],
    duration: 2400,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [22, 28],
        neck: [26, 36],
        hip: [34, 56],
        knee: [58, 56],
        ankle: [78, 60],
        shoulder: [26, 36],
        elbow: [22, 48],
        hand: [28, 57],
      },
      { ankle: [62, 78] }
    ),
    bones: [
      ['hip', 'knee'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['knee', 'ankle']],
    rig: [
      [[18, 34], [18, 58]],
      [[18, 58], [40, 58]],
      [[24, 58], [24, 86]],
      [[48, 48], [66, 48]],
      [[10, 90], [92, 90]],
    ],
    loads: [{ at: 'ankle', half: 5 }],
    anchor: [90, 84],
  },

  nordic: {
    label: 'Dizler sabit; gövde tek parça öne iner',
    setup: [
      'Dizler yerde, ayak bileklerini bir partner ya da ped sabitlesin.',
      'Kalçayı sık, gövdeyi dizden omuza düz bir hat yap.',
      'Elleri göğüs önünde hazır tut — yere düşmeyi karşılayacaklar.',
    ],
    move: [
      'Gövdeyi dizden döndürerek öne doğru yavaş bırak.',
      'Arka bacak dayanabildiği yere kadar frenle, nefes al.',
      'Elle hafifçe iterek ya da kalçayı sıkarak geri doğrul.',
    ],
    care: [
      'Kalçayı bükerek inmek hareketi kolaylaştırır ama etkisizleştirir.',
      'Çok zor bir harekettir; önce yarım aralık ve bant desteğiyle çalış.',
    ],
    duration: 3400,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [44, 24],
        neck: [45, 32],
        hip: [47, 58],
        knee: [50, 82],
        ankle: [68, 86],
        shoulder: [45, 33],
        elbow: [48, 45],
        hand: [50, 57],
      },
      {
        head: [15, 60],
        neck: [23, 63],
        hip: [45, 70],
        shoulder: [23, 64],
        elbow: [20, 74],
        hand: [17, 84],
      }
    ),
    bones: [
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['hip', 'knee']],
    rig: [[[8, 88], [92, 88]]],
  },

  /* --- Kalça ------------------------------------------------------ */

  hipThrust: {
    label: 'Kalça yukarı itilir, kaburga sabit kalır',
    setup: [
      'Kürekler sehpanın kenarına gelsin, ayaklar kalça genişliğinde.',
      'Diz 90° olacak şekilde topukları yerleştir.',
      'Çeneyi hafif içe al, kaburgayı kapat.',
    ],
    move: [
      'Topuktan iterek kalçayı yukarı kaldır, nefesi tepede ver.',
      'Tepede gövde ve uyluk aynı hatta gelsin; kalçayı sık.',
      'Nefes alarak kontrollü indir, yere değdirmeden tekrarla.',
    ],
    care: [
      'Tepeyi belden kavislenerek yakalamak kalça yerine beli çalıştırır.',
      'Dizleri içe çökertmemek için dışa doğru hafif bastır.',
    ],
    duration: 2600,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [17, 45],
        shoulder: [26, 50],
        hip: [52, 74],
        knee: [70, 66],
        ankle: [74, 88],
        elbow: [20, 60],
        hand: [15, 69],
      },
      { hip: [54, 58], knee: [70, 62] }
    ),
    bones: [
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['hip', 'knee']],
    rig: [
      [[8, 52], [34, 52]],
      [[12, 52], [12, 86]],
      [[6, 90], [88, 90]],
    ],
    loads: [{ at: 'hip', half: 11, kind: 'barbell' }],
    anchor: [52, 92],
  },

  kickback: {
    label: 'Dört ayak duruşu; bacak geriye doğru uzanır',
    setup: [
      'Dört ayak üstüne gel ya da makinenin pedine yaslan.',
      'Sırt nötr, karın kasılı; kalça yere paralel.',
      'Çalışan dizi 90° bükülü başlat.',
    ],
    move: [
      'Topuğu geriye ve yukarı doğru it, nefesi ver.',
      'Tepede kalçayı bir saniye sık; bel kavislenmesin.',
      'Nefes alarak kontrollü geri getir.',
    ],
    care: [
      'Beli kavislendirerek yükseklik kazanmak kalça yerine beli çalıştırır.',
      'Gövdeyi yana döndürmek hareketi kaçırır — kalça kare kalsın.',
    ],
    duration: 2600,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [17, 42],
        neck: [25, 45],
        hip: [54, 48],
        shoulder: [25, 46],
        elbow: [24, 65],
        hand: [23, 84],
        knee: [58, 70],
        ankle: [58, 85],
        kneeW: [63, 63],
        ankleW: [60, 80],
      },
      { kneeW: [76, 55], ankleW: [91, 50] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
      ['kneeW', 'ankleW'],
    ],
    accent: [['hip', 'kneeW']],
    rig: [[[10, 88], [94, 88]]],
    loads: [{ at: 'ankleW', half: 4, anchor: [96, 86] }],
  },

  abduction: {
    label: 'Bacaklar yana açılır, gövde sabit kalır',
    setup: [
      'Makinede otur ya da bandı diz üstüne/ayak bileğine tak.',
      'Gövdeyi dik tut, elleri sabit bir yere daya.',
      'Dizler hafif bükülü ve öne dönük.',
    ],
    move: [
      'Dizleri dışa doğru aç, nefesi açarken ver.',
      'En açık noktada kalça yanını bir saniye sık.',
      'Nefes alarak yavaş kapat; bant gerginliğini bırakma.',
    ],
    care: [
      'Gövdeyi geri yatırıp momentum almak hareketi kaçırır.',
      'Dizin içe dönmesi hedef kası devre dışı bırakır.',
    ],
    duration: 2400,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [50, 16],
        neck: [50, 25],
        hip: [50, 55],
        shoulderL: [42, 28],
        shoulderR: [58, 28],
        elbowL: [38, 41],
        handL: [36, 54],
        elbowR: [62, 41],
        handR: [64, 54],
        kneeL: [46, 73],
        ankleL: [45, 90],
        kneeR: [54, 73],
        ankleR: [55, 90],
      },
      {
        kneeL: [38, 72],
        ankleL: [32, 89],
        kneeR: [62, 72],
        ankleR: [68, 89],
      }
    ),
    bones: [
      ['shoulderL', 'shoulderR'],
      ['shoulderL', 'elbowL'],
      ['elbowL', 'handL'],
      ['shoulderR', 'elbowR'],
      ['elbowR', 'handR'],
      ['kneeL', 'ankleL'],
      ['kneeR', 'ankleR'],
    ],
    accent: [
      ['hip', 'kneeL'],
      ['hip', 'kneeR'],
    ],
    rig: [[[18, 92], [82, 92]]],
    loads: [
      { at: 'ankleL', half: 3, horizontal: true, anchor: [50, 93] },
      { at: 'ankleR', half: 3, horizontal: true, anchor: [50, 93] },
    ],
  },

  /* --- Baldır ------------------------------------------------------ */

  calfRaise: {
    label: 'Dik duruş; topuk iner, parmak ucuna kalkılır',
    setup: [
      'Parmak uçları basamakta, topuklar boşta.',
      'Dizler hafif bükülü ama sabit; gövde dik.',
      'Karnı sık, omuzları geride tut.',
    ],
    move: [
      'Topuğu tam aşağı bırak, baldırda gerilme hissi oluşsun.',
      'Parmak ucuna yüksel, tepede bir saniye sık ve nefesi ver.',
      'İniş yavaş olsun; sektirerek çalışma.',
    ],
    care: [
      'Dizi büküp doğrultmak hareketi bacağa kaydırır.',
      'Yarım aralık en sık hata — aşağı tam in, yukarı tam çık.',
    ],
    duration: 2200,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [45, 22],
        neck: [46, 30],
        hip: [47, 56],
        knee: [47, 74],
        ankle: [48, 88],
        heel: [40, 90],
        toe: [58, 90],
        ...arm([46, 31], { lean: 2 }),
      },
      {
        head: [45, 12],
        neck: [46, 20],
        hip: [47, 46],
        knee: [47, 64],
        ankle: [48, 78],
        heel: [40, 82],
        ...arm([46, 21], { lean: 2 }),
      }
    ),
    bones: [['hip', 'knee'], ['ankle', 'heel'], ['ankle', 'toe'], ...armBones()],
    accent: [['knee', 'ankle']],
    rig: [[[26, 92], [74, 92]]],
    loads: [{ at: 'neck', half: 9 }],
    anchor: [84, 88],
  },

  calfSeated: {
    label: 'Oturmuş; diz 90°, uyluk yatay, topuk kalkar',
    setup: [
      'Otur, parmak uçları platformda, topuk boşta kalsın.',
      'Diz pedini uyluğun alt ucuna sıkıca indir.',
      'Gövde dik, eller tutamakta.',
    ],
    move: [
      'Topuğu aşağı bırakıp baldırı tam ger.',
      'Parmak uçlarını iterek topuğu kaldır ve tepede sık.',
      'Nefes çıkışta ver; tempo yavaş kalsın.',
    ],
    care: [
      'Diz bükülü olduğu için soleus çalışır — ağırlık düşer, normaldir.',
      'Pedi uyluğun dizine değil alt ucuna koymak doğru yerleşimdir.',
    ],
    duration: 2200,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [22, 26],
        neck: [26, 34],
        hip: [34, 56],
        knee: [60, 56],
        ankle: [62, 80],
        heel: [55, 85],
        toe: [72, 84],
        shoulder: [26, 34],
        elbow: [29, 46],
        hand: [38, 52],
      },
      { ankle: [62, 74], heel: [55, 78] }
    ),
    bones: [
      ['hip', 'knee'],
      ['ankle', 'heel'],
      ['ankle', 'toe'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['knee', 'ankle']],
    rig: [
      [[18, 60], [42, 60]],
      [[18, 60], [18, 36]],
      [[24, 60], [24, 86]],
      [[50, 46], [68, 46]],
      [[58, 46], [58, 38]],
      [[52, 86], [78, 86]],
      [[10, 88], [92, 88]],
    ],
    loads: [{ at: 'knee', half: 9 }],
    anchor: [86, 62],
  },

  calfLegPress: {
    label: 'Makinede yatık; yalnızca ayak bileği iter',
    setup: [
      'Leg press koltuğuna yerleş, sırtı pede yapıştır.',
      'Parmak uçlarını platformun alt kenarına koy, topuk boşta.',
      'Dizleri hafif bükülü tut, kilitlemeyin.',
    ],
    move: [
      'Parmak uçlarıyla platformu iterek bileği tam aç.',
      'Nefesi itişte ver, tepede bir an sık.',
      'Topuğu kontrollü geri bırak, germeyi hisset.',
    ],
    care: [
      'Dizi açıp kapatmak hareketi leg press hâline çevirir.',
      'Ayağın platformdan kayması riskli; güvenlik mandalını kapalı tut.',
    ],
    duration: 2200,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [14, 60],
        neck: [22, 62],
        hip: [42, 68],
        knee: [62, 56],
        ankle: [74, 45],
        heel: [68, 51],
        toe: [81, 37],
        shoulder: [22, 63],
        elbow: [19, 73],
        hand: [15, 81],
      },
      { ankle: [79, 40], heel: [74, 47] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['ankle', 'heel'],
      ['ankle', 'toe'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['ankle', 'toe']],
    rig: [
      [[8, 56], [34, 70]],
      [[34, 70], [48, 70]],
      [[40, 70], [40, 86]],
      [[70, 28], [92, 48]],
      [[6, 88], [94, 88]],
    ],
    loads: [{ at: 'ankle', half: 5, anchor: [94, 24] }],
  },

  calfSingle: {
    label: 'Tek bacak; tüm ağırlık bir ayakta yükselir',
    setup: [
      'Tek ayağın parmak ucunu basamağa koy, diğer ayağı geriye al.',
      'Dengen için bir noktadan hafifçe tutun.',
      'Çalışan diz hafif bükülü ve sabit.',
    ],
    move: [
      'Topuğu tam aşağı bırak, sonra tek ayakla yüksel.',
      'Tepede bir saniye dur, nefesi ver.',
      'Kontrollü in; hız almayı engelle.',
    ],
    care: [
      'Tutunduğun elden destek alıp kendini çekmek yükü azaltır.',
      'Bileğin içe dışa yatması yerine düz hat koru.',
    ],
    duration: 2200,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [45, 22],
        neck: [46, 30],
        hip: [47, 56],
        knee: [47, 74],
        ankle: [48, 86],
        heel: [41, 88],
        toe: [58, 88],
        kneeB: [54, 72],
        ankleB: [62, 80],
        ...arm([46, 31], { lean: 2 }),
      },
      {
        head: [45, 14],
        neck: [46, 22],
        hip: [47, 48],
        knee: [47, 66],
        ankle: [48, 78],
        heel: [41, 80],
        kneeB: [54, 64],
        ankleB: [62, 72],
        ...arm([46, 23], { lean: 2 }),
      }
    ),
    bones: [
      ['hip', 'knee'],
      ['ankle', 'heel'],
      ['ankle', 'toe'],
      ['hip', 'kneeB'],
      ['kneeB', 'ankleB'],
      ...armBones(),
    ],
    accent: [['knee', 'ankle']],
    rig: [
      [[34, 88], [64, 88]],
      [[16, 92], [84, 92]],
    ],
    loads: [{ at: 'hand', half: 5, kind: 'dumbbell' }],
    anchor: [70, 90],
  },

  /* --- Karın / core ------------------------------------------------ */

  crunch: {
    label: 'Omuzlar yerden kalkar, bel yerde kalır',
    setup: [
      'Sırtüstü yat, dizler bükülü, ayaklar yerde.',
      'Elleri şakağa ya da göğsüne koy; ensesinden çekme.',
      'Çeneyi hafif içe al, bakış dizlere doğru.',
    ],
    move: [
      'Kaburgayı kalçaya yaklaştırarak omuzları yerden kaldır.',
      'Kalkışta nefesi ver, en üstte karnı bir saniye sık.',
      'Nefes alarak kontrollü in; bel yerde kalsın.',
    ],
    care: [
      'Ensesinden çekip boynu zorlamak en sık hata.',
      'Tüm sırtı kaldırmak hareketi mekiğe çevirir; iş kaburgada.',
    ],
    duration: 2400,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [29, 76],
        neck: [38, 78],
        hip: [64, 80],
        knee: [78, 66],
        ankle: [86, 82],
        shoulder: [38, 78],
        elbow: [32, 87],
        hand: [27, 79],
      },
      {
        head: [40, 60],
        neck: [46, 66],
        shoulder: [46, 66],
        elbow: [40, 76],
        hand: [35, 66],
      }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['neck', 'hip']],
    rig: [[[16, 88], [92, 88]]],
    loads: [{ at: 'hand', half: 4, anchor: [10, 44] }],
  },

  legRaise: {
    label: 'Gövde sabit; bacaklar birlikte kalkar',
    setup: [
      'Sırtüstü yat, elleri kalçanın yanına ya da altına koy.',
      'Beli yere yaklaştır, kaburgayı aşağı çek.',
      'Bacakları birleştir, dizleri hafif bükülü tut.',
    ],
    move: [
      'Bacakları birlikte yukarı kaldır, kalça hizasını geç.',
      'Kalkışta nefes ver; bel yerden kopmasın.',
      'Nefes alarak yavaş indir, yere değdirmeden tekrarla.',
    ],
    care: [
      'Bel çukurunun artması yükü karından bele taşır.',
      'Zor geliyorsa dizi daha çok bük, aralığı kısalt.',
    ],
    duration: 2600,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [18, 74],
        neck: [27, 77],
        hip: [54, 80],
        knee: [72, 82],
        ankle: [88, 84],
        shoulder: [27, 77],
        elbow: [29, 86],
        hand: [39, 88],
      },
      { knee: [58, 60], ankle: [60, 40] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['neck', 'hip']],
    rig: [[[10, 90], [94, 90]]],
  },

  hangingRaise: {
    label: 'Bara asılı; bacaklar öne doğru kalkar',
    setup: [
      'Bara omuz genişliğinde tutun, omuzları hafif aktif tut.',
      'Sallanmayı kes; gövde dik ve sabit başlasın.',
      'Kavrama zayıfsa kayış kullan.',
    ],
    move: [
      'Kalçayı hafif içe alıp bacakları öne yukarı kaldır.',
      'Kalkışta nefes ver; karın kısalarak çeksin.',
      'Nefes alarak yavaş indir, sallanmaya izin verme.',
    ],
    care: [
      'Sallanarak tekrar almak karnı devre dışı bırakır.',
      'Yalnızca kalçadan çekmek karın yerine kalça ön kasını çalıştırır.',
    ],
    duration: 2800,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [42, 28],
        neck: [48, 35],
        hip: [48, 58],
        knee: [48, 76],
        ankle: [48, 90],
        shoulder: [48, 35],
        elbow: [52, 23],
        hand: [51, 13],
      },
      { knee: [64, 56], ankle: [76, 43] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['neck', 'hip']],
    rig: [
      [[26, 10], [74, 10]],
      [[30, 10], [30, 4]],
      [[70, 10], [70, 4]],
    ],
  },

  twist: {
    label: 'Gövde yana döner; eller bir yandan diğerine geçer',
    setup: [
      'Otur, dizleri bük, gövdeyi hafif geriye yatır.',
      'Elleri göğüs önünde birleştir.',
      'Sırtı yuvarlamadan uzun tut, karnı sık.',
    ],
    move: [
      'Gövdeyi kaburgadan döndürerek elleri bir yana götür.',
      'Ortadan geçerken nefes ver, dönüşü kontrol et.',
      'Diğer yana geç; kalça yerinde kalsın.',
    ],
    care: [
      'Yalnızca kolları sallamak gövdeyi döndürmek değildir.',
      'Bel ağrısı varsa dönme yerine Pallof gibi anti-rotasyon seç.',
    ],
    duration: 2600,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [50, 20],
        neck: [50, 29],
        hip: [50, 58],
        shoulderL: [42, 32],
        shoulderR: [58, 32],
        elbowL: [40, 43],
        handL: [32, 48],
        elbowR: [57, 45],
        handR: [36, 50],
        kneeL: [40, 72],
        ankleL: [33, 86],
        kneeR: [60, 72],
        ankleR: [67, 86],
      },
      {
        elbowL: [43, 45],
        handL: [64, 50],
        elbowR: [60, 43],
        handR: [68, 48],
      }
    ),
    bones: [
      ['shoulderL', 'shoulderR'],
      ['shoulderL', 'elbowL'],
      ['elbowL', 'handL'],
      ['shoulderR', 'elbowR'],
      ['elbowR', 'handR'],
      ['hip', 'kneeL'],
      ['kneeL', 'ankleL'],
      ['hip', 'kneeR'],
      ['kneeR', 'ankleR'],
    ],
    accent: [['neck', 'hip']],
    rig: [[[16, 88], [84, 88]]],
    loads: [{ at: 'handL', half: 4, horizontal: true, anchor: [8, 12] }],
  },

  abWheel: {
    label: 'Gövde öne uzar, karın uzamaya karşı direnir',
    setup: [
      'Dizler yerde, tekerleği omuz hizasının altına yerleştir.',
      'Kalçayı sık, kaburgayı kapat, sırt hafif yuvarlak kalsın.',
      'Kolları omuzun tam altında kilitle.',
    ],
    move: [
      'Tekerleği ileri yuvarlarken gövdeyi uzat, nefesi al.',
      'Bel kavislenmeye başladığı yerde dur — orası senin aralığın.',
      'Karnı sıkarak geri topla ve nefesi ver.',
    ],
    care: [
      'Belin çökmesi bu hareketin tek gerçek riski; aralığı kısa tut.',
      'Kalçayı geri oturtup kolla çekmek karnı devre dışı bırakır.',
    ],
    duration: 3000,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [36, 46],
        neck: [43, 50],
        hip: [53, 64],
        knee: [62, 80],
        ankle: [78, 84],
        shoulder: [43, 50],
        elbow: [41, 62],
        hand: [39, 74],
      },
      {
        head: [21, 60],
        neck: [29, 62],
        hip: [50, 70],
        shoulder: [29, 62],
        elbow: [21, 70],
        hand: [13, 79],
      }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['neck', 'hip']],
    rig: [[[8, 88], [92, 88]]],
  },

  hollow: {
    label: 'Sırtüstü; kollar ve bacaklar uzun, bel yere yapışık',
    setup: [
      'Sırtüstü yat, kolları baş üstüne uzat.',
      'Beli yere yapıştır, kaburgayı aşağı çek.',
      'Bacakları birleştir ve hafif yukarı kaldır.',
    ],
    move: [
      'Omuz ve ayakları yerden ayır, gövdeyi tekne gibi tut.',
      'Nefesi küçük ve sürekli al — pozisyon bozulmasın.',
      'Zorlanınca kolları göğse çekerek kaldıracı kısalt.',
    ],
    care: [
      'Belin yerden kopması hareketi bitirir — orada dinlen.',
      'Nefes tutmak süreyi kısaltır; sakin nefes almaya çalış.',
    ],
    duration: 3200,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [30, 66],
        neck: [38, 68],
        hip: [62, 72],
        knee: [76, 68],
        ankle: [90, 64],
        shoulder: [38, 68],
        elbow: [28, 62],
        hand: [18, 58],
      },
      {
        head: [30, 62],
        neck: [38, 64],
        hip: [62, 70],
        knee: [76, 63],
        ankle: [90, 57],
        shoulder: [38, 64],
        elbow: [28, 57],
        hand: [18, 52],
      }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['neck', 'hip']],
    rig: [[[8, 88], [92, 88]]],
  },

  plank: {
    label: 'Gövde düz bir çizgi; kalça ne düşer ne kalkar',
    setup: [
      'Dirsekler omuzun tam altında, önkollar yerde.',
      'Topuktan kafaya düz hat kur; kalçayı ve karnı sık.',
      'Boyun uzun kalsın, bakış ellerin önünde.',
    ],
    move: [
      'Pozisyonu koruyarak sakin nefes al ver.',
      'Dirsekleri yere, topukları geriye doğru it.',
      'Hat bozulduğunda süreyi bitir.',
    ],
    care: [
      'Kalçanın düşmesi beli, havaya kalkması hareketi bozar.',
      'Süreyi uzatmak için hattan feragat etme; kısa ve düzgün daha iyi.',
    ],
    duration: 3400,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [24, 54],
        shoulder: [33, 60],
        hip: [58, 68],
        knee: [72, 76],
        ankle: [86, 84],
        elbow: [31, 84],
        hand: [40, 86],
      },
      { shoulder: [33, 58], hip: [58, 65], knee: [72, 74] }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
    ],
    accent: [['shoulder', 'hip']],
    rig: [[[16, 88], [92, 88]]],
  },

  sidePlank: {
    label: 'Yan duruş; kalça yukarı kalkar, üst kol tepeye bakar',
    setup: [
      'Yan yat, dirsek omzun tam altında olsun.',
      'Ayakları üst üste ya da önde arkada yerleştir.',
      'Üst kolu tavana doğru uzat.',
    ],
    move: [
      'Kalçayı yukarı kaldır, baştan ayağa düz hat kur.',
      'Pozisyonu koruyarak sakin nefes al ver.',
      'Kalça düşmeye başlayınca seti bitir.',
    ],
    care: [
      'Gövdenin öne ya da arkaya dönmesi yan karnı devre dışı bırakır.',
      'Omuz sıkıştıysa dizden destekli (kısa kaldıraç) sürümle çalış.',
    ],
    duration: 3200,
    head: { at: 'head', r: 5.5 },
    ...cycle(
      {
        head: [22, 42],
        shoulder: [32, 48],
        hip: [58, 68],
        knee: [72, 78],
        ankle: [86, 86],
        elbow: [30, 66],
        hand: [28, 84],
        elbowT: [37, 32],
        handT: [40, 17],
      },
      {
        hip: [58, 62],
        knee: [72, 72],
        ankle: [86, 80],
      }
    ),
    bones: [
      ['hip', 'knee'],
      ['knee', 'ankle'],
      ['shoulder', 'elbow'],
      ['elbow', 'hand'],
      ['shoulder', 'elbowT'],
      ['elbowT', 'handT'],
    ],
    accent: [['shoulder', 'hip']],
    rig: [[[8, 88], [92, 88]]],
  },

  /* --- Taşıma ------------------------------------------------------ */

  carry: {
    label: 'Omuzlar geride, adımlar kısa ve sabit',
    setup: [
      'Ağırlıkları yanda tut, kolları tam uzat.',
      'Göğsü aç, kürekleri geri çek, karnı sık.',
      'Bakış ileride, çene nötr.',
    ],
    move: [
      'Kısa ve kontrollü adımlarla yürü.',
      'Nefesi tutmadan, ritimli al ver.',
      'Kavrama açılmaya başlayınca seti bitir.',
    ],
    care: [
      'Omuzların öne çökmesi ve gövdenin yana yatması en sık hata.',
      'Ağırlığı bacağa çarptırarak yürümek dengeyi bozar.',
    ],
    duration: 2400,
    head: { at: 'head', r: 6 },
    ...cycle(
      {
        head: [50, 18],
        neck: [50, 26],
        hip: [50, 54],
        shoulderL: [42, 29],
        shoulderR: [58, 29],
        elbowL: [40, 43],
        handL: [39, 57],
        elbowR: [60, 43],
        handR: [61, 57],
        kneeL: [44, 72],
        ankleL: [40, 90],
        kneeR: [56, 72],
        ankleR: [60, 90],
      },
      {
        head: [50, 20],
        neck: [50, 28],
        hip: [50, 56],
        shoulderL: [42, 31],
        shoulderR: [58, 31],
        elbowL: [40, 45],
        handL: [39, 59],
        elbowR: [60, 45],
        handR: [61, 59],
        kneeL: [56, 70],
        ankleL: [62, 88],
        kneeR: [44, 74],
        ankleR: [38, 90],
      }
    ),
    bones: [
      ['shoulderL', 'shoulderR'],
      ['shoulderL', 'elbowL'],
      ['shoulderR', 'elbowR'],
      ['hip', 'kneeL'],
      ['kneeL', 'ankleL'],
      ['hip', 'kneeR'],
      ['kneeR', 'ankleR'],
    ],
    accent: [
      ['elbowL', 'handL'],
      ['elbowR', 'handR'],
    ],
    rig: [[[14, 92], [86, 92]]],
    loads: [
      { at: 'handL', half: 5, kind: 'dumbbell' },
      { at: 'handR', half: 5, kind: 'dumbbell' },
    ],
  },
};

export const ANIM_KEYS = Object.keys(SPECS) as AnimKey[];

/* ------------------------------------------------------------------ */
/* Hareket → kalıp eşlemesi                                           */
/* ------------------------------------------------------------------ */

/**
 * `(pattern, muscle)` ikilisinin yetmediği hareketler. Dikey çekişler,
 * dipsler, karın duruşları ve aynı kas için farklı kurulumu olan
 * izolasyonlar (preacher, hammer, oturarak calf…) yalnızca id'den ayrılır.
 */
const ID_ANIM: Record<string, AnimKey> = {
  // Dikey çekiş — pattern 'pull' tek başına yatay/dikey ayrımını vermiyor.
  latpulldown: 'pulldown',
  closelat: 'pulldown',
  widelat: 'pulldown',
  neutrallat: 'pulldown',
  onearmlat: 'pulldown',
  pullup: 'pulldown',
  chinup: 'pulldown',
  assistedpullup: 'pulldown',
  // Bara asılma: hareket yok, en yakın duruş barfiksin alt noktası.
  deadhang: 'pulldown',
  // Paralel bar / sehpa dipsleri.
  dips: 'dip',
  benchdip: 'dip',
  chestdip: 'dip',
  // Şınav kalıbına giren hareketler.
  pikepushup: 'pushup',
  // Dik çekiş — omuz/trapez, row değil.
  upright: 'uprightRow',
  uprightrow: 'uprightRow',
  // Arka omuz çekişleri — yatay row değil, dirsek yüksek çekiş.
  facepull: 'facePull',
  facepullband: 'facePull',
  reardelt: 'facePull',
  reardeltmachine: 'facePull',
  reversepecdeck: 'facePull',
  // Kol düz süpürme — pulldown değil.
  pullover: 'straightArm',
  straightarm: 'straightArm',
  // Omuz izolasyonu: önden kaldırış yanlamadan ayrı.
  frontraise: 'frontRaise',
  // Biceps kurulumları.
  preacher: 'preacherCurl',
  spidercurl: 'preacherCurl',
  hammer: 'hammerCurl',
  inclinecurl: 'inclineCurl',
  concentration: 'concentrationCurl',
  // Önkol — bilek hareketi, curl değil.
  wristcurl: 'wristCurl',
  reversewrist: 'wristCurl',
  // Triceps kurulumları.
  overheadext: 'overheadExt',
  overheadcable: 'overheadExt',
  skullcrusher: 'skullCrusher',
  jmpress: 'skullCrusher',
  kickback: 'tricepsKickback',
  // Arka bacak: yatarak ve oturarak curl ayrı, nordic ayrı.
  legcurl: 'legCurl',
  seatedlegcurl: 'legCurlSeated',
  nordic: 'nordic',
  // Kalça izolasyonları.
  cablekickback: 'kickback',
  abduction: 'abduction',
  bandwalk: 'abduction',
  // Baldır kurulumları.
  seatedcalf: 'calfSeated',
  legpresscalf: 'calfLegPress',
  singlecalf: 'calfSingle',
  // Karın: her duruş kendi kalıbında.
  plank: 'plank',
  sideplank: 'sidePlank',
  birddog: 'plank',
  palloff: 'plank',
  hollowhold: 'hollow',
  deadbug: 'hollow',
  abwheel: 'abWheel',
  legraise: 'hangingRaise',
  toestobar: 'hangingRaise',
  lyingLegRaise: 'legRaise',
  russiantwist: 'twist',
  bicyclecrunch: 'twist',
  woodchop: 'twist',
};

/**
 * Harekete uygun animasyon kalıbını seçer. Kardiyo hareketlerinde
 * animasyon gösterilmez — çöp adamın koşması bilgi taşımıyor.
 */
export function animFor(ex: ExerciseDef): AnimKey | null {
  if (ex.muscle === 'cardio') return null;

  const byId = ID_ANIM[ex.id];
  if (byId) return byId;

  switch (ex.pattern) {
    case 'push':
      if (ex.muscle === 'shoulder') return 'overheadPress';
      if (ex.muscle === 'triceps') return ex.equipment === 'bodyweight' ? 'dip' : 'benchPress';
      return ex.equipment === 'bodyweight' ? 'pushup' : 'benchPress';

    case 'pull':
      // Dikey çekişler ID_ANIM'de; kalanı yatay çekiş gibi çalışır.
      return ex.muscle === 'trap' ? 'shrug' : 'row';

    case 'squat':
      return 'squat';

    case 'hinge':
      // Kalça odaklı menteşe köprü/thrust gibi görünür; kalanı öne eğilme.
      return ex.muscle === 'glute' ? 'hipThrust' : 'hinge';

    case 'lunge':
      return 'lunge';

    case 'carry':
      return 'carry';

    case 'core':
      return 'crunch';

    case 'isolation':
      switch (ex.muscle) {
        case 'chest':
          return 'chestFly';
        case 'back':
          return 'straightArm';
        case 'trap':
          return 'shrug';
        case 'shoulder':
          return 'lateralRaise';
        case 'biceps':
        case 'forearm':
          return 'curl';
        case 'triceps':
          return 'tricepsPush';
        case 'quad':
          return 'legExt';
        case 'ham':
          return 'legCurl';
        case 'glute':
          return 'kickback';
        case 'calf':
          return 'calfRaise';
        case 'core':
          return 'crunch';
      }
      return 'squat';
  }
  // Pattern birliği genişlerse çöp adam yine de çizilsin.
  return 'squat';
}

/* ------------------------------------------------------------------ */
/* Donanım katmanı                                                     */
/* ------------------------------------------------------------------ */

/**
 * Yükün nasıl çizileceği. Kalıp yalnızca yükün yerini söyler; bant,
 * kablo ve makinede plaka çizilmez — çünkü "bantla göğüs press" ile
 * "dambılla göğüs press" aynı görünmemeli.
 */
type LoadStyle = 'plates' | 'band' | 'cable' | 'stack' | 'none';

function loadStyleFor(equipment: Equipment): LoadStyle {
  switch (equipment) {
    case 'band':
      return 'band';
    case 'cable':
      return 'cable';
    case 'machine':
      return 'stack';
    case 'bodyweight':
      return 'none';
    default:
      // barbell, dumbbell, kettlebell → plakalı çubuk.
      return 'plates';
  }
}

/** Çıpa verilmemişse yükü gövdeden uzağa, tuvalin kenarına doğru uzat. */
function fallbackAnchor(spec: Spec, at: string): Pt {
  const p = spec.a[at] ?? [50, 50];
  const center = spec.a.hip ?? spec.a.neck ?? [50, 50];
  const dx = p[0] - center[0];
  const dy = p[1] - center[1];
  const len = Math.max(Math.hypot(dx, dy), 0.001);
  const clamp = (v: number) => Math.max(6, Math.min(94, v));
  return [clamp(p[0] + (dx / len) * 34), clamp(p[1] + (dy / len) * 34)];
}

/* ------------------------------------------------------------------ */
/* Denetim                                                             */
/* ------------------------------------------------------------------ */

/** Kolun tam zinciri (omuz → dirsek → el) hangi eklerle aranacak. */
const ARM_SUFFIXES = ['', 'L', 'R', 'F', 'B', 'T', 'W'];

/**
 * Kalıpların iç tutarlılığını denetler: her kemik ve her ağırlık, iki duruşta
 * da var olan bir ekleme bağlanmalı; her kalıpta kol bulunmalı; döngü
 * 5 saniyeyi aşmamalı. Boş dizi dönerse sorun yok.
 * Doğrulama betikleri için dışa açıldı; arayüz bunu çağırmaz.
 */
export function validateSpecs(): string[] {
  const issues: string[] = [];
  (Object.keys(SPECS) as AnimKey[]).forEach((key) => {
    const spec = SPECS[key];
    const check = (name: string, where: string) => {
      if (!spec.a[name] || !spec.b[name]) issues.push(`${key}: ${where} → eksik eklem "${name}"`);
    };
    const links = [...spec.bones, ...(spec.accent ?? [])];
    links.forEach(([p, q]) => {
      check(p, 'bones');
      check(q, 'bones');
    });
    (spec.loads ?? []).forEach((l) => check(l.at, 'loads'));
    check(spec.head.at, 'head');
    if (spec.duration > 5000) issues.push(`${key}: döngü 5 saniyeden uzun`);

    // Kolsuz çöp adam olmayacak: en az bir tam kol zinciri çizilmeli.
    const has = (p: string, q: string) =>
      links.some(([x, y]) => (x === p && y === q) || (x === q && y === p));
    const armOk = ARM_SUFFIXES.some(
      (sfx) =>
        spec.a[`shoulder${sfx}`] &&
        spec.a[`elbow${sfx}`] &&
        spec.a[`hand${sfx}`] &&
        has(`shoulder${sfx}`, `elbow${sfx}`) &&
        has(`elbow${sfx}`, `hand${sfx}`)
    );
    if (!armOk) issues.push(`${key}: kol eksik (omuz → dirsek → el zinciri yok)`);

    // Gövde merkezden çiziliyor; kalıpta gövdeyi taşıyacak eklem çifti olmalı.
    const torso = torsoPair(spec);
    if (!torso) issues.push(`${key}: gövde çizilemiyor (neck/shoulder + hip yok)`);
  });
  return issues;
}

/**
 * Hareket adı ile animasyonun çelişmediğini denetler. Arayüz çağırmaz;
 * havuz büyüdükçe eşlemenin kaymadığını görmek için vardır.
 */
export function auditAnimMapping(): string[] {
  const issues: string[] = [];
  // Ad kalıbı → kabul edilebilir animasyonlar.
  const rules: { test: RegExp; allow: AnimKey[] }[] = [
    { test: /şınav/i, allow: ['pushup', 'row', 'dip'] },
    { test: /\bfly\b|pec deck/i, allow: ['chestFly', 'facePull'] },
    { test: /pulldown|barfiks|asılma/i, allow: ['pulldown', 'straightArm'] },
    { test: /face pull/i, allow: ['facePull'] },
    { test: /\brow\b|kürek/i, allow: ['row', 'uprightRow', 'pulldown'] },
    { test: /upright row/i, allow: ['uprightRow'] },
    { test: /shrug/i, allow: ['shrug'] },
    { test: /curl/i, allow: [
        'curl',
        'preacherCurl',
        'hammerCurl',
        'inclineCurl',
        'concentrationCurl',
        'wristCurl',
        'legCurl',
        'legCurlSeated',
        'nordic',
      ] },
    { test: /calf/i, allow: ['calfRaise', 'calfSeated', 'calfLegPress', 'calfSingle'] },
    { test: /plank/i, allow: ['plank', 'sidePlank'] },
    { test: /squat/i, allow: ['squat', 'lunge'] },
    { test: /lunge/i, allow: ['lunge'] },
    { test: /press/i, allow: [
        'benchPress',
        'overheadPress',
        'pushup',
        'squat',
        'plank',
        'calfLegPress',
        'skullCrusher',
        'chestFly',
      ] },
    { test: /dip/i, allow: ['dip'] },
    { test: /thrust|bridge|frog/i, allow: ['hipThrust'] },
    { test: /deadlift|good morning|swing|rack pull|ekstansiyon/i, allow: ['hinge'] },
    { test: /pushdown|skull|kickback/i, allow: ['tricepsPush', 'skullCrusher', 'tricepsKickback', 'kickback'] },
    { test: /lateral raise/i, allow: ['lateralRaise', 'abduction'] },
    { test: /bacak kaldırma|leg raise|toes to bar/i, allow: ['legRaise', 'hangingRaise'] },
    { test: /twist|wood chop|bisiklet mekik/i, allow: ['twist'] },
    { test: /mekik|crunch/i, allow: ['crunch', 'twist'] },
  ];

  EXERCISES.forEach((ex) => {
    const key = animFor(ex);
    if (ex.muscle === 'cardio') {
      if (key) issues.push(`${ex.id}: kardiyo hareketinde animasyon var (${key})`);
      return;
    }
    if (!key) {
      issues.push(`${ex.id}: animasyon bulunamadı`);
      return;
    }
    if (!SPECS[key]) {
      issues.push(`${ex.id}: tanımsız kalıp "${key}"`);
      return;
    }
    rules.forEach((rule) => {
      if (rule.test.test(ex.name) && !rule.allow.includes(key)) {
        issues.push(`${ex.id} ("${ex.name}") → ${key}: ad ile animasyon uyuşmuyor`);
      }
    });
  });
  return issues;
}

/* ------------------------------------------------------------------ */
/* Çizim bileşenleri                                                   */
/* ------------------------------------------------------------------ */

/** Gövde olarak çizilecek eklem çifti — her kalıpta merkezden bulunur. */
function torsoPair(spec: Spec): Bone | null {
  if (!spec.a.hip || !spec.b.hip) return null;
  if (spec.a.neck && spec.b.neck) return ['neck', 'hip'];
  if (spec.a.shoulder && spec.b.shoulder) return ['shoulder', 'hip'];
  return null;
}

const samePair = (x: Bone, y: Bone) =>
  (x[0] === y[0] && x[1] === y[1]) || (x[0] === y[1] && x[1] === y[0]);

function Bones({
  t,
  spec,
  list,
  color,
  width,
}: {
  t: Animated.Value;
  spec: Spec;
  list: Bone[];
  color: string;
  width: number;
}) {
  return (
    <>
      {list.map(([p, q], i) => {
        const a1 = spec.a[p];
        const a2 = spec.a[q];
        const b1 = spec.b[p];
        const b2 = spec.b[q];
        if (!a1 || !a2 || !b1 || !b2) return null;
        return (
          <AnimatedLine
            key={`${p}-${q}-${i}`}
            x1={lerp(t, a1[0], b1[0])}
            y1={lerp(t, a1[1], b1[1])}
            x2={lerp(t, a2[0], b2[0])}
            y2={lerp(t, a2[1], b2[1])}
            {...strokeOf(color, width)}
          />
        );
      })}
    </>
  );
}

/**
 * Eldeki yükün donanıma göre çizimi. Plakalı çubuk, bant, kablo ve
 * makine yığını aynı `loads` tanımından türer — kalıp başına ayrı kod yok.
 */
function Hardware({
  t,
  spec,
  style,
  equipment,
  line,
  rigOpacity,
}: {
  t: Animated.Value;
  spec: Spec;
  style: LoadStyle;
  equipment: Equipment;
  line: string;
  rigOpacity: number;
}) {
  const loads = spec.loads ?? [];
  if (style === 'none' || !loads.length) return null;

  return (
    <>
      {loads.map((load, i) => {
        const a = spec.a[load.at];
        const b = spec.b[load.at];
        if (!a || !b) return null;

        /* --- Plakalı çubuk: ince gri çubuk + iki ucunda disk --------- */
        if (style === 'plates') {
          // Çubuğun biçimini hareketin donanımı belirler: tek elde tutulan
          // halter uzun çubuk, kalan her şey kısa dambıl olur. `load.kind`
          // yalnızca kalıbın hangi ölçüyle yazıldığını söyler.
          const specBar = load.kind === 'barbell';
          const kind = equipment === 'barbell' && loads.length === 1 ? 'barbell' : 'dumbbell';
          const half =
            kind === 'barbell'
              ? specBar
                ? load.half
                : load.half * 1.9
              : specBar
                ? load.half * 0.45
                : load.half;
          const plate = load.plate ?? (kind === 'barbell' ? 4.2 : 2.8);
          const dx = load.horizontal ? half : 0;
          const dy = load.horizontal ? 0 : half;
          return (
            <React.Fragment key={`load-${i}`}>
              <AnimatedLine
                x1={lerp(t, a[0], b[0], -dx)}
                y1={lerp(t, a[1], b[1], -dy)}
                x2={lerp(t, a[0], b[0], dx)}
                y2={lerp(t, a[1], b[1], dy)}
                strokeOpacity={0.55}
                {...strokeOf(line, 2.2)}
              />
              <AnimatedCircle
                cx={lerp(t, a[0], b[0], -dx)}
                cy={lerp(t, a[1], b[1], -dy)}
                r={plate}
                {...strokeOf(line, 1.8)}
              />
              <AnimatedCircle
                cx={lerp(t, a[0], b[0], dx)}
                cy={lerp(t, a[1], b[1], dy)}
                r={plate}
                {...strokeOf(line, 1.8)}
              />
            </React.Fragment>
          );
        }

        /* --- Bant / kablo / makine: elden sabit bir çıpaya giden hat -- */
        const anchor = load.anchor ?? spec.anchor ?? fallbackAnchor(spec, load.at);
        const sag = style === 'band' ? 7 : style === 'cable' ? 3 : 0;
        const bend = (p: Pt): Pt => {
          const vx = anchor[0] - p[0];
          const vy = anchor[1] - p[1];
          const len = Math.max(Math.hypot(vx, vy), 0.001);
          return [(p[0] + anchor[0]) / 2 - (vy / len) * sag, (p[1] + anchor[1]) / 2 + (vx / len) * sag];
        };
        const midA = bend(a);
        const midB = bend(b);
        const width = style === 'band' ? 2.3 : 1.5;
        const opacity = style === 'band' ? 0.8 : 0.6;
        // Makine yığını: çıpadan tuvalin içine doğru üç kısa plaka çizgisi.
        const toCenter = (() => {
          const vx = 50 - anchor[0];
          const vy = 50 - anchor[1];
          const len = Math.max(Math.hypot(vx, vy), 0.001);
          return [vx / len, vy / len] as Pt;
        })();

        return (
          <React.Fragment key={`load-${i}`}>
            <AnimatedLine
              x1={lerp(t, a[0], b[0])}
              y1={lerp(t, a[1], b[1])}
              x2={lerp(t, midA[0], midB[0])}
              y2={lerp(t, midA[1], midB[1])}
              strokeOpacity={opacity}
              {...strokeOf(line, width)}
            />
            <AnimatedLine
              x1={lerp(t, midA[0], midB[0])}
              y1={lerp(t, midA[1], midB[1])}
              x2={anchor[0]}
              y2={anchor[1]}
              strokeOpacity={opacity}
              {...strokeOf(line, width)}
            />
            {style === 'cable' ? (
              <Circle
                cx={anchor[0]}
                cy={anchor[1]}
                r={3}
                strokeOpacity={rigOpacity}
                {...strokeOf(line, 1.6)}
              />
            ) : null}
            {style === 'stack'
              ? [3.5, 7, 10.5].map((k, j) => (
                  <Line
                    key={`stack-${i}-${j}`}
                    x1={anchor[0] + toCenter[0] * k - 4.5}
                    y1={anchor[1] + toCenter[1] * k}
                    x2={anchor[0] + toCenter[0] * k + 4.5}
                    y2={anchor[1] + toCenter[1] * k}
                    strokeOpacity={rigOpacity}
                    {...strokeOf(line, 1.8)}
                  />
                ))
              : null}
            {style === 'band' ? (
              <Line
                x1={anchor[0] - 4}
                y1={anchor[1]}
                x2={anchor[0] + 4}
                y2={anchor[1]}
                strokeOpacity={rigOpacity}
                {...strokeOf(line, 1.8)}
              />
            ) : null}
          </React.Fragment>
        );
      })}
    </>
  );
}

/**
 * Sürekli dönen animasyon. Ekran listelerinde ve kartlarda doğrudan
 * kullanılabilir; dış ölçü `size`, iç tuval her zaman 100×100.
 * Kardiyo hareketlerinde hiç çizmez.
 */
export function ExerciseAnim({ exercise, size = 96 }: { exercise: ExerciseDef; size?: number }) {
  const key = useMemo(() => animFor(exercise), [exercise]);
  const spec = key ? SPECS[key] : null;
  const t = useLoop(spec?.duration ?? 2400);
  const line = colors.text;
  const accent = colors.accent;
  // Donanım çizgileri açık temada daha çok batıyor, orada biraz daha soluk.
  const rigOpacity = colors.scheme === 'light' ? 0.3 : 0.42;

  if (!spec) return null;

  const torso = torsoPair(spec);
  const accentList = spec.accent ?? [];
  // Gövde merkezden çizildiği için uzuv listelerinden çıkarılır.
  const torsoAccented = torso ? accentList.some((p) => samePair(p, torso)) : false;
  const limbs = torso ? spec.bones.filter((p) => !samePair(p, torso)) : spec.bones;
  const accents = torso ? accentList.filter((p) => !samePair(p, torso)) : accentList;
  const head = spec.a[spec.head.at];
  const headB = spec.b[spec.head.at];

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {(spec.rig ?? []).map(([p, q], i) => (
        <Line
          key={`rig-${i}`}
          x1={p[0]}
          y1={p[1]}
          x2={q[0]}
          y2={q[1]}
          strokeOpacity={rigOpacity}
          {...strokeOf(line, 1.9)}
        />
      ))}
      {torso ? (
        <Bones
          t={t}
          spec={spec}
          list={[torso]}
          color={torsoAccented ? accent : line}
          width={TORSO_W}
        />
      ) : null}
      <Bones t={t} spec={spec} list={limbs} color={line} width={LIMB_W} />
      <Bones t={t} spec={spec} list={accents} color={accent} width={LIMB_W + 0.3} />
      <Hardware
        t={t}
        spec={spec}
        style={loadStyleFor(exercise.equipment)}
        equipment={exercise.equipment}
        line={line}
        rigOpacity={rigOpacity}
      />
      {head && headB ? (
        <AnimatedCircle
          cx={lerp(t, head[0], headB[0])}
          cy={lerp(t, head[1], headB[1])}
          r={spec.head.r}
          {...strokeOf(line, 2.1)}
        />
      ) : null}
    </Svg>
  );
}

/* ------------------------------------------------------------------ */
/* Tam ekran gösterim                                                  */
/* ------------------------------------------------------------------ */

const s = themedStyles((c) => ({
  sheet: {
    flex: 1,
    backgroundColor: c.bgElevated,
    paddingHorizontal: 20,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  title: {
    flex: 1,
    color: c.text,
    fontSize: 20,
    fontWeight: '700',
  },
  close: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingBottom: 24,
  },
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  muscle: {
    color: c.accent,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  label: {
    color: c.text,
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
    marginTop: 10,
  },
  section: {
    marginTop: 20,
    // Açık temada kart zemini daha açık olduğu için ayırıcı çizgi kalıyor.
    borderTopWidth: 1,
    borderTopColor: c.border,
    paddingTop: 14,
  },
  sectionTitle: {
    color: c.text,
    // Açık temada başlık tonu biraz daha koyu kalmalı ki okunur olsun.
    opacity: c.scheme === 'light' ? 0.78 : 0.62,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  dot: {
    color: c.accent,
    fontSize: 14,
    lineHeight: 21,
  },
  item: {
    flex: 1,
    color: c.text,
    opacity: 0.85,
    fontSize: 14,
    lineHeight: 21,
  },
  note: {
    color: c.text,
    opacity: 0.68,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 14,
  },
  hint: {
    color: c.text,
    opacity: 0.5,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 18,
  },
}));

/** Madde madde açıklama bloğu. */
function Section({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <View style={s.section}>
      <Text style={s.sectionTitle}>{title}</Text>
      {items.map((line, i) => (
        <View key={i} style={s.row}>
          <Text style={s.dot}>•</Text>
          <Text style={s.item}>{line}</Text>
        </View>
      ))}
    </View>
  );
}

/**
 * Kalıbın açıklama metni, geçerli dilde. SPECS içindeki Türkçe metin kaynak ve
 * yedektir; çeviriler `sport.anim.<kalıp>.<label|setup|move|care>[.<sıra>]`.
 */
function specText(key: AnimKey, part: 'label' | 'setup' | 'move' | 'care', i: number, fallback: string): string {
  const k = part === 'label' ? `sport.anim.${key}.label` : `sport.anim.${key}.${part}.${i}`;
  return hasKey(k) ? t(k) : fallback;
}

/** "i" tuşuna basınca açılan tam ekran gösterim. */
export function ExerciseAnimSheet({
  exercise,
  onClose,
}: {
  exercise: ExerciseDef;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const key = animFor(exercise);
  const spec = key ? SPECS[key] : null;
  const stage = Math.min(width - 72, 280);

  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[s.sheet, { paddingTop: insets.top + 10 }]}>
        <View style={s.bar}>
          <Text style={s.title} numberOfLines={2}>
            {exerciseName(exercise.name)}
          </Text>
          <Pressable
            onPress={onClose}
            hitSlop={12}
            style={s.close}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
          >
            <Svg width={22} height={22} viewBox="0 0 24 24">
              <Path d="M6 6l12 12M18 6L6 18" {...strokeOf(colors.text, 1.9)} />
            </Svg>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={[s.body, { paddingBottom: insets.bottom + 24 }]}
          showsVerticalScrollIndicator={false}
        >
          {spec ? (
            <View style={s.stage}>
              <ExerciseAnim exercise={exercise} size={stage} />
            </View>
          ) : null}
          <Text style={s.muscle}>{MUSCLE_LABELS[exercise.muscle]}</Text>
          {spec && key ? <Text style={s.label}>{specText(key, 'label', 0, spec.label)}</Text> : null}
          {spec && key ? (
            <Section
              title={t('sport.anim.setup')}
              items={spec.setup.map((x, i) => specText(key, 'setup', i, x))}
            />
          ) : null}
          {spec && key ? (
            <Section
              title={t('sport.anim.move')}
              items={spec.move.map((x, i) => specText(key, 'move', i, x))}
            />
          ) : null}
          {spec && key ? (
            <Section
              title={t('sport.anim.care')}
              items={spec.care.map((x, i) => specText(key, 'care', i, x))}
            />
          ) : null}
          {exercise.note ? <Text style={s.note}>{exerciseNote(exercise)}</Text> : null}
          {spec ? <Text style={s.hint}>{t('sport.anim.hint')}</Text> : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

/**
 * Hareketin yanındaki "i" düğmesi: basınca çizgi animasyonunu açar.
 * Program satırları yalnızca ad taşıdığı için ad da kabul edilir; havuzda
 * karşılığı olmayan (elle eklenmiş) ve kardiyo hareketlerinde hiç çizilmez.
 */
export function ExerciseInfo({
  name,
  exercise,
  size = 22,
}: {
  name?: string;
  exercise?: ExerciseDef;
  size?: number;
}) {
  const [open, setOpen] = React.useState(false);
  const ex = exercise ?? (name ? exerciseByName(name) : undefined);
  if (!ex || !animFor(ex)) return null;
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={t('sport.anim.howA11y', { name: exerciseName(ex.name) })}
        style={({ pressed }) => [
          infoStyles.btn,
          { width: size, height: size, borderRadius: size / 2 },
          pressed && { opacity: 0.6 },
        ]}
      >
        <Text style={infoStyles.mark}>i</Text>
      </Pressable>
      {open ? <ExerciseAnimSheet exercise={ex} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

const infoStyles = themedStyles((c) => ({
  btn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.cardAlt,
  },
  mark: { color: c.accent, fontSize: 12, fontWeight: '900', fontStyle: 'italic' },
}));


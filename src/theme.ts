export type ShadowStyle = {
  shadowColor: string;
  shadowOpacity: number;
  shadowRadius: number;
  shadowOffset: { width: number; height: number };
  elevation: number;
};

export type Palette = {
  /** Zemin açık mı koyu mu — durum çubuğu ve gölge buna göre seçilir. */
  scheme: 'dark' | 'light';
  bg: string;
  bgElevated: string;
  card: string;
  cardAlt: string;
  border: string;
  text: string;
  textDim: string;
  textFaint: string;
  /** Kart gölgesi; açık zeminde daha hafif. */
  shadow: ShadowStyle;
  /** Ana vurgu rengi. */
  accent: string;
  /** Dolu düğme zemini. */
  accentDeep: string;
  /** Vurgunun saydam hâli — seçili zeminler için. */
  accentSoft: string;
  /** Vurgu zemininin üstündeki yazı rengi (açık renkte koyu, koyuda beyaz). */
  onAccent: string;
  /** Gradyanlarda sırayla kullanılan renkler. */
  gradient: string[];
  /**
   * Temadan bağımsız açık ve koyu: çizimlerde her zaman açık kalması gereken
   * yüzeyler (ör. göz akı) ve her zaman koyu kalması gerekenler (göz bebeği).
   */
  paper: string;
  ink: string;
  good: string;
  bad: string;
  warn: string;
  violet: string;
  /** Başarım rozeti seviyeleri: bronzdan elmasa. */
  medal: Record<MedalTier, string>;
};

export type MedalTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';

/** Rozet renkleri. Açık temada beyaz kart üstünde seçilsin diye koyulaştırıldı. */
const MEDALS: Record<'dark' | 'light', Record<MedalTier, string>> = {
  dark: { bronze: '#D08B52', silver: '#C4CCD8', gold: '#F2C94C', platinum: '#8FE3D6', diamond: '#9CC8FF' },
  light: { bronze: '#9A5524', silver: '#6B7787', gold: '#9A7100', platinum: '#1E8A7B', diamond: '#2F6FD0' },
};

/** Tek bir tema ekseni kaldı: gece ve gündüz. */
export type Scheme = 'dark' | 'light';

/** Uygulama koyu kurulur; kullanıcı ayarlardan gündüze geçer. */
export const DEFAULT_SCHEME: Scheme = 'dark';

export const SCHEMES: { key: Scheme; label: string; hint: string }[] = [
  { key: 'dark', label: 'Gece', hint: 'Koyu çivit zemin, düşük ışıkta göz yormaz' },
  { key: 'light', label: 'Gündüz', hint: 'Beyaz zemin, aydınlık ortamda okunur' },
];

export function isScheme(v: unknown): v is Scheme {
  return v === 'dark' || v === 'light';
}

type Surfaces = Pick<
  Palette,
  'bg' | 'bgElevated' | 'card' | 'cardAlt' | 'border' | 'text' | 'textDim' | 'textFaint'
>;

const SURFACES: Record<Scheme, Surfaces> = {
  // Derin çivit-mor: deniz yeşili vurgunun tamamlayıcısı, zemine enerji
  // katıyor. Eski doygun lacivertten daha sıcak ve daha az parlak.
  dark: {
    bg: '#13122A',
    bgElevated: '#1B1937',
    card: '#1E1C3D',
    cardAlt: '#27244B',
    border: '#36325E',
    text: '#ECEBFA',
    textDim: '#AFAACF',
    textFaint: '#7A76A0',
  },
  light: {
    bg: '#F4F7FC',
    bgElevated: '#FFFFFF',
    card: '#FFFFFF',
    cardAlt: '#EAF0F9',
    border: '#D7E0EE',
    text: '#0D1726',
    textDim: '#4E5F7A',
    textFaint: '#8192A8',
  },
};

/**
 * Canlı vurgu rengi. Gece parlak camgöbeği; gündüz aynı ailenin koyusu —
 * `accent` yazı rengi olarak da kullanıldığı için beyaz kart üstünde
 * 5:1'in üstünde kalması gerekiyor, parlak ton 3,7:1'de kalıyordu.
 */
const ACCENTS: Record<Scheme, { accent: string; gradient: string[] }> = {
  // Neon camgöbeği yerine yumuşak deniz yeşili; kartta 7:1'in üstünde.
  dark: { accent: '#5BC0BE', gradient: ['#5BC0BE', '#7C9CF5', '#E79BC3'] },
  light: { accent: '#0E7490', gradient: ['#0E7490', '#4338CA', '#BE185D'] },
};


function clamp255(n: number) {
  return Math.min(255, Math.max(0, Math.round(n)));
}

function rgbOf(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full.slice(0, 6), 16);
  if (!Number.isFinite(n)) return [56, 189, 248];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const hexOf = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => clamp255(v).toString(16).padStart(2, '0')).join('');

/** Rengi siyaha doğru karartır (0 = aynı, 1 = siyah). */
export function darken(hex: string, amount: number): string {
  const [r, g, b] = rgbOf(hex);
  return hexOf(r * (1 - amount), g * (1 - amount), b * (1 - amount));
}

/** Rengi belirtilen saydamlıkla döndürür. */
export function alpha(hex: string, a: number): string {
  const [r, g, b] = rgbOf(hex);
  return `rgba(${r},${g},${b},${a})`;
}

/** Göz tarafından algılanan parlaklık (0–1). */
export function luminance(hex: string): number {
  const [r, g, b] = rgbOf(hex);
  const f = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

const ON_DARK = '#0A1626';
const ON_LIGHT = '#F4FAFF';

/**
 * Renkli zeminin üstüne koyu mu açık mı yazılacağını kontrast oranına göre
 * seçer. Göz kararı bir parlaklık eşiği zeytin/amber gibi orta tonlarda
 * okunmayan yazı üretiyordu.
 */
export function readableOn(background: string): string {
  const l = luminance(background);
  const withDark = (l + 0.05) / (luminance(ON_DARK) + 0.05);
  const withLight = (luminance(ON_LIGHT) + 0.05) / (l + 0.05);
  return withDark >= withLight ? ON_DARK : ON_LIGHT;
}

/**
 * Durum renkleri zemine göre değişir: koyu zeminde parlak tonlar okunur,
 * açık zeminde okunmaz (beyazda 1.6–2.8:1). Açık tema için koyulaştırılmış
 * karşılıkları kullanıyoruz; hepsi kart üstünde 5:1'in üstünde.
 */
const STATUS = {
  dark: { good: '#5CCB91', bad: '#EF7D7D', warn: '#E8B65A', violet: '#A99BF0' },
  light: { good: '#0F7A52', bad: '#C2322F', warn: '#8A5A00', violet: '#6D4ACC' },
};

/** Açık zeminde siyah gölge leke gibi duruyor; daha hafif ve maviye çalan. */
const SHADOWS: Record<'dark' | 'light', ShadowStyle> = {
  dark: {
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  light: {
    shadowColor: '#1B2A4A',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
};

/** Şemadan tam paleti üretir. */
export function paletteFor(scheme: Scheme = DEFAULT_SCHEME): Palette {
  const { accent, gradient } = ACCENTS[scheme];
  // Dolu düğmeler ana rengin koyusu olsun — vurgu yazısıyla aynı tonda
  // kalınca düğme kenarı zeminde kayboluyordu.
  const accentDeep = darken(accent, 0.12);

  return {
    scheme,
    ...SURFACES[scheme],
    shadow: SHADOWS[scheme],
    accent,
    accentDeep,
    accentSoft: alpha(accent, 0.16),
    onAccent: readableOn(accentDeep),
    gradient,
    paper: ON_LIGHT,
    ink: ON_DARK,
    ...STATUS[scheme],
    medal: MEDALS[scheme],
  };
}

/** Varsayılan palet. Tema duyarlı yerlerde `usePalette()` kullanılır. */
export const colors = paletteFor();

export const space = (n: number) => n * 4;

export const radius = {
  sm: 10,
  md: 16,
  lg: 22,
};

/**
 * Koyu tema gölgesi — tema duyarlı olmayan yerler için. Bileşenlerde
 * `colors.shadow` kullanılır, o seçili zemine göre değişir.
 */
export const shadow = SHADOWS.dark;

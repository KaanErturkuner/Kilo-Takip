import React from 'react';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { FOCUS_VIEW, FocusKey } from '../focusAreas';
import { colors } from '../themeContext';

/**
 * Vücut silüeti ve kas haritası. Ön ya da arka yüz odağa göre seçilir; odağın
 * kasları vurgu rengiyle dolar, diğer kaslar yalnızca ince çizgiyle görünür.
 *
 * Çizim tek yarım (sol taraf) olarak yazılır; sağ taraf `mirrorD` ile x → 200 − x
 * alınarak üretilir. Yollar yalnızca mutlak komutlar (M, L, C, Z) içerir; bu yüzden
 * sayılar çift çift koordinat olarak okunur.
 */

const VB_W = 200;
const VB_H = 430;

/** Sağ yarı: her x koordinatını 200 − x yapar. */
function mirrorD(d: string): string {
  let i = 0;
  return d.replace(/-?\d+(?:\.\d+)?/g, (n) => {
    const v = i++ % 2 === 0 ? VB_W - Number(n) : Number(n);
    return String(v);
  });
}

/** Gövde dış hattı (sol yarı, boyun merkezinden ayak merkezine, iç bacak dahil). */
const OUTLINE =
  'M100 76 L90 78 C78 82 66 86 58 92 C48 97 42 104 40 114 C37 130 36 158 36 184 C36 206 38 230 40 250 ' +
  'C40 262 36 276 38 288 C40 296 48 296 50 288 C52 272 52 256 53 246 C55 226 58 200 60 184 C62 168 64 146 66 132 ' +
  'C67 126 68 122 70 120 C70 140 74 160 76 180 C77 196 72 206 70 218 C68 226 66 234 66 246 C64 268 66 290 70 312 ' +
  'C72 326 68 336 66 350 C64 366 74 384 80 398 C82 406 80 414 76 418 C84 422 94 420 96 418 C94 408 92 398 92 386 ' +
  'C92 370 94 356 94 344 C92 330 88 320 88 312 C88 290 86 266 92 248 C94 242 98 240 100 240 L100 76 Z';

/** Kas yolları (sol yarı). `front` ya da `back` yüzüne aittir. */
const MUSCLE_D = {
  pec: 'M100 102 C92 96 78 95 66 100 C60 104 58 116 62 124 C70 132 86 134 100 126 Z',
  delt: 'M68 100 C58 90 46 90 40 102 C38 112 40 122 50 124 C58 120 66 114 68 104 Z',
  bicep: 'M56 128 C50 132 48 144 48 156 C48 168 50 176 54 178 C58 170 60 158 60 146 C60 136 60 130 56 128 Z',
  forearm: 'M50 184 C46 196 44 214 44 236 L48 238 C50 216 54 198 58 186 Z',
  abs: 'M100 134 C94 138 92 148 92 164 C92 180 92 192 96 202 L100 204 Z',
  obl: 'M76 140 C84 148 88 172 86 200 C82 208 76 206 72 200 C70 180 70 158 76 140 Z',
  quad: 'M96 246 C84 246 72 256 68 276 C66 292 68 304 74 312 C82 316 88 312 90 300 C92 284 94 262 96 246 Z',
  trap: 'M100 70 C90 74 76 82 60 92 C70 100 86 116 100 134 Z',
  lat: 'M60 112 C62 140 66 166 74 184 C82 196 92 198 100 194 C94 178 92 150 92 128 C92 118 96 114 100 112 C90 108 74 108 60 112 Z',
  erector: 'M96 120 C94 150 94 178 96 204 L100 204 L100 120 Z',
  rdelt: 'M66 100 C58 96 50 98 46 106 C48 114 56 118 64 114 Z',
  triceps: 'M48 122 C54 130 58 150 58 170 C56 180 50 182 46 178 C44 160 44 136 48 122 Z',
  glute: 'M70 222 C62 232 62 252 74 262 C86 268 96 258 100 246 C92 234 82 222 70 222 Z',
  ham: 'M96 250 C84 254 74 272 72 292 C72 308 80 316 88 314 C94 304 96 284 96 262 Z',
  calf: 'M74 326 C66 336 66 356 70 370 C74 384 82 392 86 396 C90 390 92 382 92 370 C92 352 92 336 88 326 C84 320 78 320 74 326 Z',
} as const;

type MuscleKey = keyof typeof MUSCLE_D;

/** Odağın vurgulanacak kasları. */
const HIGHLIGHT: Record<FocusKey, MuscleKey[]> = {
  chest: ['pec'],
  back: ['trap', 'lat', 'erector'],
  shoulder: ['delt'],
  arms: ['bicep', 'forearm'],
  quad: ['quad'],
  posterior: ['glute', 'ham'],
  calf: ['calf'],
  core: ['abs', 'obl'],
};

const FRONT: MuscleKey[] = ['pec', 'delt', 'bicep', 'forearm', 'abs', 'obl', 'quad'];
const BACK: MuscleKey[] = ['trap', 'lat', 'erector', 'rdelt', 'triceps', 'glute', 'ham', 'calf'];

const OUTLINE_R = mirrorD(OUTLINE);

export default function BodyFigure({ area, width = 64 }: { area: FocusKey; width?: number }) {
  const height = (width * VB_H) / VB_W;
  const view = FOCUS_VIEW[area];
  const list = view === 'front' ? FRONT : BACK;
  const hi = HIGHLIGHT[area];
  const base = colors.border;
  const line = colors.textFaint;
  const accent = colors.accent;

  return (
    <Svg width={width} height={height} viewBox={`0 0 ${VB_W} ${VB_H}`}>
      {/* Derinlik: gövde üstten alta doğru hafifçe koyulaşır; vurgu kası aksan tonundan koyu tona geçer */}
      <Defs>
        <LinearGradient id={`body-${area}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={line} stopOpacity={0.9} />
          <Stop offset="1" stopColor={base} stopOpacity={1} />
        </LinearGradient>
        <LinearGradient id={`hi-${area}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={accent} stopOpacity={1} />
          <Stop offset="1" stopColor={colors.accentDeep} stopOpacity={1} />
        </LinearGradient>
      </Defs>
      {/* Gövde: baş, boyun ve iki yarı dış hat */}
      <G fill={`url(#body-${area})`} stroke={base} strokeLinejoin="round" strokeLinecap="round">
        <Ellipse cx={100} cy={30} rx={21} ry={26} />
        <Rect x={91} y={50} width={18} height={30} rx={6} />
        <Path d={OUTLINE} />
        <Path d={OUTLINE_R} />
      </G>

      {/* Arka yüz işareti: omurga çizgisi */}
      {view === 'back' ? (
        <Path d="M100 74 L100 134" stroke={line} strokeWidth={1} strokeDasharray="3 3" fill="none" />
      ) : null}

      {/* Kas haritası: vurgulananlar dolu, diğerleri çizgi */}
      {list.map((k) => {
        const on = hi.includes(k);
        const fill = on ? `url(#hi-${area})` : 'none';
        const stroke = on ? accent : line;
        const w = on ? 0.6 : 0.7;
        const op = on ? 1 : 0.55;
        return (
          <G key={k}>
            <Path d={MUSCLE_D[k]} fill={fill} stroke={stroke} strokeOpacity={op} strokeWidth={w} strokeLinejoin="round" />
            <Path d={mirrorD(MUSCLE_D[k])} fill={fill} stroke={stroke} strokeOpacity={op} strokeWidth={w} strokeLinejoin="round" />
          </G>
        );
      })}
    </Svg>
  );
}

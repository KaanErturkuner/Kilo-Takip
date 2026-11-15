import React from 'react';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { colors } from '../themeContext';

/**
 * Bugün ekranı kutucukları için illüstrasyon ölçeğinde vektör art.
 * Icons.tsx'teki 24×24 ikonlarla aynı çizgisel dili kullanır ama
 * 64×64 kadrajda daha dolu çizilir: kutucukta yazının yerine geçecek.
 */

const VB = 64;
const SIZE = 56;

/**
 * Su mavisi bilerek tema belirteci değil: `colors.accent` kullanıcının seçtiği
 * renge göre değişiyor, su ise her temada su gibi görünmeli.
 */
const WATER_BLUE = { dark: '#38BDF8', light: '#1E88D6' } as const;

const waterColor = () => (colors.scheme === 'dark' ? WATER_BLUE.dark : WATER_BLUE.light);

/** Çizgisel dil: yuvarlak uç ve köşe, dolgusuz. Dolgu gerekiyorsa spread sonrası geçilir. */
const stroke = (color: string, w = 2.4) => ({
  stroke: color,
  strokeWidth: w,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none' as const,
});

/** Aynı ekranda birden çok art olabileceği için ClipPath kimlikleri örneğe özel. */
function useClipId(prefix: string) {
  const raw = React.useId();
  return `${prefix}${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

/* --- Su: pet şişe --- */

/** Şişe şekli sabit — hedefe göre kap değiştiren BottleGauge'dan farklı, sade bir kap. */
const BOTTLE_PATH = `
  M 27 11 L 27 17
  C 27 20.5, 20 22, 20 27
  L 20 52 C 20 55.5, 22.5 58, 26 58
  L 38 58 C 41.5 58, 44 55.5, 44 52
  L 44 27 C 44 22, 37 20.5, 37 17
  L 37 11 Z
`;

// Suyun hareket ettiği aralık — şişenin iç yüksekliği.
const FILL_TOP = 19;
const FILL_BOTTOM = 57;

export function ArtBottle({ size = SIZE, fill = 0 }: { size?: number; fill?: number }) {
  const clipId = useClipId('artBottle');
  const level = Math.min(1, Math.max(0, fill));
  const waterH = (FILL_BOTTOM - FILL_TOP) * level;
  const waterY = FILL_BOTTOM - waterH;

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
      <Defs>
        <ClipPath id={clipId}>
          <Path d={BOTTLE_PATH} />
        </ClipPath>
      </Defs>

      {/* Kapak */}
      <Rect x={25.5} y={4} width={13} height={7.5} rx={2.4} {...stroke(colors.text)} fill={colors.cardAlt} />

      {/* Boş gövde */}
      <Path d={BOTTLE_PATH} fill={colors.bgElevated} />

      {/* Su — doluluk oranına kadar, şişenin içine kırpılır */}
      <G clipPath={`url(#${clipId})`}>
        <Rect x={0} y={waterY} width={VB} height={waterH} fill={waterColor()} opacity={0.92} />
      </G>

      {/* Gövde kabartmaları */}
      <G clipPath={`url(#${clipId})`} opacity={0.4}>
        <Path d="M 17 33 H 47" {...stroke(colors.text, 1.8)} />
        <Path d="M 17 45 H 47" {...stroke(colors.text, 1.8)} />
      </G>

      {/* Dış hat */}
      <Path d={BOTTLE_PATH} {...stroke(colors.text)} />
    </Svg>
  );
}

/* --- Diyet: kasede salata --- */

export function ArtSalad({ size = SIZE }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
      {/* Yaprak — ortada, kaseden yukarı taşar */}
      <Path
        d="M 31 36 C 23 34, 17.5 27, 19.5 17.5 C 29 17, 34 25, 31 36 Z"
        {...stroke(colors.text)}
        fill={colors.cardAlt}
      />
      <Path d="M 31 36 C 28 29, 25 23.5, 21.5 20" {...stroke(colors.text, 1.6)} />

      {/* Domates dilimi */}
      <Circle cx={44} cy={26} r={6} {...stroke(colors.accent)} fill={colors.cardAlt} />
      <Path d="M 44 21.5 V 30.5 M 40.2 26 H 47.8" {...stroke(colors.accent, 1.5)} />

      {/* Salatalık dilimi */}
      <Circle cx={18.5} cy={29.5} r={5} {...stroke(colors.text)} fill={colors.cardAlt} />
      <Circle cx={18.5} cy={29.5} r={2} {...stroke(colors.text, 1.5)} />

      {/* Kase */}
      <Path
        d="M 10 36 H 54 C 54 47.5, 44.5 56, 32 56 C 19.5 56, 10 47.5, 10 36 Z"
        {...stroke(colors.text)}
        fill={colors.bgElevated}
      />
      <Path d="M 8 36 H 56" {...stroke(colors.text)} />
    </Svg>
  );
}

/* --- Spor: dambıl --- */

export function ArtDumbbell({ size = SIZE }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
      {/* Bar */}
      <Path d="M 22 32 H 42" {...stroke(colors.accent, 3.2)} />

      {/* İç plakalar */}
      <Rect x={15} y={21} width={7.5} height={22} rx={2.6} {...stroke(colors.text)} fill={colors.cardAlt} />
      <Rect x={41.5} y={21} width={7.5} height={22} rx={2.6} {...stroke(colors.text)} fill={colors.cardAlt} />

      {/* Dış plakalar */}
      <Rect x={7} y={25.5} width={6.5} height={13} rx={2.4} {...stroke(colors.text)} fill={colors.bgElevated} />
      <Rect x={50.5} y={25.5} width={6.5} height={13} rx={2.4} {...stroke(colors.text)} fill={colors.bgElevated} />

      {/* Barın kabartması */}
      <Path d="M 28.5 29.5 V 34.5 M 35.5 29.5 V 34.5" {...stroke(colors.text, 1.6)} />
    </Svg>
  );
}

/* --- BMI: banyo tartısı --- */

export function ArtScale({ size = SIZE }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
      {/* Platform */}
      <Rect x={7} y={13} width={50} height={39} rx={8} {...stroke(colors.text)} fill={colors.bgElevated} />

      {/* Kadran */}
      <Circle cx={32} cy={32.5} r={11} {...stroke(colors.text)} fill={colors.cardAlt} />

      {/* Kadran bölmeleri */}
      <Path
        d="M 25 28.7 L 23.3 27.7 M 27.8 26 L 26.8 24.3 M 32 25 V 23 M 36.2 26 L 37.2 24.3 M 39 28.7 L 40.7 27.7"
        {...stroke(colors.text, 1.5)}
      />

      {/* İbre */}
      <Path d="M 32 32.5 L 35.5 26.4" {...stroke(colors.accent, 2.2)} />
      <Circle cx={32} cy={32.5} r={1.8} fill={colors.accent} />

      {/* Ayaklar */}
      <Path d="M 14 52 V 55 M 50 52 V 55" {...stroke(colors.text)} />
    </Svg>
  );
}

/* --- Program kurulumu: nerede çalışılacağı --- */

/** Spor salonu: halter sehpası ve bar. */
export function ArtGym({ size = SIZE }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
      {/* Sehpa ayakları */}
      <Path d="M 14 20 V 52 M 50 20 V 52" {...stroke(colors.text)} />
      <Path d="M 8 52 H 20 M 44 52 H 56" {...stroke(colors.text)} />
      {/* Çatallar */}
      <Path d="M 14 24 l -5 -4 M 50 24 l 5 -4" {...stroke(colors.text, 1.8)} />
      {/* Bar */}
      <Path d="M 10 28 H 54" {...stroke(colors.accent, 3)} />
      {/* Plakalar */}
      <Rect x={16} y={21} width={6} height={14} rx={2.2} {...stroke(colors.text)} fill={colors.cardAlt} />
      <Rect x={42} y={21} width={6} height={14} rx={2.2} {...stroke(colors.text)} fill={colors.cardAlt} />
    </Svg>
  );
}

/** Evde ağırlıkla: ev silueti, içinde dambıl. */
export function ArtHome({ size = SIZE }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
      {/* Çatı ve gövde */}
      <Path d="M 10 30 L 32 12 L 54 30" {...stroke(colors.text)} />
      <Path d="M 15 28 V 52 H 49 V 28" {...stroke(colors.text)} fill={colors.bgElevated} />
      {/* İçerideki dambıl */}
      <Path d="M 26 41 H 38" {...stroke(colors.accent, 2.6)} />
      <Rect x={22} y={36.5} width={4.5} height={9} rx={1.6} {...stroke(colors.text, 1.8)} fill={colors.cardAlt} />
      <Rect x={37.5} y={36.5} width={4.5} height={9} rx={1.6} {...stroke(colors.text, 1.8)} fill={colors.cardAlt} />
    </Svg>
  );
}

/* --- Hedef: okla vurulmuş nişan --- */

export function ArtTarget({ size = SIZE }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
      {/* Halkalar — dıştan içe */}
      <Circle cx={29} cy={35} r={21} {...stroke(colors.text)} fill={colors.bgElevated} />
      <Circle cx={29} cy={35} r={13.5} {...stroke(colors.accent)} fill={colors.cardAlt} />
      <Circle cx={29} cy={35} r={6} {...stroke(colors.text)} fill={colors.bgElevated} />
      <Circle cx={29} cy={35} r={2.4} fill={colors.accent} />

      {/* Ok: sağ üstten merkeze saplanmış, tüyü dışarıda */}
      <Path d="M 54 10 L 32 32" {...stroke(colors.text, 2.6)} />
      <Path d="M 54 10 l -7 1.4 M 54 10 l -1.4 7" {...stroke(colors.text, 2)} />
    </Svg>
  );
}

/* --- Seri: alev --- */

/**
 * Seri kutucuğu. Seri kırıldığında (`lit={false}`) alev soğuk çizilir;
 * sayı sıfırken parlayan bir alev yanlış bir şey söylüyordu.
 */
export function ArtFlame({ size = SIZE, lit = true }: { size?: number; lit?: boolean }) {
  const edge = lit ? colors.text : colors.textFaint;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
      <Path
        d="M 32 6 C 34 16, 40 19, 44 25 C 47.5 30, 48 36.5, 45 42.5 C 42 48.5, 37 57, 32 57 C 24 57, 16.5 50, 16.5 39 C 16.5 31, 20 26, 23.5 21.5 C 24.5 27.5, 27 30, 30 30.5 C 26 21, 28 13, 32 6 Z"
        {...stroke(edge)}
        fill={lit ? colors.cardAlt : colors.bgElevated}
      />
      {lit ? (
        <Path
          d="M 32 29 C 34 33.5, 37.5 36, 37.5 40.5 C 37.5 45.5, 35 49, 32 49 C 29 49, 26.5 45.5, 26.5 40.5 C 26.5 36, 30 33.5, 32 29 Z"
          {...stroke(colors.warn, 2)}
          fill={colors.warn}
        />
      ) : null}
    </Svg>
  );
}

/* --- Takvim: ay sayfası --- */

export function ArtCalendar({ size = SIZE }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
      <Rect x={7} y={14} width={50} height={43} rx={7} {...stroke(colors.text)} fill={colors.bgElevated} />
      {/* Başlık şeridi ve askılar */}
      <Path d="M 7 27 H 57" {...stroke(colors.text)} />
      <Path d="M 20 7 V 18 M 44 7 V 18" {...stroke(colors.text, 2.8)} />
      {/* Gün hücreleri — biri işaretli */}
      <Path
        d="M 17 36 h 5 M 29.5 36 h 5 M 42 36 h 5 M 17 46 h 5 M 29.5 46 h 5"
        {...stroke(colors.textDim, 2.8)}
      />
      <Circle cx={44.5} cy={46} r={5.4} fill={colors.accent} />
    </Svg>
  );
}

/* --- Süre: kronometre --- */

export function ArtClock({ size = SIZE }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
      {/* Kurma düğmesi ve yan tuş */}
      <Rect x={27.5} y={5} width={9} height={6.5} rx={2.2} {...stroke(colors.text)} fill={colors.cardAlt} />
      <Path d="M 32 11.5 V 15" {...stroke(colors.text)} />
      <Path d="M 48.5 19.5 l 4 -4" {...stroke(colors.text, 2.4)} />

      {/* Kadran */}
      <Circle cx={32} cy={36} r={21} {...stroke(colors.text)} fill={colors.bgElevated} />
      <Path
        d="M 32 18.5 V 22 M 32 50 V 53.5 M 14.5 36 H 18 M 46 36 H 49.5"
        {...stroke(colors.textDim, 2)}
      />

      {/* Akrep, yelkovan, göbek */}
      <Path d="M 32 36 V 25.5" {...stroke(colors.text, 2.6)} />
      <Path d="M 32 36 L 41 41" {...stroke(colors.accent, 2.6)} />
      <Circle cx={32} cy={36} r={2.2} fill={colors.accent} />
    </Svg>
  );
}

/* --- Seyir: kırıklı çizgi ve ok --- */

/** Artış, azalış ya da yatay seyir. Renk dışarıdan verilebilir. */
export function ArtTrend({
  size = SIZE,
  dir = 'up',
  color,
}: {
  size?: number;
  dir?: 'up' | 'down' | 'flat';
  color?: string;
}) {
  const tone = color ?? colors.accent;
  const line =
    dir === 'up'
      ? 'M 11 46 L 23 34 L 31 40 L 51 21'
      : dir === 'down'
      ? 'M 11 21 L 23 33 L 31 27 L 51 46'
      : 'M 11 34 H 45';
  const head =
    dir === 'up'
      ? 'M 41 21 H 51 V 31'
      : dir === 'down'
      ? 'M 41 46 H 51 V 36'
      : 'M 44 27 L 51 34 L 44 41';
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
      <Path d="M 9 56 H 55" {...stroke(colors.border, 2.4)} />
      <Path d={line} {...stroke(tone, 3)} />
      <Path d={head} {...stroke(tone, 2.6)} />
    </Svg>
  );
}

/* --- Göstergeler: yarım yay ve tam halka --- */

/**
 * Yarım daire gösterge. Kadranı olduğu için tuvali kare değil (64×40);
 * `size` genişliktir, yükseklik oranla hesaplanır.
 */
const GAUGE_W = 64;
const GAUGE_H = 40;
const GAUGE_CX = 32;
const GAUGE_CY = 34;
const GAUGE_R = 22;

/** Yarım yayın verilen oranındaki noktası (0 = sol uç, 1 = sağ uç). */
function gaugePoint(frac: number, r: number): [number, number] {
  const a = Math.PI * (1 - Math.min(1, Math.max(0, frac)));
  return [GAUGE_CX + r * Math.cos(a), GAUGE_CY - r * Math.sin(a)];
}

export function ArtGauge({
  size = SIZE,
  pct = 0,
  color,
}: {
  size?: number;
  /** 0–1 arası doluluk. */
  pct?: number;
  color?: string;
}) {
  const p = Math.min(1, Math.max(0, pct));
  const tone = color ?? colors.accent;
  const [ex, ey] = gaugePoint(p, GAUGE_R);
  const [nx, ny] = gaugePoint(p, GAUGE_R - 5.5);

  return (
    <Svg
      width={size}
      height={(size * GAUGE_H) / GAUGE_W}
      viewBox={`0 0 ${GAUGE_W} ${GAUGE_H}`}
    >
      {/* Boş yay */}
      <Path
        d={`M ${GAUGE_CX - GAUGE_R} ${GAUGE_CY} A ${GAUGE_R} ${GAUGE_R} 0 0 1 ${GAUGE_CX + GAUGE_R} ${GAUGE_CY}`}
        {...stroke(colors.border, 5)}
      />
      {/* Dolu yay — yay 180°'yi geçmediği için büyük yay bayrağı 0 */}
      {p > 0.02 ? (
        <Path
          d={`M ${GAUGE_CX - GAUGE_R} ${GAUGE_CY} A ${GAUGE_R} ${GAUGE_R} 0 0 1 ${ex.toFixed(2)} ${ey.toFixed(2)}`}
          {...stroke(tone, 5)}
        />
      ) : null}
      {/* İbre ve göbek */}
      <Path d={`M ${GAUGE_CX} ${GAUGE_CY} L ${nx.toFixed(2)} ${ny.toFixed(2)}`} {...stroke(colors.text, 2.4)} />
      <Circle cx={GAUGE_CX} cy={GAUGE_CY} r={3} {...stroke(colors.text, 1.8)} fill={colors.cardAlt} />
    </Svg>
  );
}

/** Tam halka ilerleme. Hedef dolduğunda ortaya tik gelir. */
export function ArtRing({
  size = SIZE,
  pct = 0,
  color,
}: {
  size?: number;
  /** 0–1 arası doluluk. */
  pct?: number;
  color?: string;
}) {
  const p = Math.min(1, Math.max(0, pct));
  const tone = color ?? colors.accent;
  const r = 23;
  const circ = 2 * Math.PI * r;

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
      {/* Boş halka: açık temada `bgElevated` kartla aynı beyaz, o yüzden kenar rengi */}
      <Circle cx={32} cy={32} r={r} {...stroke(colors.border, 6)} />
      {p > 0 ? (
        /* Yay saat 12'den başlasın diye çeyrek tur geri döndürülüyor.
           `rotation`+`originX` yerine standart transform dizesi: ilki web'de
           geçersiz DOM özelliğine çevriliyor ve dönüş uygulanmıyor. */
        <G transform="rotate(-90 32 32)">
          <Circle
            cx={32}
            cy={32}
            r={r}
            {...stroke(tone, 6)}
            strokeDasharray={`${(circ * p).toFixed(2)} ${circ.toFixed(2)}`}
          />
        </G>
      ) : null}
      {p >= 1 ? <Path d="M 23 33 L 29.5 39.5 L 42 25" {...stroke(tone, 3.4)} /> : null}
    </Svg>
  );
}

/** Sadece vücut ağırlığı: şınav çeken insan. */
export function ArtBodyweight({ size = SIZE }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
      {/* Zemin */}
      <Path d="M 7 51 H 57" {...stroke(colors.text, 1.8)} />
      {/* Baş */}
      <Circle cx={17} cy={28} r={4.5} {...stroke(colors.accent)} fill={colors.cardAlt} />
      {/* Gövde: omuzdan kalçaya eğik hat */}
      <Path d="M 21.5 30.5 L 42 38" {...stroke(colors.text)} />
      {/* Kollar: yere dik */}
      <Path d="M 22 31 V 47 M 30 34 V 47" {...stroke(colors.text)} />
      {/* Bacaklar */}
      <Path d="M 42 38 L 54 47" {...stroke(colors.text)} />
      {/* El ve ayak teması */}
      <Path d="M 19 47.5 H 25 M 27 47.5 H 33 M 51 47.5 H 57" {...stroke(colors.text, 1.8)} />
    </Svg>
  );
}

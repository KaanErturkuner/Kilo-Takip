import React, { useEffect, useMemo } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import Svg, { ClipPath, Defs, Ellipse, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { colors } from '../themeContext';

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

export type VesselKind = 'bottle' | 'flask' | 'jug';

/**
 * Boş kap görselleri ve içlerini dolduran su. `inner` iç duvardır, su onun içine
 * kırpılır. `levelY` doluluk → su yüzeyinin y'si, %5 adımla; iç hacmin alanından
 * ölçüldü: kaplar eğik ya da omuzları dar olduğu için düz oran kullanılsa yarım
 * kap yarım görünmezdi. `w`/`h` görselin oranıyla aynı.
 */
const VESSELS = {
  // Ana sayfadaki kulpsuz şişe
  bottle: {
    source: require('../../assets/gorsel/water_bottle.webp'),
    w: 600,
    h: 880,
    inner:
      'M205 234C150 255 120 300 110 365L66 680C58 745 110 780 190 800C270 820 350 822 385 800' +
      'C418 778 430 735 438 690L476 440C490 370 490 305 440 264C380 268 260 254 205 234Z',
    levelY: [816, 769, 739, 711, 685, 658, 632, 606, 579, 553, 527, 500, 474, 448, 422, 396, 369, 343, 316, 286, 234],
    surface: { cx: 290, rx: 215, ry: 16 },
  },
  flask: {
    source: require('../../assets/gorsel/water_flask_empty.webp'),
    w: 495,
    h: 858,
    inner:
      'M176 178C154 179 157 194 145 206C133 218 114 235 105 251C96 267 91 285 88 301' +
      'C85 317 87 328 86 346C85 364 86 379 82 406C78 433 70 476 65 506C60 536 57 563 54 586' +
      'C51 609 48 624 45 646C42 668 38 698 38 716C38 734 41 744 48 756C55 768 65 780 80 788' +
      'C95 796 117 802 140 806C163 810 197 814 220 814C243 814 265 812 280 806C295 800 304 791 312 776' +
      'C320 761 321 738 326 716C331 694 337 668 342 646C347 624 351 611 356 586C361 561 368 526 372 496' +
      'C376 466 378 431 382 406C386 381 393 364 396 346C399 328 403 313 402 296C401 279 398 261 392 246' +
      'C386 231 384 214 365 206C346 198 312 206 280 201C248 196 198 177 176 178Z',
    levelY: [815, 769, 736, 705, 675, 644, 615, 585, 555, 526, 497, 467, 438, 408, 379, 349, 321, 292, 263, 232, 179],
    surface: { cx: 225, rx: 190, ry: 15 },
  },
  jug: {
    source: require('../../assets/gorsel/water_jug_empty.webp'),
    w: 608,
    h: 874,
    inner:
      'M145 242C116 245 110 257 93 269C76 281 56 296 45 312C34 328 31 349 29 364C27 379 36 389 35 404' +
      'C34 419 26 434 25 454C24 474 29 497 29 524C29 551 25 587 25 614C25 641 29 666 29 684' +
      'C29 702 23 711 23 724C23 737 22 751 28 764C34 777 40 793 58 804C76 815 99 823 133 829' +
      'C167 835 220 839 263 839C306 839 359 834 393 827C427 820 450 807 468 796C486 785 493 773 498 759' +
      'C503 745 502 730 499 714C496 698 486 682 481 664C476 646 471 641 469 604C467 567 465 479 469 444' +
      'C473 409 486 409 491 394C496 379 500 368 498 354C496 340 489 323 478 309C467 295 448 280 433 269' +
      'C418 258 412 245 385 242C358 239 308 252 268 252C228 252 174 239 145 242Z',
    levelY: [840, 798, 769, 742, 715, 688, 660, 631, 603, 574, 544, 515, 486, 457, 428, 399, 372, 344, 316, 285, 242],
    surface: { cx: 260, rx: 250, ry: 20 },
  },
} as const;

const LEVEL_X = Array.from({ length: 21 }, (_, i) => i / 20);

/** İçilen su kadar dolan 3B şişe. Süs: değer yanında yazıyla verilir. */
export default function WaterBottle({
  frac,
  height = 124,
  kind = 'bottle',
  ticks,
}: {
  frac: number;
  height?: number;
  kind?: VesselKind;
  /** Bölme çizgileri, 0–1 arası doluluk olarak. */
  ticks?: number[];
}) {
  const vessel = VESSELS[kind];
  const level = Number.isFinite(frac) ? Math.min(1, Math.max(0, frac)) : 0;
  const width = (height * vessel.w) / vessel.h;
  // İlk açılışta boştan dolar
  const anim = useMemo(() => new Animated.Value(0), []);

  useEffect(() => {
    // SVG özellikleri native sürücüyü desteklemiyor
    const a = Animated.timing(anim, {
      toValue: level,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    a.start();
    return () => a.stop();
  }, [anim, level]);

  const y = useMemo(
    () => anim.interpolate({ inputRange: LEVEL_X, outputRange: [...vessel.levelY] }),
    [anim, vessel]
  );
  const tickY = (f: number) => {
    const at = Math.min(1, Math.max(0, f)) * 20;
    const i = Math.min(19, Math.floor(at));
    return vessel.levelY[i] + (vessel.levelY[i + 1] - vessel.levelY[i]) * (at - i);
  };

  // Su rengi görselin kendisinden; temadan bağımsız, bilerek sabit.
  return (
    <View
      style={{ width, height }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={width} height={height} viewBox={`0 0 ${vessel.w} ${vessel.h}`} style={StyleSheet.absoluteFill}>
        <Defs>
          <ClipPath id={`${kind}Clip`}>
            <Path d={vessel.inner} />
          </ClipPath>
          <LinearGradient id={`${kind}Water`} x1="0" y1={vessel.levelY[20]} x2="0" y2={vessel.levelY[0]} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#3FA3DC" />
            <Stop offset="1" stopColor="#6FD3EA" />
          </LinearGradient>
        </Defs>
        {level > 0 ? (
          <G clipPath={`url(#${kind}Clip)`}>
            <AnimatedRect x={0} y={y} width={vessel.w} height={vessel.h} fill={`url(#${kind}Water)`} />
            <AnimatedEllipse cx={vessel.surface.cx} cy={y} rx={vessel.surface.rx} ry={vessel.surface.ry} fill="#8FDDF3" fillOpacity={0.9} />
          </G>
        ) : null}
        {ticks?.length ? (
          <G clipPath={`url(#${kind}Clip)`}>
            {ticks.map((f) => (
              <Line
                key={f}
                x1={0}
                x2={vessel.w}
                y1={tickY(f)}
                y2={tickY(f)}
                stroke={colors.text}
                strokeOpacity={0.35}
                strokeWidth={3}
                strokeDasharray="10 14"
              />
            ))}
          </G>
        ) : null}
      </Svg>
      <Image
        source={vessel.source}
        style={{ width, height }}
        resizeMode="contain"
        fadeDuration={0}
      />
    </View>
  );
}

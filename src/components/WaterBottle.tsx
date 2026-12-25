import React, { useEffect, useMemo } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

/** Çizim kutusu; görselin (water_bottle.webp) oranıyla aynı. */
const VB_W = 600;
const VB_H = 880;

/** Şişenin iç duvarı: su bu şeklin içine kırpılır. */
const INNER =
  'M205 234C150 255 120 300 110 365L66 680C58 745 110 780 190 800C270 820 350 822 385 800' +
  'C418 778 430 735 438 690L476 440C490 370 490 305 440 264C380 268 260 254 205 234Z';

/**
 * Doluluk → su yüzeyinin y'si, %5 adımla. İç hacmin alanından ölçüldü: şişe
 * eğik ve omzu dar olduğu için düz oran kullanılsa yarım şişe yarım görünmezdi.
 */
const LEVEL_Y = [
  816, 769, 739, 711, 685, 658, 632, 606, 579, 553, 527, 500, 474, 448, 422, 396, 369, 343, 316, 286, 234,
];
const LEVEL_X = LEVEL_Y.map((_, i) => i / (LEVEL_Y.length - 1));

/** İçilen su kadar dolan 3B şişe. Süs: değer yanında yazıyla verilir. */
export default function WaterBottle({ frac, height = 124 }: { frac: number; height?: number }) {
  const level = Number.isFinite(frac) ? Math.min(1, Math.max(0, frac)) : 0;
  const width = (height * VB_W) / VB_H;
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

  const y = useMemo(() => anim.interpolate({ inputRange: LEVEL_X, outputRange: LEVEL_Y }), [anim]);

  // Su rengi görselin kendisinden; temadan bağımsız, bilerek sabit.
  return (
    <View
      style={{ width, height }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={width} height={height} viewBox={`0 0 ${VB_W} ${VB_H}`} style={StyleSheet.absoluteFill}>
        <Defs>
          <ClipPath id="homeBottleClip">
            <Path d={INNER} />
          </ClipPath>
          <LinearGradient id="homeBottleWater" x1="0" y1="234" x2="0" y2="816" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#3FA3DC" />
            <Stop offset="1" stopColor="#6FD3EA" />
          </LinearGradient>
        </Defs>
        {level > 0 ? (
          <G clipPath="url(#homeBottleClip)">
            <AnimatedRect x={0} y={y} width={VB_W} height={VB_H} fill="url(#homeBottleWater)" />
            <AnimatedEllipse cx={290} cy={y} rx={215} ry={16} fill="#8FDDF3" fillOpacity={0.9} />
          </G>
        ) : null}
      </Svg>
      <Image
        source={require('../../assets/gorsel/water_bottle.webp')}
        style={{ width, height }}
        resizeMode="contain"
        fadeDuration={0}
      />
    </View>
  );
}

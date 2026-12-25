import React, { useEffect, useMemo } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { themedStyles } from '../themeContext';

const AnimatedView = Animated.createAnimatedComponent(View);

interface MiniFaceAnimatedProps {
  /** Mini topunun çapı (px). Varsayılan: 64 */
  size?: number;
  /** Uyuyor: gözler ağırlaşıp kapanır, nefes alır, "z"ler yükselir. */
  asleep?: boolean;
  /** Dokunulduğunda çalışacak fonksiyon */
  onPress?: () => void;
  style?: ViewStyle;
}

/**
 * Şeffaf arka planlı, 60 FPS çalışan Mini maskot bileşeni.
 * - Ara sıra doğal şekilde göz kırpar (bazen çift göz kırpma yapar)
 * - Ara sıra sağa, sola ve ortaya bakar
 * - Hafifçe süzülür, dokunulduğunda neşeyle zıplar
 *
 * Gereksinim: react-native-svg (projende zaten kurulu).
 */
export function MiniFaceAnimated({
  size = 64,
  asleep = false,
  onPress,
  style,
}: MiniFaceAnimatedProps) {
  const floatY = useMemo(() => new Animated.Value(0), []);
  const pressScale = useMemo(() => new Animated.Value(1), []);
  const eyeOffsetX = useMemo(() => new Animated.Value(0), []);
  const eyeOffsetY = useMemo(() => new Animated.Value(0), []);
  // Gözler kapalı başlar; ilk açılışta uyanır gibi açılır
  const blinkScaleY = useMemo(() => new Animated.Value(0.08), []);
  /** 0 açık göz, 1 kapalı kirpik çizgisi. */
  const lid = useMemo(() => new Animated.Value(0), []);
  const openEye = useMemo(() => lid.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), [lid]);

  // 1) Hafif süzülme hareketi
  useEffect(() => {
    if (asleep) {
      // Uykuda yere iner; hareketi nefes verir
      const settle = Animated.timing(floatY, {
        toValue: size * 0.03,
        duration: 900,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      });
      settle.start();
      const step = (toValue: number, duration: number) =>
        Animated.timing(pressScale, { toValue, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
      const breathe = Animated.loop(Animated.sequence([step(1.05, 1900), step(1, 2300)]));
      breathe.start();
      return () => {
        settle.stop();
        breathe.stop();
        // Uyanış: küçük bir silkinme
        Animated.sequence([
          Animated.timing(pressScale, { toValue: 0.92, duration: 90, useNativeDriver: true }),
          Animated.spring(pressScale, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }),
        ]).start();
      };
    }
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, {
          toValue: -size * 0.08,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatY, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    floatLoop.start();
    return () => floatLoop.stop();
  }, [floatY, pressScale, size, asleep]);

  // 2) Göz kapakları: uykuda iki ağır kırpmayla kapanır, uyanınca açılır
  useEffect(() => {
    const eye = (toValue: number, duration: number) =>
      Animated.timing(blinkScaleY, { toValue, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    const line = (toValue: number, duration: number) =>
      Animated.timing(lid, { toValue, duration, useNativeDriver: true });
    const anim = asleep
      ? Animated.sequence([
          eye(0.35, 420),
          eye(0.8, 320),
          eye(0.2, 520),
          eye(0.5, 380),
          eye(0.08, 620),
          line(1, 160),
        ])
      : Animated.sequence([line(0, 90), eye(0.08, 1), Animated.delay(140), eye(1.12, 240), eye(1, 160)]);
    anim.start();
    return () => anim.stop();
  }, [asleep, blinkScaleY, lid]);

  // Doğal göz kırpma döngüsü
  useEffect(() => {
    if (asleep) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    const doBlink = () => {
      if (!active) return;
      const doubleBlink = Math.random() < 0.25;

      const singleBlink = Animated.sequence([
        Animated.timing(blinkScaleY, {
          toValue: 0.08,
          duration: 85,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(blinkScaleY, {
          toValue: 1,
          duration: 110,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]);

      const anim = doubleBlink
        ? Animated.sequence([singleBlink, Animated.delay(90), singleBlink])
        : singleBlink;

      anim.start(() => {
        if (!active) return;
        const nextDelay = 2000 + Math.random() * 2600;
        timer = setTimeout(doBlink, nextDelay);
      });
    };

    timer = setTimeout(doBlink, 1800);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [blinkScaleY, asleep]);

  // 3) Ara sıra sağa / sola / ortaya bakma döngüsü
  useEffect(() => {
    if (asleep) {
      const center = Animated.parallel(
        [eyeOffsetX, eyeOffsetY].map((v) =>
          Animated.timing(v, { toValue: 0, duration: 500, useNativeDriver: true })
        )
      );
      center.start();
      return () => center.stop();
    }
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    const lookStep = () => {
      if (!active) return;
      const directions = [
        { x: -size * 0.085, y: 0 }, // sola bak
        { x: size * 0.085, y: 0 },  // sağa bak
        { x: -size * 0.06, y: -size * 0.03 }, // sol yukarı
        { x: size * 0.06, y: -size * 0.03 },  // sağ yukarı
        { x: 0, y: 0 }, // ortaya dön
      ];
      const target = directions[Math.floor(Math.random() * directions.length)];

      Animated.parallel([
        Animated.timing(eyeOffsetX, {
          toValue: target.x,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(eyeOffsetY, {
          toValue: target.y,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        if (!active) return;
        const stayDuration = target.x === 0 ? 1800 : 1100 + Math.random() * 900;
        timer = setTimeout(lookStep, stayDuration);
      });
    };

    timer = setTimeout(lookStep, 1600);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [eyeOffsetX, eyeOffsetY, size, asleep]);

  const handlePress = () => {
    Animated.sequence([
      Animated.spring(pressScale, {
        toValue: 0.86,
        speed: 40,
        bounciness: 0,
        useNativeDriver: true,
      }),
      Animated.spring(pressScale, {
        toValue: 1,
        friction: 3,
        tension: 180,
        useNativeDriver: true,
      }),
    ]).start();
    onPress?.();
  };

  // Gözlerin ve ağızın boyuta göre orantılı ölçüleri
  const eyeW = size * 0.125;
  const eyeH = size * 0.17;
  const eyeGap = size * 0.135;
  const eyeTop = size * 0.42;
  const mouthW = size * 0.18;
  const mouthH = size * 0.09;

  return (
    <Pressable onPress={handlePress} style={[styles.wrap, style]}>
      <AnimatedView
        style={{
          width: size,
          height: size,
          transform: [{ translateY: floatY }, { scale: pressScale }],
        }}
      >
        {/* 3D parlak gövde (arka plan tamamen şeffaf) */}
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id="miniBody" cx="35%" cy="28%" r="72%">
              <Stop offset="0%" stopColor="#60A5FA" />
              <Stop offset="52%" stopColor="#6366F1" />
              <Stop offset="100%" stopColor="#3730A3" />
            </RadialGradient>
            <LinearGradient id="miniGloss" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </LinearGradient>
          </Defs>

          {/* Küre */}
          <Circle cx="50" cy="50" r="46" fill="url(#miniBody)" />
          {/* Üst parlama */}
          <Ellipse cx="38" cy="24" rx="20" ry="11" fill="url(#miniGloss)" transform="rotate(-22 38 24)" />
          {/* Yanak kızarıklığı */}
          <Ellipse cx="27" cy="59" rx="7.5" ry="4.5" fill="#F472B6" fillOpacity="0.45" />
          <Ellipse cx="73" cy="59" rx="7.5" ry="4.5" fill="#F472B6" fillOpacity="0.45" />
        </Svg>

        {/* Gözler + Ağız (sağa/sola kayar ve göz kırpar) */}
        <AnimatedView
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.faceLayer,
            {
              transform: [{ translateX: eyeOffsetX }, { translateY: eyeOffsetY }],
            },
          ]}
        >
          {/* Gözler */}
          <View style={[styles.eyesRow, { top: eyeTop, gap: eyeGap }]}>
            <AnimatedView
              style={[
                styles.eye,
                {
                  width: eyeW,
                  height: eyeH,
                  borderRadius: eyeW / 2,
                  opacity: openEye,
                  transform: [{ scaleY: blinkScaleY }],
                },
              ]}
            >
              <View
                style={[
                  styles.eyeShine,
                  {
                    width: eyeW * 0.38,
                    height: eyeW * 0.38,
                    borderRadius: eyeW * 0.19,
                    top: eyeH * 0.18,
                    left: eyeW * 0.2,
                  },
                ]}
              />
            </AnimatedView>

            <AnimatedView
              style={[
                styles.eye,
                {
                  width: eyeW,
                  height: eyeH,
                  borderRadius: eyeW / 2,
                  opacity: openEye,
                  transform: [{ scaleY: blinkScaleY }],
                },
              ]}
            >
              <View
                style={[
                  styles.eyeShine,
                  {
                    width: eyeW * 0.38,
                    height: eyeW * 0.38,
                    borderRadius: eyeW * 0.19,
                    top: eyeH * 0.18,
                    left: eyeW * 0.2,
                  },
                ]}
              />
            </AnimatedView>
          </View>

          {/* Kapalı gözler: aşağı bakan kirpik çizgisi */}
          <AnimatedView
            style={[styles.eyesRow, { top: eyeTop + eyeH * 0.3, gap: eyeGap * 0.62, opacity: lid }]}
          >
            {[0, 1].map((k) => (
              <Svg key={k} width={eyeW * 1.4} height={eyeH * 0.62} viewBox="0 0 24 14">
                <Path
                  d="M3 3c3 8 15 8 18 0"
                  fill="none"
                  stroke="#1E1B4B"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />
              </Svg>
            ))}
          </AnimatedView>

          {/* Gülümseme */}
          <View style={{ position: 'absolute', top: eyeTop + eyeH * 0.92 }}>
            <Svg width={mouthW} height={mouthH} viewBox="0 0 24 12">
              <Path
                d="M3 3c2.5 6 15.5 6 18 0"
                fill="none"
                stroke="#1E1B4B"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </Svg>
          </View>
        </AnimatedView>
      </AnimatedView>
      {asleep ? <SleepZ size={size} /> : null}
    </Pressable>
  );
}

/** Başın sağ üstünden sırayla yükselip kaybolan üç "z". */
function SleepZ({ size }: { size: number }) {
  // Tek saat, üç faz: harfler bu değerden türetilir, döngü kendiliğinden başa sarar
  const clock = useMemo(() => new Animated.Value(0), []);
  const zs = useMemo(
    () =>
      [0, 0.2, 0.4].map((from) =>
        clock.interpolate({ inputRange: [from, from + 0.6], outputRange: [0, 1], extrapolate: 'clamp' })
      ),
    [clock]
  );

  useEffect(() => {
    const loop = Animated.loop(
      // Dizi içinde: tek başına native döngü web'de yalnız bir tur dönüyor
      Animated.sequence([
        Animated.timing(clock, { toValue: 1, duration: 4500, easing: Easing.linear, useNativeDriver: true }),
      ])
    );
    // Gözler kapandıktan sonra başlar
    const timer = setTimeout(() => loop.start(), 2300);
    return () => {
      clearTimeout(timer);
      loop.stop();
    };
  }, [clock]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {zs.map((v, i) => (
        <Animated.Text
          key={i}
          allowFontScaling={false}
          style={[
            styles.z,
            {
              left: size * 0.7,
              top: size * 0.02,
              fontSize: size * 0.26,
              opacity: v.interpolate({ inputRange: [0, 0.2, 0.7, 1], outputRange: [0, 1, 0.8, 0] }),
              transform: [
                { translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, size * 0.14, size * 0.1] }) },
                { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.5] }) },
                { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1.15] }) },
              ],
            },
          ]}
        >
          z
        </Animated.Text>
      ))}
    </View>
  );
}

// Maskot renkleri temadan bağımsız, bilerek sabit.
const styles = themedStyles(() => ({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  faceLayer: {
    alignItems: 'center',
  },
  eyesRow: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  eye: {
    backgroundColor: '#1E1B4B',
    overflow: 'hidden',
  },
  z: { position: 'absolute', color: '#818CF8', fontWeight: '900' },
  eyeShine: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
  },
}));

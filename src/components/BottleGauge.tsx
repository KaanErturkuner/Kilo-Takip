import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import Svg, { ClipPath, Defs, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { IconSparkle } from './Icons';
import { useSmoothNumber } from './ui';
import { t } from '../i18n';
import { colors, themedStyles } from '../themeContext';
import { bottleFor, mlLabel } from '../water';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

const VB_W = 140;
const VB_H = 260;
const TOP = 28;
const BOTTOM = 250;
const SPAN = BOTTOM - TOP;

/**
 * Kabın iç hacmi — su bu şeklin içine kırpılır. Hedefe göre pet şişe,
 * cam şişe ya da damacana çizilir; böylece 1,5 litrelik hedefle 6
 * litrelik hedef aynı kaba sığmış gibi görünmez.
 */
const SHAPES: Record<string, { path: string; cap: { x: number; w: number } }> = {
  // 0–2 L: ince pet şişe
  pet: {
    path: `
      M 56 28 L 84 28 L 84 62
      C 84 74, 118 86, 118 116
      L 118 228 C 118 244, 108 250, 98 250
      L 42 250 C 32 250, 22 244, 22 228
      L 22 116 C 22 86, 56 74, 56 62 Z
    `,
    cap: { x: 52, w: 36 },
  },
  // 2–4 L: omuzları köşeli, daha geniş cam şişe
  glass: {
    path: `
      M 60 24 L 80 24 L 80 58
      L 126 106 L 126 236
      C 126 246, 118 251, 108 251
      L 32 251 C 22 251, 14 246, 14 236
      L 14 106 L 60 58 Z
    `,
    cap: { x: 56, w: 28 },
  },
  // 4 L üstü: damacana
  carboy: {
    path: `
      M 52 18 L 88 18 L 88 46
      L 132 80 L 132 240
      C 132 248, 126 252, 118 252
      L 22 252 C 14 252, 8 248, 8 240
      L 8 80 L 52 46 Z
    `,
    cap: { x: 48, w: 44 },
  },
};

const CONFETTI_COLORS = ['#38BDF8', '#34D399', '#FBBF24', '#F472B6', '#A78BFA'];

/** Hedefe ulaşınca düşen konfeti — kutlama bitince kendini kapatır. */
function Confetti({ run }: { run: boolean }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        key: i,
        left: 6 + (i * 88) / 16 + (i % 3) * 4,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        delay: (i % 6) * 90,
        size: 6 + (i % 3) * 3,
      })),
    []
  );
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!run) return;
    t.setValue(0);
    Animated.timing(t, {
      toValue: 1,
      duration: 1800,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();
  }, [run, t]);

  if (!run) return null;

  return (
    <View pointerEvents="none" style={s.confetti}>
      {pieces.map((p) => (
        <Animated.View
          key={p.key}
          style={{
            position: 'absolute',
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 1.6,
            borderRadius: 2,
            backgroundColor: p.color,
            opacity: t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
            transform: [
              {
                translateY: t.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-20, 260],
                }),
              },
              {
                rotate: t.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', `${(p.key % 2 ? 1 : -1) * 540}deg`],
                }),
              },
            ],
          }}
        />
      ))}
    </View>
  );
}

export default function BottleGauge({
  value,
  goal,
  height = 260,
}: {
  value: number;
  goal: number;
  height?: number;
}) {
  const level = goal > 0 ? Math.min(1, Math.max(0, value / goal)) : 0;
  const anim = useRef(new Animated.Value(level)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const [party, setParty] = useState(false);
  const wasFull = useRef(level >= 1);

  const bottle = bottleFor(goal);
  const shape = SHAPES[bottle.kind] ?? SHAPES.pet;

  /**
   * Su seviyesi hedefine yumuşakça çıkar. Süre uygulamanın geri kalanıyla
   * aynı ölçüde (`useSmoothValue` 420 ms): daha uzunu, bardak eklendikten
   * sonra şişenin hâlâ dolmasını bekletiyor ve arayüzü yavaş hissettiriyor.
   * Gidiş-dönüş ya da zıplama yok — bu bir takip uygulaması.
   *
   * `useNativeDriver: false` zorunlu: SVG `y`/`height` özellikleri native
   * sürücüyü desteklemiyor.
   */
  useEffect(() => {
    const a = Animated.timing(anim, {
      toValue: level,
      duration: 460,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    a.start();
    return () => a.stop();
  }, [level, anim]);

  // Hedef bu ekranda doluyorsa kutla: şişe sallanır, konfeti düşer
  useEffect(() => {
    const full = level >= 1;
    if (full && !wasFull.current) {
      setParty(true);
      shake.setValue(0);
      Animated.sequence([
        Animated.delay(250),
        Animated.timing(shake, {
          toValue: 1,
          duration: 900,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ]).start();
      const t = setTimeout(() => setParty(false), 2200);
      wasFull.current = full;
      return () => clearTimeout(t);
    }
    wasFull.current = full;
  }, [level, shake]);

  const waterY = anim.interpolate({ inputRange: [0, 1], outputRange: [TOP + SPAN, TOP] });
  const waterH = anim.interpolate({ inputRange: [0, 1], outputRange: [0, SPAN] });
  const wobble = shake.interpolate({
    inputRange: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 1],
    outputRange: ['0deg', '-7deg', '7deg', '-5deg', '5deg', '-2deg', '0deg'],
  });

  const width = (height * VB_W) / VB_H;
  const full = level >= 1;

  /**
   * Okunan miktar ve yüzde suyla aynı ritimde değişir: su akarken rakamın
   * zıplaması göstergeyi geri kalmış gibi gösteriyordu. Ekran okuyucunun
   * duyduğu etiket aşağıda gerçek değeri söylüyor, ara değeri değil.
   */
  const shownMl = useSmoothNumber(value, 460);
  const pct = useSmoothNumber(Math.round(level * 100), 460);

  /** Kabın bölmeleri — her çizgi bir ölçek (500 / 750 / 1000 ml). */
  const ticks = useMemo(() => {
    if (goal <= 0) return [];
    const out: number[] = [];
    for (let ml = bottle.step; ml < goal; ml += bottle.step) out.push(ml / goal);
    return out.slice(0, 11);
  }, [goal, bottle.step]);

  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width, height }}>
        <Confetti run={party} />
        <Animated.View style={{ width, height, transform: [{ rotate: wobble }] }}>
          <Svg width={width} height={height} viewBox={`0 0 ${VB_W} ${VB_H}`}>
            <Defs>
              <ClipPath id="bottleClip">
                <Path d={shape.path} />
              </ClipPath>
              <LinearGradient id="water" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={full ? colors.good : colors.accent} stopOpacity="0.95" />
                <Stop
                  offset="1"
                  stopColor={full ? colors.good : colors.accentDeep}
                  stopOpacity="0.75"
                />
              </LinearGradient>
            </Defs>

            {/* Kapak */}
            <Rect x={shape.cap.x} y={8} width={shape.cap.w} height={20} rx={6} fill={colors.border} />

            {/* Kabın boş kısmı */}
            <Path d={shape.path} fill={colors.bgElevated} />

            {/* Su */}
            <G clipPath="url(#bottleClip)">
              <AnimatedRect x={0} width={VB_W} y={waterY} height={waterH} fill="url(#water)" />
            </G>

            {/* Ölçek çizgileri */}
            <G clipPath="url(#bottleClip)" opacity={0.3}>
              {ticks.map((f, i) => (
                <Line
                  key={i}
                  x1={0}
                  x2={VB_W}
                  y1={TOP + SPAN * (1 - f)}
                  y2={TOP + SPAN * (1 - f)}
                  stroke={colors.text}
                  strokeWidth={1}
                  strokeDasharray="4 6"
                />
              ))}
            </G>

            {/* Dış hat */}
            <Path d={shape.path} fill="none" stroke={colors.border} strokeWidth={3} />
          </Svg>
        </Animated.View>
      </View>

      <View
        style={s.readout}
        accessible
        accessibilityLabel={
          full
            ? t('water.gauge.a11yFull', { value: mlLabel(value), goal: mlLabel(goal) })
            : t('water.gauge.a11yPct', {
                value: mlLabel(value),
                goal: mlLabel(goal),
                pct: Math.round(level * 100),
              })
        }
      >
        <Text style={[s.value, full && { color: colors.good }]}>{mlLabel(shownMl)}</Text>
        <Text style={s.goal}>/ {mlLabel(goal)}</Text>
      </View>
      <View style={s.pctRow} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {full ? <IconSparkle color={colors.good} size={16} /> : null}
        <Text style={[s.pct, full && { color: colors.good }]}>
          {full ? t('water.gauge.done') : t('water.gauge.pct', { pct })}
        </Text>
      </View>
      <Text style={s.kind}>
        {t('water.gauge.kind', { bottle: bottle.label, step: mlLabel(bottle.step) })}
      </Text>
    </View>
  );
}

const s = themedStyles((colors) => ({
  readout: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginTop: 14 },
  value: { color: colors.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.8 },
  goal: { color: colors.textDim, fontSize: 16, fontWeight: '700', marginBottom: 4 },
  pctRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  pct: { color: colors.textDim, fontSize: 13, fontWeight: '700', marginTop: 4 },
  kind: { color: colors.textFaint, fontSize: 11.5, marginTop: 3 },
  confetti: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 2 },
}));

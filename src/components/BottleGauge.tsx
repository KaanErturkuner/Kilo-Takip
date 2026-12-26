import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { IconSparkle } from './Icons';
import { useSmoothNumber } from './ui';
import WaterBottle from './WaterBottle';
import { t } from '../i18n';
import { colors, themedStyles } from '../themeContext';
import { bottleFor, mlLabel } from '../water';

/** Su kaba dolduktan sonra başlasın (WaterBottle 700 ms'de dolar). */
const PARTY_DELAY = 600;
const PARTY_MS = 1500;
/** Damla renkleri şişedeki suyun kendisinden; temadan bağımsız. */
const DROP_COLORS = ['#3FA3DC', '#6FD3EA', '#8FDDF3'];

/** Şişenin çevresine yukarı doğru sıçrayıp düşen damlalar: açı (derece), uzaklık, boy. */
const DROPS = Array.from({ length: 18 }, (_, i) => {
  const angle = ((-165 + (i * 150) / 17) * Math.PI) / 180;
  const reach = 105 + ((i * 37) % 45);
  return {
    x: Math.cos(angle) * reach,
    y: Math.sin(angle) * reach,
    size: 7 + ((i * 5) % 7),
    color: DROP_COLORS[i % DROP_COLORS.length],
    start: 0.04 + (i % 4) * 0.03,
  };
});

/** Kutlama: iki halka yayılır, damlalar sıçrayıp düşer. `p` 0 ve 1'de görünmezdir. */
function Splash({ p }: { p: Animated.Value }) {
  return (
    <View pointerEvents="none" style={s.splash}>
      {[0, 0.16].map((from) => (
        <Animated.View
          key={from}
          style={[
            s.ring,
            {
              opacity: p.interpolate({
                inputRange: [from, from + 0.06, from + 0.55],
                outputRange: [0, 0.55, 0],
                extrapolate: 'clamp',
              }),
              transform: [
                {
                  scale: p.interpolate({
                    inputRange: [from, from + 0.55],
                    outputRange: [0.55, 1.35],
                    extrapolate: 'clamp',
                  }),
                },
              ],
            },
          ]}
        />
      ))}
      {DROPS.map((d, i) => {
        const at = [d.start, d.start + 0.2, d.start + 0.4, d.start + 0.8];
        const move = (outputRange: number[]) =>
          p.interpolate({ inputRange: at, outputRange, extrapolate: 'clamp' });
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              width: d.size,
              height: d.size,
              borderRadius: d.size / 2,
              backgroundColor: d.color,
              opacity: p.interpolate({
                inputRange: [d.start, d.start + 0.04, d.start + 0.5, d.start + 0.8],
                outputRange: [0, 1, 1, 0],
                extrapolate: 'clamp',
              }),
              transform: [
                { translateX: move([0, d.x * 0.7, d.x, d.x * 1.15]) },
                // Tepe noktasından sonra yer çekimiyle düşer
                { translateY: move([0, d.y * 0.85, d.y, d.y + 130]) },
                { scale: move([0.4, 1, 1, 0.6]) },
              ],
            }}
          />
        );
      })}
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
  const full = level >= 1;
  /** Kutlamanın ilerlemesi; 0 ve 1 durağan hâl. */
  const party = useMemo(() => new Animated.Value(0), []);
  /** Onay rozeti: hedef doluyken durur, ekran dolu açıldıysa baştan görünür. */
  const badge = useMemo(() => new Animated.Value(value >= goal && goal > 0 ? 1 : 0), []); // eslint-disable-line react-hooks/exhaustive-deps
  const wasFull = useRef(full);
  const [reduced, setReduced] = useState(false);

  const bottle = bottleFor(goal);

  useEffect(() => {
    let on = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((r) => on && setReduced(r))
      .catch(() => {});
    return () => {
      on = false;
    };
  }, []);

  // Hedef bu ekranda doluyorsa kutla. Geri alınıp yeniden dolarsa yeniden oynar.
  useEffect(() => {
    if (full === wasFull.current) return;
    wasFull.current = full;
    party.setValue(0);
    if (!full || reduced) {
      badge.setValue(full ? 1 : 0);
      return;
    }
    badge.setValue(0);
    // Durdurma yok: yeni bir değişiklik `setValue` ile öncekini keser
    Animated.parallel([
      Animated.timing(party, {
        toValue: 1,
        delay: PARTY_DELAY,
        duration: PARTY_MS,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      Animated.spring(badge, {
        toValue: 1,
        delay: PARTY_DELAY + 250,
        friction: 5,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start();
  }, [full, reduced, party, badge]);

  // Şişe hafifçe çöker, zıplar ve yerine oturur
  const beats = [0, 0.07, 0.2, 0.34, 0.42, 0.5, 1];
  const hop = party.interpolate({ inputRange: beats, outputRange: [0, 0, -16, 0, -5, 0, 0] });
  const squashY = party.interpolate({ inputRange: beats, outputRange: [1, 0.95, 1.03, 0.97, 1.01, 1, 1] });
  const squashX = party.interpolate({ inputRange: beats, outputRange: [1, 1.04, 0.98, 1.03, 1, 1, 1] });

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
      <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
        <Splash p={party} />
        <Animated.View
          style={{ transform: [{ translateY: hop }, { scaleX: squashX }, { scaleY: squashY }] }}
        >
          <WaterBottle
            frac={level}
            height={height}
            kind={bottle.kind === 'carboy' ? 'jug' : 'flask'}
            ticks={ticks}
          />
        </Animated.View>
        <Animated.View pointerEvents="none" style={[s.badge, { opacity: badge, transform: [{ scale: badge }] }]}>
          <Svg width={24} height={24} viewBox="0 0 24 24">
            <Path
              d="M5.5 12.6l4.3 4.3 8.7-9.6"
              fill="none"
              stroke={colors.bg}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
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
  splash: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 3,
    borderColor: colors.accent,
  },
  badge: {
    position: 'absolute',
    right: -6,
    bottom: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.good,
    borderWidth: 3,
    borderColor: colors.card,
  },
}));

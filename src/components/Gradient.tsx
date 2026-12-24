import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { usePalette } from '../themeContext';

let counter = 0;
const nextId = () => `grad${++counter}`;

/** Seçilen tema renklerinden yatay gradyan şerit. */
export function GradientBar({
  height = 4,
  radius = 2,
  colors,
  style,
}: {
  height?: number;
  radius?: number;
  colors?: string[];
  style?: ViewStyle;
}) {
  const palette = usePalette();
  const stops = colors?.length ? colors : palette.gradient;
  const id = React.useMemo(() => nextId(), []);

  return (
    <View style={[{ height, borderRadius: radius, overflow: 'hidden' }, style]}>
      <Svg width="100%" height={height}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
            {stops.map((c, i) => (
              <Stop
                key={i}
                offset={stops.length === 1 ? '0' : `${(i / (stops.length - 1)) * 100}%`}
                stopColor={c}
              />
            ))}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={height} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/**
 * Uygulama simgesinin içindeki rozet: zemin seçilen renklerin gradyanı,
 * ortadaki K harfi sabit. Telefon ana ekranındaki simge ancak yeni bir
 * sürüm derlenince değişir, uygulama içindeki bu rozet temayı takip eder.
 */
export function LogoBadge({
  size = 64,
  colors,
  letterColor,
}: {
  size?: number;
  colors?: string[];
  letterColor?: string;
}) {
  const palette = usePalette();
  const stops = colors?.length ? colors : palette.gradient;
  const id = React.useMemo(() => nextId(), []);
  const r = Math.round((size * 18) / 56);

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            {stops.map((c, i) => (
              <Stop
                key={i}
                offset={stops.length === 1 ? '0' : `${(i / (stops.length - 1)) * 100}%`}
                stopColor={c}
              />
            ))}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width={size} height={size} rx={r} ry={r} fill={`url(#${id})`} />
      </Svg>
      <Svg width={size} height={size} viewBox="4 4 56 56" style={s.center}>
        <Path
          d="M23 18v28M42 18L25 32l17 14"
          fill="none"
          stroke={letterColor ?? palette.onAccent}
          strokeWidth={6.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

const s = StyleSheet.create({
  center: { position: 'absolute', left: 0, top: 0 },
});

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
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
  const r = Math.round(size * 0.27);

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
      <View style={[s.center, { width: size, height: size }]}>
        <Text
          style={{
            color: letterColor ?? palette.onAccent,
            fontSize: Math.round(size * 0.52),
            fontWeight: '900',
            letterSpacing: -1,
          }}
        >
          K
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  center: { position: 'absolute', left: 0, top: 0, alignItems: 'center', justifyContent: 'center' },
});

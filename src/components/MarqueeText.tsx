import React, { useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleProp, TextStyle, View } from 'react-native';

/**
 * Tek satıra sığmayan yazıyı dokununca sağa sola kaydırarak okutur.
 * Sürekli hareket göz yorduğu için animasyon yalnızca dokunuşla başlar.
 */
export default function MarqueeText({
  children,
  style,
  numberOfLines = 1,
}: {
  children: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  const [boxWidth, setBoxWidth] = useState(0);
  const [textWidth, setTextWidth] = useState(0);
  const [running, setRunning] = useState(false);
  const x = useRef(new Animated.Value(0)).current;

  const overflow = textWidth > boxWidth + 2;

  const start = () => {
    if (!overflow || running) return;
    const distance = textWidth - boxWidth;
    setRunning(true);
    Animated.sequence([
      Animated.delay(150),
      Animated.timing(x, {
        toValue: -distance,
        duration: Math.max(1600, distance * 22),
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.delay(900),
      Animated.timing(x, {
        toValue: 0,
        duration: Math.max(900, distance * 12),
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => setRunning(false));
  };

  return (
    <Pressable onPress={start} onLayout={(e) => setBoxWidth(e.nativeEvent.layout.width)}>
      <View style={{ overflow: 'hidden', flexDirection: 'row' }}>
        <Animated.Text
          numberOfLines={numberOfLines}
          onLayout={(e) => setTextWidth(e.nativeEvent.layout.width)}
          style={[style, { flexShrink: 0, transform: [{ translateX: x }] }]}
        >
          {children}
        </Animated.Text>
      </View>
    </Pressable>
  );
}

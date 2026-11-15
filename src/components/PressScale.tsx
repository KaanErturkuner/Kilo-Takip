import React, { useState } from 'react';
import { Animated, Pressable, StyleProp, ViewStyle } from 'react-native';

/**
 * Dokunma geri bildirimi: basılı tutulunca kart hafifçe küçülür, bırakılınca yaylanarak
 * eski boyutuna döner. Kartlar, yatay sıralar ve düğmeler için tek ortak davranış.
 */
export default function PressScale({
  onPress,
  style,
  children,
  accessibilityRole,
  accessibilityLabel,
}: {
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
  accessibilityRole?: 'button' | 'checkbox';
  accessibilityLabel?: string;
}) {
  const [sc] = useState(() => new Animated.Value(1));

  const to = (value: number) =>
    Animated.spring(sc, { toValue: value, useNativeDriver: true, friction: 6, tension: 220 }).start();

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => to(0.97)}
      onPressOut={() => to(1)}
      accessibilityRole={accessibilityRole ?? 'button'}
      accessibilityLabel={accessibilityLabel}
    >
      <Animated.View style={[style, { transform: [{ scale: sc }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

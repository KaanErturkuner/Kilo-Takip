import React, { useEffect, useState } from 'react';
import { Animated, StyleProp, ViewStyle } from 'react-native';

/**
 * Giriş hareketi: içerik aşağıdan yumuşakça belirir. `delay` ile bölümler sırayla açılır.
 * Yalnızca transform ve opacity animasyonlanır; native sürücüde çalışır, takılmaz.
 */
export default function Reveal({
  delay = 0,
  children,
  style,
}: {
  delay?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const [v] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const anim = Animated.timing(v, { toValue: 1, duration: 460, delay, useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [v, delay]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v,
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

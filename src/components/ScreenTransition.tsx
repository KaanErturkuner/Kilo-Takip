import React, { useEffect, useMemo } from 'react';
import { Animated, Easing } from 'react-native';
import { useTour } from '../tour';

/**
 * Ekran geçişi: yeni ekran, Spor'daki bölümler gibi aşağıdan yumuşakça belirir.
 * Ekran değişince `key` ile yeniden kurulur. Tanıtım turu ekrandaki yerleri
 * ölçtüğü için tur açıkken hareket yok.
 */
export default function ScreenTransition({ children }: { children: React.ReactNode }) {
  const { active: touring } = useTour();
  const v = useMemo(() => new Animated.Value(0), []);

  useEffect(() => {
    if (touring) {
      v.setValue(1);
      return;
    }
    const anim = Animated.timing(v, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [v, touring]);

  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: v,
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [22, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

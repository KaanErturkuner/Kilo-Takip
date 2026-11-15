import React, { useEffect, useState } from 'react';
import { Animated, View } from 'react-native';
import { themedStyles } from '../themeContext';

/** İlerleme çubuğu: değer değiştiğinde doluluk yumuşakça kayar. `progress` 0–1 arasıdır. */
export default function ProgressBar({ progress }: { progress: number }) {
  const [w] = useState(() => new Animated.Value(0));
  const clamped = Math.max(0, Math.min(1, progress));

  useEffect(() => {
    const anim = Animated.timing(w, { toValue: clamped, duration: 650, useNativeDriver: false });
    anim.start();
    return () => anim.stop();
  }, [w, clamped]);

  return (
    <View style={s.track}>
      <Animated.View
        style={[s.fill, { width: w.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]}
      />
    </View>
  );
}

const s = themedStyles((colors) => ({
  track: { height: 8, borderRadius: 4, backgroundColor: colors.border, marginTop: 14, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.accent },
}));

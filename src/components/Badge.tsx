import React from 'react';
import { View } from 'react-native';
import type { BadgeIcon } from '../achievements';
import type { MedalTier } from '../theme';
import { usePalette } from '../themeContext';
import Gorsel from './Gorsel';

/**
 * Başarım rozeti: konuya özel 3B madalya. Seviye sağ alttaki renk noktasıyla,
 * kilitli rozet soluk görsel ve kesik çizgili halkayla ayrışır.
 */
export default function Badge({
  tier,
  icon,
  locked = false,
  size = 56,
}: {
  tier: MedalTier;
  icon: BadgeIcon;
  locked?: boolean;
  size?: number;
}) {
  const colors = usePalette();
  const dot = Math.round(size * 0.24);

  return (
    <View style={{ width: size, height: size }}>
      <View style={{ opacity: locked ? 0.3 : 1 }}>
        <Gorsel ad={`badge_${icon}`} size={size} />
      </View>
      {locked ? (
        <View
          style={{
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: colors.textFaint,
          }}
        />
      ) : (
        <View
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            width: dot,
            height: dot,
            borderRadius: dot / 2,
            borderWidth: 1.5,
            borderColor: colors.card,
            backgroundColor: colors.medal[tier],
          }}
        />
      )}
    </View>
  );
}

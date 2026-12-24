import React from 'react';
import { Image } from 'react-native';
import type { FocusKey } from '../focusAreas';

/** Odak bölgesinin kasları boyalı 3B figür; ön ya da arka yüz görselin içinde. */
const FIGURES: Record<FocusKey, number> = {
  chest: require('../../assets/gorsel/body_chest.webp'),
  back: require('../../assets/gorsel/body_back.webp'),
  shoulder: require('../../assets/gorsel/body_shoulder.webp'),
  arms: require('../../assets/gorsel/body_arms.webp'),
  quad: require('../../assets/gorsel/body_quad.webp'),
  posterior: require('../../assets/gorsel/body_posterior.webp'),
  calf: require('../../assets/gorsel/body_calf.webp'),
  core: require('../../assets/gorsel/body_core.webp'),
};

export default function BodyFigure({ area, width = 64 }: { area: FocusKey; width?: number }) {
  return (
    <Image
      source={FIGURES[area]}
      style={{ width, height: (width * 430) / 200 }}
      resizeMode="contain"
      fadeDuration={0}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}

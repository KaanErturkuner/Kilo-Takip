import React from 'react';
import { Image } from 'react-native';

/** Paketlenen 3B görseller (assets/gorsel). Yeni görsel eklerken buraya satır ekle. */
export const GORSELLER = {
  ArtScale: require('../../assets/gorsel/ArtScale.webp'),
  ArtGym: require('../../assets/gorsel/ArtGym.webp'),
  ArtHome: require('../../assets/gorsel/ArtHome.webp'),
  ArtBodyweight: require('../../assets/gorsel/ArtBodyweight.webp'),
  bike: require('../../assets/gorsel/bike.webp'),
  calisthenics: require('../../assets/gorsel/calisthenics.webp'),
  cardio: require('../../assets/gorsel/cardio.webp'),
  pilates_mat: require('../../assets/gorsel/pilates_mat.webp'),
  pilates_reformer: require('../../assets/gorsel/pilates_reformer.webp'),
  pilates: require('../../assets/gorsel/pilates.webp'),
  run: require('../../assets/gorsel/run.webp'),
  swim: require('../../assets/gorsel/swim.webp'),
  tennis: require('../../assets/gorsel/tennis.webp'),
  walk: require('../../assets/gorsel/walk.webp'),
  badge_chef: require('../../assets/gorsel/badge_chef.webp'),
  badge_drop: require('../../assets/gorsel/badge_drop.webp'),
  badge_gym: require('../../assets/gorsel/badge_gym.webp'),
  badge_meal: require('../../assets/gorsel/badge_meal.webp'),
  badge_program: require('../../assets/gorsel/badge_program.webp'),
  badge_scale: require('../../assets/gorsel/badge_scale.webp'),
  badge_sport: require('../../assets/gorsel/badge_sport.webp'),
  badge_star: require('../../assets/gorsel/badge_star.webp'),
  mini_dizzy: require('../../assets/gorsel/mini_dizzy.webp'),
  mini_pizza: require('../../assets/gorsel/mini_pizza.webp'),
  water_glass: require('../../assets/gorsel/water_glass.webp'),
  water_flask: require('../../assets/gorsel/water_flask.webp'),
  water_jug: require('../../assets/gorsel/water_jug.webp'),
} as const;

export type GorselAd = keyof typeof GORSELLER;

/** Süs görseli: bilgi taşımaz, ekran okuyucudan gizlenir. */
export default function Gorsel({ ad, size }: { ad: GorselAd; size: number }) {
  return (
    <Image
      source={GORSELLER[ad]}
      style={{ width: size, height: size }}
      resizeMode="contain"
      fadeDuration={0}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}

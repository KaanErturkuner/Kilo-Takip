import React from 'react';
import { ScrollView } from 'react-native';

/**
 * Tek yatay sıra: parmakla sağa ya da sola kaydırılır, her kart bir sonrakine
 * yaslanarak durur. Ekran kenar boşluğu (`gutter`) kartların başına ve sonuna
 * uygulanır; kenardan taşan kart bir sonrakinin varlığını gösterir.
 */
export default function HScroll({
  itemWidth,
  gap = 12,
  gutter = 18,
  children,
}: {
  itemWidth: number;
  gap?: number;
  gutter?: number;
  children: React.ReactNode;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={itemWidth + gap}
      snapToAlignment="start"
      contentContainerStyle={{ paddingHorizontal: gutter, gap }}
      style={{ marginHorizontal: -gutter }}
    >
      {children}
    </ScrollView>
  );
}

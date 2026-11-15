import React from 'react';
import Svg, { Circle, G, Path } from 'react-native-svg';
import type { BadgeIcon } from '../achievements';
import { alpha, MedalTier, readableOn } from '../theme';
import { usePalette } from '../themeContext';

/**
 * Başarım rozeti: kurdeleli madalya. Seviyenin rengi madalyanın kendisi,
 * ortadaki işaret başarımın konusu. Kilitli rozet soluk ve kesik çizgili
 * durur — yalnızca renkle değil şekille de ayrışsın.
 */

const line = (color: string, w = 2) => ({
  stroke: color,
  strokeWidth: w,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none' as const,
});

/** 24'lük kutuda çizilen konu işaretleri; madalyanın ortasına ölçeklenir. */
function Glyph({ icon, color }: { icon: BadgeIcon; color: string }) {
  switch (icon) {
    case 'program':
      return (
        <>
          <Path d="M5 6.5h14v12.5H5z" {...line(color)} />
          <Path d="M5 10h14M9 4v4M15 4v4" {...line(color)} />
          <Path d="M8.6 14.6l2.2 2.2 4.4-4.6" {...line(color, 2.2)} />
        </>
      );
    case 'sport':
      return <Path d="M3.5 12h2M18.5 12h2M6 8.5v7M18 8.5v7M8.5 10v4M15.5 10v4M8.5 12h7" {...line(color, 2.2)} />;
    case 'gym':
      return (
        <>
          <Path d="M7 9.5a5 5 0 0 1 10 0" {...line(color)} />
          <Path d="M5.5 10h13l-1.4 9h-10.2z" {...line(color)} />
        </>
      );
    case 'scale':
      return (
        <>
          <Path d="M5 7.5a2.5 2.5 0 0 1 2.5-2.5h9A2.5 2.5 0 0 1 19 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 16.5z" {...line(color)} />
          <Path d="M9 10.5a3 3 0 0 1 6 0M12 10.5l1.4-1.6" {...line(color)} />
        </>
      );
    case 'drop':
      return <Path d="M12 4c3.2 3.7 5.3 6.5 5.3 9.2a5.3 5.3 0 0 1-10.6 0C6.7 10.5 8.8 7.7 12 4z" {...line(color)} />;
    case 'meal':
      return <Path d="M8 4v7a2 2 0 0 0 2 2v7M6 4v5M10 4v5M16.5 4c-1.6 1.5-2.2 3.8-2.2 6.2h2.7V20" {...line(color)} />;
    case 'chef':
      return (
        <>
          <Path d="M8 14.5a3.6 3.6 0 0 1-.6-7.1 4.7 4.7 0 0 1 9.2 0 3.6 3.6 0 0 1-.6 7.1z" {...line(color)} />
          <Path d="M8 14.5V19h8v-4.5M10.5 16.5h3" {...line(color)} />
        </>
      );
    case 'star':
    default:
      return <Path d="M12 4.2l2.3 4.8 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z" {...line(color)} />;
  }
}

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
  const metal = colors.medal[tier];
  const face = locked ? colors.cardAlt : metal;
  const glyph = locked ? colors.textFaint : readableOn(metal);
  const ribbon = locked ? colors.border : alpha(metal, 0.75);
  const h = (size * 56) / 48;

  return (
    <Svg width={size} height={h} viewBox="0 0 48 56">
      {/* Kurdele */}
      <Path d="M14 2h8l4 16h-8z" fill={ribbon} />
      <Path d="M34 2h-8l-4 16h8z" fill={locked ? colors.border : alpha(metal, 0.55)} />
      {/* Madalya */}
      <Circle cx="24" cy="35" r="19" fill={face} />
      <Circle
        cx="24"
        cy="35"
        r="15.5"
        fill="none"
        stroke={locked ? colors.textFaint : alpha(glyph, 0.35)}
        strokeWidth={1.4}
        strokeDasharray={locked ? '2.5 2.5' : undefined}
      />
      {/* Elmas seviyesinde küçük parıltı */}
      {tier === 'diamond' && !locked ? (
        <Path d="M38 18l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" fill={colors.paper} />
      ) : null}
      <G transform="translate(14.4 25.4) scale(0.8)">
        <Glyph icon={icon} color={glyph} />
      </G>
    </Svg>
  );
}

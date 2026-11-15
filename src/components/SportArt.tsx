import React from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

/**
 * Serbest spor kartlarının anahtar görselleri: tek renkli çizgisel sahneler, 64×64.
 * Renk türün kendi rengidir; her tür için kendi sahnesi çizilir (ikon kütüphanesi yok).
 */

const VB = 64;

const line = (color: string, w = 2.4) => ({
  stroke: color,
  strokeWidth: w,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none' as const,
});

function scene(kind: string, c: string) {
  const l = line(c);
  switch (kind) {
    case 'walk':
      return (
        <G>
          <Circle cx={34} cy={12} r={5} fill={c} />
          <Path d="M33 20 L31 38" {...l} />
          <Path d="M32 26 L24 34 M32 26 L41 31" {...l} />
          <Path d="M31 38 L25 54 M31 38 L40 52" {...l} />
          <Path d="M10 60 L54 60" {...line(c, 1.6)} opacity={0.5} />
        </G>
      );
    case 'run':
      return (
        <G>
          <Circle cx={40} cy={10} r={5} fill={c} />
          <Path d="M38 18 L30 36" {...l} />
          <Path d="M36 24 L48 28 M34 26 L22 22" {...l} />
          <Path d="M30 36 L40 46 L46 58 M30 36 L19 46 L14 54" {...l} />
          <Path d="M8 60 L56 60" {...line(c, 1.6)} opacity={0.5} />
        </G>
      );
    case 'bike':
      return (
        <G>
          <Circle cx={16} cy={44} r={10} {...l} />
          <Circle cx={48} cy={44} r={10} {...l} />
          <Path d="M16 44 L27 30 L40 30 L48 44 M27 30 L34 44 L16 44 M40 30 L42 20 L48 20 M22 24 L30 24" {...l} />
        </G>
      );
    case 'swim':
      return (
        <G>
          <Circle cx={36} cy={22} r={5} fill={c} />
          <Path d="M22 30 Q30 26 40 30" {...l} />
          <Path d="M4 40 Q11 34 18 40 T32 40 T46 40 T60 40" {...line(c)} />
          <Path d="M4 52 Q11 46 18 52 T32 52 T46 52 T60 52" {...line(c, 1.6)} opacity={0.5} />
        </G>
      );
    case 'tennis':
      return (
        <G>
          <Ellipse cx={26} cy={24} rx={12} ry={16} rotation={-30} origin="26, 24" {...l} />
          <Path d="M34 36 L44 52" {...l} />
          <Circle cx={50} cy={14} r={5} fill={c} />
        </G>
      );
    case 'pilates':
      return (
        <G>
          <Circle cx={32} cy={32} r={22} {...l} />
          <Circle cx={32} cy={20} r={4} fill={c} />
          <Path d="M32 26 L32 40 M32 30 L24 36 M32 30 L40 36 M32 40 L26 50 M32 40 L38 50" {...l} />
        </G>
      );
    case 'calisthenics':
      return (
        <G>
          <Path d="M8 12 L56 12" {...line(c, 3)} />
          <Circle cx={32} cy={24} r={4} fill={c} />
          <Path d="M32 28 L32 42 M32 30 L24 14 M32 30 L40 14 M32 42 L26 56 M32 42 L38 56" {...l} />
        </G>
      );
    case 'cardio':
      return (
        <G>
          <Path d="M6 34 L20 34 L26 22 L33 44 L39 28 L44 34 L58 34" {...l} />
          <Path d="M32 56 Q22 48 22 40 Q22 34 26 34 Q30 34 32 38 Q34 34 38 34 Q42 34 42 40 Q42 48 32 56 Z" {...line(c, 1.6)} opacity={0.5} />
        </G>
      );
    default:
      return (
        <G>
          <Circle cx={32} cy={36} r={18} {...l} />
          <Path d="M28 8 L36 8 M32 8 L32 18" {...l} />
          <Path d="M32 36 L32 26 M32 36 L40 40" {...l} />
        </G>
      );
  }
}

export default function SportArt({ kind, color, size = 56 }: { kind: string; color: string; size?: number }) {
  return <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>{scene(kind, color)}</Svg>;
}

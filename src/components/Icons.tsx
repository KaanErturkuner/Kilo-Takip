import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

type P = { color: string; size?: number };

const base = (color: string) => ({
  stroke: color,
  strokeWidth: 1.9,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none',
});

/** Gezinme simgeleri biraz daha kalın. */
const nav = (color: string) => ({ ...base(color), strokeWidth: 2 });

export function IconToday({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="4" {...nav(color)} />
      <Path d="M12 2v2" {...nav(color)} />
      <Path d="M12 20v2" {...nav(color)} />
      <Path d="m4.93 4.93 1.41 1.41" {...nav(color)} />
      <Path d="m17.66 17.66 1.41 1.41" {...nav(color)} />
      <Path d="M2 12h2" {...nav(color)} />
      <Path d="M20 12h2" {...nav(color)} />
      <Path d="m6.34 17.66-1.41 1.41" {...nav(color)} />
      <Path d="m19.07 4.93-1.41 1.41" {...nav(color)} />
    </Svg>
  );
}

export function IconChart({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 3v16a2 2 0 0 0 2 2h16" {...nav(color)} />
      <Path d="m7 14 4-4 3 3 5-6" {...nav(color)} />
      <Circle cx="19" cy="7" r="1.5" {...nav(color)} />
    </Svg>
  );
}

export function IconDiet({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 3a9 9 0 0 0-8.49 6H20.49A9 9 0 0 0 12 3Z" {...nav(color)} />
      <Path d="M3 13h18a8 8 0 0 1-18 0Z" {...nav(color)} />
      <Path d="M8 21h8" {...nav(color)} />
    </Svg>
  );
}

export function IconBody({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="5.5" r="2.5" {...nav(color)} />
      <Path d="M5 10.5c2.2-1 4.6-1.5 7-1.5s4.8.5 7 1.5" {...nav(color)} />
      <Path d="M9.5 10.5 8 21" {...nav(color)} />
      <Path d="M14.5 10.5 16 21" {...nav(color)} />
      <Path d="M9 15h6" {...nav(color)} />
    </Svg>
  );
}

export function IconSport({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={2.5} y={9} width={3} height={6} rx={1} {...nav(color)} />
      <Rect x={5.5} y={6.5} width={2.5} height={11} rx={1} {...nav(color)} />
      <Rect x={16} y={6.5} width={2.5} height={11} rx={1} {...nav(color)} />
      <Rect x={18.5} y={9} width={3} height={6} rx={1} {...nav(color)} />
      <Path d="M8 12h8" {...nav(color)} />
    </Svg>
  );
}

export function IconWater({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 2.7c0 0-7 7.6-7 12.8a7 7 0 0 0 14 0C19 10.3 12 2.7 12 2.7Z" {...nav(color)} />
      <Path d="M9.5 15.5a2.8 2.8 0 0 0 2.5 2.5" {...nav(color)} />
    </Svg>
  );
}

export function IconSettings({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="3" {...nav(color)} />
      <Path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" {...nav(color)} />
    </Svg>
  );
}

export function IconMenu({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 7h16" {...nav(color)} />
      <Path d="M4 12h12" {...nav(color)} />
      <Path d="M4 17h16" {...nav(color)} />
    </Svg>
  );
}

export function IconPlus({ color, size = 20 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 5v14M5 12h14" {...base(color)} />
    </Svg>
  );
}

export function IconArrow({ color, size = 16, dir = 'up' }: P & { dir?: 'up' | 'down' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {dir === 'up' ? (
        <Path d="M12 19V5M6 11l6-6 6 6" {...base(color)} />
      ) : (
        <Path d="M12 5v14M6 13l6 6 6-6" {...base(color)} />
      )}
    </Svg>
  );
}

/* --- Menü ve kayıt ekranları --- */

export function IconBell({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M18 16v-5a6 6 0 1 0-12 0v5l-1.6 2.2h15.2z" {...base(color)} />
      <Path d="M10 20.5a2.2 2.2 0 0 0 4 0" {...base(color)} />
    </Svg>
  );
}

export function IconTape({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3.5 8.5h17v7h-17z" {...base(color)} />
      <Path d="M7.5 8.5v3M11 8.5v4.2M14.5 8.5v3M18 8.5v4.2" {...base(color)} />
    </Svg>
  );
}

export function IconCart({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 4.5h2.2l2.3 9.8a2 2 0 0 0 2 1.5h6.8a2 2 0 0 0 1.9-1.4L20 7.5H6.2" {...base(color)} />
      <Circle cx="10" cy="19.5" r="1.3" {...base(color)} />
      <Circle cx="17" cy="19.5" r="1.3" {...base(color)} />
    </Svg>
  );
}

export function IconLab({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M10 3v6.4l-5 8.3A2 2 0 0 0 6.7 21h10.6a2 2 0 0 0 1.7-3.3l-5-8.3V3" {...base(color)} />
      <Path d="M8.8 3h6.4" {...base(color)} />
      <Path d="M7.6 15.5h8.8" {...base(color)} />
    </Svg>
  );
}

export function IconBook({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 6.8C10.4 5.2 8.3 4.6 4.5 4.6v13c3.8 0 5.9.6 7.5 2.2 1.6-1.6 3.7-2.2 7.5-2.2v-13c-3.8 0-5.9.6-7.5 2.2z" {...base(color)} />
      <Path d="M12 6.8v13" {...base(color)} />
    </Svg>
  );
}

export function IconFolder({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 7a2 2 0 0 1 2-2h3.8l2.2 2.6H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" {...base(color)} />
    </Svg>
  );
}

export function IconFile({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" {...base(color)} />
      <Path d="M14 3v5h5" {...base(color)} />
    </Svg>
  );
}

export function IconAlert({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 4.2l8.6 14.8H3.4z" {...base(color)} />
      <Path d="M12 10v4.2M12 16.9v.1" {...base(color)} />
    </Svg>
  );
}

/* --- Antrenman türleri --- */

export function IconPush({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5 15.5h14" {...base(color)} />
      <Path d="M5 12.5v6M19 12.5v6" {...base(color)} />
      <Path d="M12 11.5V4M8.8 7.2L12 4l3.2 3.2" {...base(color)} />
    </Svg>
  );
}

export function IconPull({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5 5.5h14" {...base(color)} />
      <Path d="M5 2.5v6M19 2.5v6" {...base(color)} />
      <Path d="M12 9.5V17M8.8 13.8L12 17l3.2-3.2" {...base(color)} />
    </Svg>
  );
}

export function IconLeg({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="4.3" r="1.9" {...base(color)} />
      <Path d="M12 6.4v4.4l-3.2 3.7V20" {...base(color)} />
      <Path d="M12 10.8l3.2 3.7V20" {...base(color)} />
      <Path d="M7.5 13.5h9" {...base(color)} />
    </Svg>
  );
}

export function IconCycle({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 11a8 8 0 0 1 13.4-5.9L20 7.2" {...base(color)} />
      <Path d="M20 3.2v4h-4" {...base(color)} />
      <Path d="M20 13a8 8 0 0 1-13.4 5.9L4 16.8" {...base(color)} />
      <Path d="M4 20.8v-4h4" {...base(color)} />
    </Svg>
  );
}

export function IconRun({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="15.2" cy="4.4" r="1.9" {...base(color)} />
      <Path d="M14.4 7.2l-3.8 3.6 2.6 3L12.2 20.5" {...base(color)} />
      <Path d="M13.2 13.8l3.6 1.9 1 4.3" {...base(color)} />
      <Path d="M10.6 10.8L5.8 12.2" {...base(color)} />
    </Svg>
  );
}

export function IconStar({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" {...base(color)} />
    </Svg>
  );
}

/** Antrenman türü anahtarından ikonu seçer (workouts.ts → WORKOUT_TYPES.key). */
export function WorkoutIcon({ kind, color, size = 18 }: P & { kind: string }) {
  const Icon =
    kind === 'push' ? IconPush
    : kind === 'pull' ? IconPull
    : kind === 'leg' ? IconLeg
    : kind === 'pushpull' ? IconCycle
    : kind === 'cardio' ? IconRun
    : IconStar;
  return <Icon color={color} size={size} />;
}

/* --- Su --- */

export function IconGlass({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7.2 3.5h9.6l-1.3 15.6a2 2 0 0 1-2 1.9h-3a2 2 0 0 1-2-1.9z" {...base(color)} />
      <Path d="M7.7 9.2h8.6" {...base(color)} />
    </Svg>
  );
}

export function IconJug({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M9.5 2.8h5v2.6l1.6 2.2a3 3 0 0 1 .6 1.8V18a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3V9.4a3 3 0 0 1 .6-1.8l1.6-2.2z" {...base(color)} />
      <Path d="M7.3 12.8h9.4" {...base(color)} />
    </Svg>
  );
}

export function IconPencil({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 20h4L19.4 8.6a2.1 2.1 0 0 0 0-3l-1-1a2.1 2.1 0 0 0-3 0L4 16z" {...base(color)} />
      <Path d="M14.4 5.6l4 4" {...base(color)} />
    </Svg>
  );
}

export function IconFlame({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 2.8c.6 3.1 2.3 4 3.5 5.6a6.8 6.8 0 0 1 1.5 4.6 5 5 0 0 1-10 0c0-1.7.6-2.9 1.4-3.8.3 1.1.9 1.7 1.8 1.9C9.5 8.4 10.5 5.5 12 2.8z" {...base(color)} />
    </Svg>
  );
}

export function IconSparkle({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M10 3.2l1.5 4.3 4.3 1.5-4.3 1.5L10 14.8 8.5 10.5 4.2 9l4.3-1.5z" {...base(color)} />
      <Path d="M17.5 14l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" {...base(color)} />
    </Svg>
  );
}

/* --- Kilo, hedef ve yön --- */

/** Banyo tartısı — kilo kutucuklarında yazının yerine geçer. */
export function IconScale({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h11A2.5 2.5 0 0 1 20 8.5v9A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5z" {...base(color)} />
      <Circle cx="12" cy="12.8" r="3.6" {...base(color)} />
      <Path d="M12 12.8l2.2-2.2" {...base(color)} />
    </Svg>
  );
}

/** Nişan tahtası — "hedefe kalan" ve haftalık hedef. */
export function IconTarget({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="8.4" {...base(color)} />
      <Circle cx="12" cy="12" r="4.6" {...base(color)} />
      <Circle cx="12" cy="12" r="1.4" {...base(color)} />
    </Svg>
  );
}

/** Hedef bayrağı — varılacak nokta. */
export function IconFlag({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M6 21V3.5" {...base(color)} />
      <Path d="M6 4.6h10.2l-1.8 3.4 1.8 3.4H6" {...base(color)} />
    </Svg>
  );
}

/**
 * Artış / azalış / değişmedi oku. `IconArrow` düz yukarı-aşağı ok;
 * bu ise seyir oku: kırıklı çizgi + uç, "düne göre fark" gibi sayıların yanına.
 */
export function IconDelta({ color, size = 16, dir = 'up' }: P & { dir?: 'up' | 'down' | 'flat' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* Tek `d` içinde iki alt yol: gövde ve uç — Svg altında parça kullanmıyoruz */}
      <Path
        d={
          dir === 'up'
            ? 'M3 17l6-6 4 4 7-7 M14 8h6v6'
            : dir === 'down'
            ? 'M3 7l6 6 4-4 7 7 M14 16h6v-6'
            : 'M4 12h12 M15 7.8l4.2 4.2-4.2 4.2'
        }
        {...base(color)}
      />
    </Svg>
  );
}

/* --- Zaman --- */

export function IconCalendar({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 8A2.5 2.5 0 0 1 6.5 5.5h11A2.5 2.5 0 0 1 20 8v9A2.5 2.5 0 0 1 17.5 19.5h-11A2.5 2.5 0 0 1 4 17z" {...base(color)} />
      <Path d="M4 9.8h16" {...base(color)} />
      <Path d="M8 3.4v3.2M16 3.4v3.2" {...base(color)} />
      <Path d="M8 13.2h2M14 13.2h2M8 16.4h2M14 16.4h2" {...base(color)} />
    </Svg>
  );
}

export function IconClock({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="8.4" {...base(color)} />
      <Path d="M12 7.2V12l3.4 2.1" {...base(color)} />
    </Svg>
  );
}

/** Kronometre — süre ölçümü; `IconClock`'tan düğmesiyle ayrılır. */
export function IconTimer({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="13.6" r="7.6" {...base(color)} />
      <Path d="M12 9.8v3.8" {...base(color)} />
      <Path d="M9.6 2.8h4.8" {...base(color)} />
      <Path d="M12 2.8v3.2" {...base(color)} />
      <Path d="M18.6 7.4l1.6-1.6" {...base(color)} />
    </Svg>
  );
}

/* --- Kardiyo ve hareket --- */

/** Kalp atışı — kardiyo ve nabız. */
export function IconHeartbeat({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M20.4 8.4a4.6 4.6 0 0 0-8.4-2.6 4.6 4.6 0 0 0-8.4 2.6c0 4.4 5.6 7.8 8.4 10.6 2.8-2.8 8.4-6.2 8.4-10.6z" {...base(color)} />
      <Path d="M6.4 10.6h2.4l1.2-2.4 1.8 5 1.6-3.2.9 .6h3.3" {...base(color)} />
    </Svg>
  );
}

/** Yürüyüş — `IconRun`'ın daha sakin hâli. */
export function IconWalk({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="13.3" cy="4.3" r="1.9" {...base(color)} />
      <Path d="M13 6.4V12" {...base(color)} />
      <Path d="M13 12l2.6 3.8-.4 4.8" {...base(color)} />
      <Path d="M13 12l-3 4 .3 4.6" {...base(color)} />
      <Path d="M13 8.2l3 2.3" {...base(color)} />
      <Path d="M13 8.6l-2.8 2.6" {...base(color)} />
    </Svg>
  );
}

/* --- Kas grupları: antrenman günü işaretleri --- */

/**
 * Kas işaretleri ortak bir gövde silueti üzerine kuruluyor. Anatomik
 * şekiller (pektoral, deltoid) 24 px'te okunmuyordu — iki pektoral gözlüğe,
 * biseps yaprağa benziyordu. Siluet "bu bir vücut" der, kalın işaret de
 * hangi bölge olduğunu gösterir.
 */
const BUST = 'M5 20.6v-7.4c0-2.5 1.4-4 4.2-4.6h5.6c2.8.6 4.2 2.1 4.2 4.6v7.4';
/** Dar gövde: omuz ve kol işaretleri siluetin dışına taşsın diye. */
const BUST_NARROW = 'M7.4 20.6v-8c0-2.2 1.2-3.5 3.4-4h2.4c2.2.5 3.4 1.8 3.4 4v8';
/** Siluet ince, bölge işareti kalın çizilir. */
const THIN = 1.5;
const MARK = 2.6;

/** Göğüs — gövdenin üstünde iki pektoral çubuğu. */
export function IconChest({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="4" r="2.2" {...base(color)} strokeWidth={THIN} />
      <Path d={BUST} {...base(color)} strokeWidth={THIN} />
      <Path d="M8 13.4h3.2M12.8 13.4H16" {...base(color)} strokeWidth={MARK} />
    </Svg>
  );
}

/** Sırt — kanat kaslarının aşağı daralan V'si. */
export function IconBack({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="4" r="2.2" {...base(color)} strokeWidth={THIN} />
      <Path d={BUST} {...base(color)} strokeWidth={THIN} />
      <Path d="M7.8 12.2l4.2 4.6 4.2-4.6" {...base(color)} strokeWidth={MARK} />
    </Svg>
  );
}

/** Omuz — gövdenin iki yanından taşan deltoid başlıkları. */
export function IconShoulder({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="4" r="2.2" {...base(color)} strokeWidth={THIN} />
      <Path d={BUST_NARROW} {...base(color)} strokeWidth={THIN} />
      <Path
        d="M3.4 13.6c.3-2.8 1.9-4.4 4.8-4.8M20.6 13.6c-.3-2.8-1.9-4.4-4.8-4.8"
        {...base(color)}
        strokeWidth={MARK}
      />
    </Svg>
  );
}

/** Kol — gövdenin iki yanında kıvrılan kollar. */
export function IconArm({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="4" r="2.2" {...base(color)} strokeWidth={THIN} />
      <Path d={BUST_NARROW} {...base(color)} strokeWidth={THIN} />
      <Path
        d="M7.6 11.2c-2.6.8-4 2.6-4 5.2 0 2 .9 3.4 2.6 4.2M16.4 11.2c2.6.8 4 2.6 4 5.2 0 2-.9 3.4-2.6 4.2"
        {...base(color)}
        strokeWidth={MARK}
      />
    </Svg>
  );
}

/* --- Makrolar: üçü birbirinden ayrışsın --- */

/** Protein — baget: et kütlesi ve kemik sapı. */
export function IconProtein({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M9.6 14.4a4.7 4.7 0 1 1 5.7-5.7 3.7 3.7 0 0 1 .8 6.5 3.7 3.7 0 0 1-6.5-.8z" {...base(color)} />
      <Path d="M9.4 14.6l-4 4" {...base(color)} />
      <Circle cx="4.2" cy="19.8" r="1.6" {...base(color)} />
    </Svg>
  );
}

/** Karbonhidrat — ekmek dilimi. */
export function IconCarb({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5 10.6c0-3.6 3.1-6.1 7-6.1s7 2.5 7 6.1c0 1.3-.9 2.1-2.1 2.1v5.8a1.6 1.6 0 0 1-1.6 1.6H8.7a1.6 1.6 0 0 1-1.6-1.6v-5.8C5.9 12.7 5 11.9 5 10.6z" {...base(color)} />
    </Svg>
  );
}

/** Yağ — avokado; su damlasıyla karışmasın diye armut gövdeli ve çekirdekli. */
export function IconFat({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 3.2c2.2 0 3.6 1.8 3.6 3.9 0 1.1-.3 2-.3 2.9 0 .9.5 1.6 1.1 2.4.9 1.2 1.4 2.5 1.4 3.9 0 3-2.6 5.3-5.8 5.3s-5.8-2.3-5.8-5.3c0-1.4.5-2.7 1.4-3.9.6-.8 1.1-1.5 1.1-2.4 0-.9-.3-1.8-.3-2.9 0-2.1 1.4-3.9 3.6-3.9z"
        {...base(color)}
      />
      <Circle cx="12" cy="16.2" r="2.6" {...base(color)} />
    </Svg>
  );
}

/* --- Durum işaretleri: tamamlandı / bekliyor / atlandı --- */

export function IconCheck({ color, size = 18 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4.6 12.8l4.6 4.4L19.4 6.8" {...base(color)} />
    </Svg>
  );
}

/** Bekliyor — boş halka ve üç nokta; tikten biçimiyle ayrılır. */
export function IconPending({ color, size = 18 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="8.4" {...base(color)} />
      <Circle cx="8.4" cy="12" r="1.1" fill={color} />
      <Circle cx="12" cy="12" r="1.1" fill={color} />
      <Circle cx="15.6" cy="12" r="1.1" fill={color} />
    </Svg>
  );
}

/** Atlandı — çizikli halka. */
export function IconSkip({ color, size = 18 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="8.4" {...base(color)} />
      <Path d="M7.4 16.6L16.6 7.4" {...base(color)} />
    </Svg>
  );
}

/**
 * Program günü adından kas grubu simgesi seçer ("Göğüs & Sırt" → göğüs).
 * Program günleri kişiye göre üretildiği için ada bakıyoruz; ad tutmazsa
 * antrenman türünün simgesine (`WorkoutIcon`) düşer.
 */
export function WorkoutDayIcon({
  name,
  kind,
  color,
  size = 18,
}: P & { name?: string; kind: string }) {
  const n = (name ?? '').toLocaleLowerCase('tr-TR');
  const Icon =
    n.includes('göğüs') || n.includes('gogus') ? IconChest
    : n.includes('sırt') || n.includes('sirt') ? IconBack
    : n.includes('omuz') ? IconShoulder
    : n.includes('kol') || n.includes('biseps') || n.includes('triseps') ? IconArm
    : n.includes('bacak') || n.includes('alt vücut') ? IconLeg
    : n.includes('kardiyo') ? IconHeartbeat
    : n.includes('yürüyüş') || n.includes('yuruyus') ? IconWalk
    : null;
  if (!Icon) return <WorkoutIcon kind={kind} color={color} size={size} />;
  return <Icon color={color} size={size} />;
}

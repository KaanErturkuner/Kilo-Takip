import React from 'react';
import Gorsel, { GORSELLER, type GorselAd } from './Gorsel';

/** Serbest spor kartlarının görseli: tür anahtarı görsel adıyla aynı. */
export default function SportArt({ kind, size = 56 }: { kind: string; size?: number }) {
  return <Gorsel ad={kind in GORSELLER ? (kind as GorselAd) : 'cardio'} size={size} />;
}

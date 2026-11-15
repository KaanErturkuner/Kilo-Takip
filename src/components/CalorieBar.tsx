import React from 'react';
import { Text, View } from 'react-native';
import { getLocale, t } from '../i18n';
import { colors, themedStyles } from '../themeContext';

/** Eksenin üst sınırı (kcal). Eksen 0–3000 arası sabit; 1000 her zaman %33,3'te. */
export const KCAL_MAX = 3000;
/** Hedef aralığı: kayıtlı hedefin ±%10'u (örnek; diyetisyen teyidi bekliyor). */
const BAND = 0.1;

export type Zone = 'low' | 'goal' | 'high';

export function goalBand(target: number): { low: number; high: number } {
  return {
    low: Math.round(target * (1 - BAND)),
    high: Math.round(target * (1 + BAND)),
  };
}

/** Bir kalori değerinin hangi bölgede kaldığı. */
export function zoneOf(kcal: number, target: number): Zone {
  const { low, high } = goalBand(target);
  if (kcal < low) return 'low';
  if (kcal > high) return 'high';
  return 'goal';
}

export const zoneLabel = (zone: Zone): string => t(`dietv2.kcal.zone.${zone}`);

const pct = (v: number) => (Math.max(0, Math.min(KCAL_MAX, v)) / KCAL_MAX) * 100;
const fmt = (n: number) => Math.round(n).toLocaleString(getLocale());

/**
 * Üç bölgeli kalori çubuğu: altında (mavi), hedef aralığı (teal), üstünde
 * (ocher). Renk tek başına bilgi taşımaz: her bölgenin yanında metin etiketi
 * var. Girilen değer beyaz nokta olarak konumuyla gösterilir.
 */
export default function CalorieBar({ value, target }: { value: number; target: number }) {
  const { low, high } = goalBand(target);
  const lowP = pct(low);
  const highP = pct(high);
  const label = t('dietv2.kcal.barA11y', {
    max: fmt(KCAL_MAX),
    low: fmt(low),
    high: fmt(high),
    kcal: fmt(value),
  });

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label}>
      <View style={s.bar}>
        <View
          style={[
            s.seg,
            { left: '0%', width: `${lowP}%`, backgroundColor: colors.violet, borderRightWidth: 2, borderRightColor: colors.card },
          ]}
        />
        <View
          style={[
            s.seg,
            { left: `${lowP}%`, width: `${highP - lowP}%`, backgroundColor: colors.accent, borderRightWidth: 2, borderRightColor: colors.card },
          ]}
        />
        <View style={[s.seg, { left: `${highP}%`, width: `${100 - highP}%`, backgroundColor: colors.warn }]} />
        <View style={[s.dot, { left: `${pct(value)}%` }]} />
      </View>

      <View style={s.axis}>
        <Text style={[s.axisTxt, { left: 0 }]}>0</Text>
        {/* Sıfır genişlikli çapa: etiket tam 1000 kcal noktasında ortalanır */}
        <View style={[s.anchor, { left: '33.3333%' }]}>
          <Text style={s.axisMid}>1000</Text>
        </View>
        <Text style={[s.axisTxt, { right: 0 }]}>{`${fmt(KCAL_MAX)} kcal`}</Text>
      </View>

      <View style={s.legend}>
        <View style={s.legendRow}>
          <View style={[s.sw, { backgroundColor: colors.violet }]} />
          <Text style={s.legendTxt}>{t('dietv2.kcal.legend.low', { low: fmt(low) })}</Text>
        </View>
        <View style={s.legendRow}>
          <View style={[s.sw, { backgroundColor: colors.accent }]} />
          <Text style={s.legendTxt}>{t('dietv2.kcal.legend.goal', { low: fmt(low), high: fmt(high) })}</Text>
        </View>
        <View style={s.legendRow}>
          <View style={[s.sw, { backgroundColor: colors.warn }]} />
          <Text style={s.legendTxt}>{t('dietv2.kcal.legend.high', { high: fmt(high) })}</Text>
        </View>
      </View>
    </View>
  );
}

const s = themedStyles((p) => ({
  bar: {
    position: 'relative',
    height: 8,
    marginTop: 14,
    borderRadius: 4,
    overflow: 'visible',
  },
  seg: {
    position: 'absolute',
    top: 0,
    bottom: 0,
  },
  dot: {
    position: 'absolute',
    top: -3,
    width: 14,
    height: 14,
    marginLeft: -7,
    borderRadius: 7,
    backgroundColor: p.text,
    borderWidth: 2,
    borderColor: p.card,
  },
  axis: {
    position: 'relative',
    height: 16,
    marginTop: 6,
  },
  axisTxt: {
    position: 'absolute',
    top: 0,
    color: p.textDim,
    fontSize: 11,
  },
  anchor: {
    position: 'absolute',
    top: 0,
    width: 0,
    alignItems: 'center',
  },
  axisMid: {
    width: 60,
    textAlign: 'center',
    color: p.textDim,
    fontSize: 11,
  },
  legend: {
    marginTop: 8,
    gap: 6,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sw: {
    width: 14,
    height: 8,
    borderRadius: 2,
  },
  legendTxt: {
    flex: 1,
    color: p.text,
    fontSize: 13,
  },
}));

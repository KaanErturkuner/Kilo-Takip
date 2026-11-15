import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { t } from '../i18n';
import { colors, themedStyles } from '../themeContext';

/**
 * Tabak: makro dağılımı halka grafikte + ortada toplam kalori, yanında
 * protein / karbonhidrat / yağ için yüzde ve gram. Yüzdeler kaloriden
 * türetilir (protein ve karbonhidrat 4 kcal/g, yağ 9 kcal/g).
 *
 * Başlık yok: çağıran kutu bağlamı yeter. Yazılar dar kutuda taşmasın diye
 * açıklama sütunu esner ve satır kırar.
 */

const SIZE = 118;
const WIDTH = 22;
const R = (SIZE - WIDTH) / 2;
const CIRC = 2 * Math.PI * R;

export default function MealPlate({ p, c, f }: { p: number; c: number; f: number }) {
  const kp = Math.max(0, p) * 4;
  const kc = Math.max(0, c) * 4;
  const kf = Math.max(0, f) * 9;
  const total = kp + kc + kf;

  const parts = [
    { key: 'protein', label: t('diet.macro.protein'), grams: p, kcal: kp, color: colors.good, alpha: 1 },
    { key: 'carbs', label: t('diet.macro.carbs'), grams: c, kcal: kc, color: colors.accent, alpha: 0.55 },
    { key: 'fat', label: t('diet.macro.fat'), grams: f, kcal: kf, color: colors.violet, alpha: 0.7 },
  ];

  /** Her dilim, bir öncekinin bittiği yerden başlar (dash ofset ile). */
  let consumed = 0;
  const slices = parts.map((x) => {
    const frac = total > 0 ? x.kcal / total : 0;
    const len = frac * CIRC;
    const offset = consumed;
    consumed += len;
    return { ...x, frac, len, offset };
  });

  return (
    <View style={s.row}>
      <View style={s.wrap} accessible accessibilityLabel={t('diet.v2.plateA11y', {
        p: Math.round((kp / (total || 1)) * 100),
        c: Math.round((kc / (total || 1)) * 100),
        f: Math.round((kf / (total || 1)) * 100),
      })}>
        <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={colors.border} strokeWidth={WIDTH} fill="none" />
          {slices.map((x) =>
            x.len > 0 ? (
              <Circle
                key={x.key}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={R}
                stroke={x.color}
                strokeOpacity={x.alpha}
                strokeWidth={WIDTH}
                fill="none"
                strokeDasharray={`${x.len} ${CIRC - x.len}`}
                strokeDashoffset={-x.offset}
                transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
              />
            ) : null
          )}
        </Svg>
        <View style={s.center} pointerEvents="none">
          <Text style={s.total}>{Math.round(total)}</Text>
          <Text style={s.unit}>kcal</Text>
        </View>
      </View>

      <View style={s.legend}>
        {slices.map((x) => (
          <View key={x.key} style={s.item}>
            <View style={[s.sw, { backgroundColor: x.color, opacity: x.alpha }]} />
            <View style={s.itemText}>
              <Text style={s.label} numberOfLines={1}>{x.label}</Text>
              <Text style={s.value}>
                {`%${Math.round(x.frac * 100)} · ${Math.round(x.grams)} g`}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const s = themedStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minWidth: 0 },
  wrap: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  center: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  total: { color: colors.text, fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'] },
  unit: { color: colors.textDim, fontSize: 11, fontWeight: '600' },
  legend: { flex: 1, minWidth: 0, gap: 8 },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, minWidth: 0 },
  sw: { width: 12, height: 12, borderRadius: 3, marginTop: 4 },
  itemText: { flex: 1, minWidth: 0 },
  label: { color: colors.text, fontSize: 13, fontWeight: '600' },
  value: { color: colors.textDim, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
}));

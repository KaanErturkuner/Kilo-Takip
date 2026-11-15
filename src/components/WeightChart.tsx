import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { getLang, getLocale, t } from '../i18n';
import { colors, themedStyles } from '../themeContext';
import { fromKey, formatShort } from '../utils';

export type Point = { date: string; kg: number };

/**
 * Eksendeki sayı: tek ondalık, dilin ayırıcısıyla ("72,5" / "72.5").
 * Türkçede eski çıktı ("72,0") birebir korunur; Intl ile de aynı sonuç çıkar
 * ama kayma riskine karşı Türkçe ayrı dal.
 */
function axisNum(n: number): string {
  if (getLang() === 'tr') return n.toFixed(1).replace('.', ',');
  try {
    return new Intl.NumberFormat(getLocale(), {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
      useGrouping: false,
    }).format(n);
  } catch {
    return n.toFixed(1);
  }
}

/** X ekseni tarihi: Türkçede "gg.aa", diğer dillerde dilin kısa gün-ay biçimi. */
function axisDate(key: string): string {
  if (getLang() === 'tr') return formatShort(key);
  try {
    return new Intl.DateTimeFormat(getLocale(), { day: '2-digit', month: '2-digit' }).format(
      fromKey(key)
    );
  } catch {
    return formatShort(key);
  }
}

const PAD = { top: 18, right: 14, bottom: 26, left: 40 };

function catmullRomPath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export default function WeightChart({
  data,
  target,
  height = 230,
}: {
  data: Point[];
  target?: number;
  height?: number;
}) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  const chart = useMemo(() => {
    if (width === 0 || data.length === 0) return null;

    const w = width;
    const h = height;
    const innerW = w - PAD.left - PAD.right;
    const innerH = h - PAD.top - PAD.bottom;

    const values = data.map((d) => d.kg);
    let min = Math.min(...values);
    let max = Math.max(...values);
    if (target != null && data.length > 1) {
      // Hedef yakınsa çizgiyi de kadraja al, çok uzaksa grafiği ezmesin
      if (target > min - 8 && target < max + 8) {
        min = Math.min(min, target);
        max = Math.max(max, target);
      }
    }
    const span = Math.max(max - min, 1);
    const padV = span * 0.18;
    min -= padV;
    max += padV;

    const x = (i: number) =>
      PAD.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
    const y = (v: number) => PAD.top + innerH - ((v - min) / (max - min)) * innerH;

    const pts = data.map((d, i) => ({ x: x(i), y: y(d.kg) }));
    const linePath = catmullRomPath(pts);
    const areaPath =
      pts.length > 1
        ? `${linePath} L ${pts[pts.length - 1].x} ${PAD.top + innerH} L ${pts[0].x} ${
            PAD.top + innerH
          } Z`
        : '';

    const ticks = 4;
    const gridLines = Array.from({ length: ticks + 1 }, (_, i) => {
      const v = min + ((max - min) * i) / ticks;
      return { v, y: y(v) };
    });

    // X ekseni etiketleri: en fazla 5 tane, eşit aralıklı
    const labelCount = Math.min(5, data.length);
    const labelIdx = Array.from({ length: labelCount }, (_, i) =>
      labelCount === 1 ? 0 : Math.round((i / (labelCount - 1)) * (data.length - 1))
    );

    const lastIdx = data.length - 1;
    const minIdx = values.indexOf(Math.min(...values));
    const maxIdx = values.indexOf(Math.max(...values));

    return {
      w,
      h,
      innerH,
      linePath,
      areaPath,
      pts,
      gridLines,
      labelIdx,
      lastIdx,
      minIdx,
      maxIdx,
      targetY: target != null ? y(target) : null,
      targetInView:
        target != null && y(target) >= PAD.top - 2 && y(target) <= PAD.top + innerH + 2,
    };
  }, [width, height, data, target]);

  return (
    <View onLayout={onLayout} style={{ width: '100%', height }}>
      {chart && (
        <Svg width={chart.w} height={chart.h}>
          <Defs>
            <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.accent} stopOpacity="0.38" />
              <Stop offset="1" stopColor={colors.accent} stopOpacity="0.02" />
            </LinearGradient>
          </Defs>

          {chart.gridLines.map((g, i) => (
            <G key={i}>
              <Line
                x1={PAD.left}
                y1={g.y}
                x2={chart.w - PAD.right}
                y2={g.y}
                stroke={colors.border}
                strokeWidth={1}
                strokeDasharray="3 5"
              />
              <SvgText
                x={PAD.left - 8}
                y={g.y + 4}
                fill={colors.textFaint}
                fontSize="10"
                textAnchor="end"
              >
                {axisNum(g.v)}
              </SvgText>
            </G>
          ))}

          {chart.targetY != null && chart.targetInView && (
            <G>
              <Line
                x1={PAD.left}
                y1={chart.targetY}
                x2={chart.w - PAD.right}
                y2={chart.targetY}
                stroke={colors.good}
                strokeWidth={1.5}
                strokeDasharray="6 4"
                opacity={0.8}
              />
              <SvgText
                x={chart.w - PAD.right}
                y={chart.targetY - 6}
                fill={colors.good}
                fontSize="10"
                fontWeight="600"
                textAnchor="end"
              >
                {t('home.chart.target')}
              </SvgText>
            </G>
          )}

          {chart.areaPath ? <Path d={chart.areaPath} fill="url(#area)" /> : null}
          <Path
            d={chart.linePath}
            stroke={colors.accent}
            strokeWidth={2.6}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {chart.pts.map((p, i) => {
            const isLast = i === chart.lastIdx;
            const isEdge = i === chart.minIdx || i === chart.maxIdx;
            if (!isLast && !isEdge && chart.pts.length > 14) return null;
            return (
              <Circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={isLast ? 5.5 : 3.2}
                fill={isLast ? colors.accent : colors.bg}
                stroke={colors.accent}
                strokeWidth={isLast ? 2.5 : 2}
              />
            );
          })}

          {chart.pts.length > 0 && (
            <SvgText
              x={Math.min(chart.pts[chart.lastIdx].x, chart.w - PAD.right - 2)}
              y={Math.max(chart.pts[chart.lastIdx].y - 13, 12)}
              fill={colors.text}
              fontSize="12"
              fontWeight="700"
              textAnchor="end"
            >
              {axisNum(data[chart.lastIdx].kg)}
            </SvgText>
          )}

          {chart.labelIdx.map((idx) => (
            <SvgText
              key={idx}
              x={chart.pts[idx].x}
              y={chart.h - 8}
              fill={colors.textFaint}
              fontSize="10"
              textAnchor="middle"
            >
              {axisDate(data[idx].date)}
            </SvgText>
          ))}
        </Svg>
      )}
      {data.length === 0 && (
        <View style={s.empty}>
          <Text style={s.emptyText}>{t('home.chart.empty')}</Text>
        </View>
      )}
    </View>
  );
}

const s = themedStyles((colors) => ({
  empty: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: { color: colors.textFaint, fontSize: 13 },
}));

import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { getLang, getLocale, isRtl } from '../i18n';
import { monthLabel, monthMatrix, todayKey, WEEKDAYS_SHORT } from '../utils';

/** "Kasım 2026". Türkçede eski metin aynen; diğer dillerde Intl. */
function monthTitle(year: number, month: number): string {
  if (getLang() === 'tr') return monthLabel(year, month);
  try {
    return new Intl.DateTimeFormat(getLocale(), { month: 'long', year: 'numeric' }).format(
      new Date(year, month, 1)
    );
  } catch {
    return monthLabel(year, month);
  }
}

/**
 * Pazartesiden başlayan kısa gün adları (haftanın ilk günü değişmez).
 * Arapçada kısa adlar uzun adlarla aynı olduğu için dar biçim kullanılır.
 */
export function weekdayLabels(): string[] {
  if (getLang() === 'tr') return WEEKDAYS_SHORT;
  try {
    const f = new Intl.DateTimeFormat(getLocale(), {
      weekday: getLang() === 'ar' ? 'narrow' : 'short',
    });
    // 1 Ocak 2024 pazartesi
    return Array.from({ length: 7 }, (_, i) => f.format(new Date(2024, 0, 1 + i)));
  } catch {
    return WEEKDAYS_SHORT;
  }
}

export type DayMark = {
  /** Gün içindeki antrenmanların renkleri (en fazla 3 nokta gösterilir). */
  dots: { color: string; done: boolean }[];
};

export default function Calendar({
  year,
  month,
  selected,
  marks,
  onSelect,
  onPrev,
  onNext,
}: {
  year: number;
  month: number;
  selected: string;
  marks: Record<string, DayMark>;
  onSelect: (key: string) => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const weeks = monthMatrix(year, month);
  const today = todayKey();
  // Sağdan sola düzende satır ters döner: "önceki" düğmesi sağa geçer, ok da dönmeli.
  const rtl = isRtl();

  return (
    <View style={s.wrap}>
      <View style={s.head}>
        <Pressable onPress={onPrev} hitSlop={12} style={s.navBtn}>
          <Text style={s.navText}>{rtl ? '›' : '‹'}</Text>
        </Pressable>
        <Text style={s.monthText}>{monthTitle(year, month)}</Text>
        <Pressable onPress={onNext} hitSlop={12} style={s.navBtn}>
          <Text style={s.navText}>{rtl ? '‹' : '›'}</Text>
        </Pressable>
      </View>

      <View style={s.row}>
        {weekdayLabels().map((d, i) => (
          <Text key={`${i}-${d}`} style={s.weekday}>
            {d}
          </Text>
        ))}
      </View>

      {weeks.map((week, wi) => (
        <View key={wi} style={s.row}>
          {week.map((key, di) => {
            if (!key) return <View key={di} style={s.cell} />;
            const isToday = key === today;
            const isSelected = key === selected;
            const mark = marks[key];
            const dots = mark?.dots.slice(0, 3) ?? [];
            return (
              <Pressable
                key={key}
                onPress={() => onSelect(key)}
                style={({ pressed }) => [s.cell, pressed && { opacity: 0.6 }]}
              >
                <View
                  style={[
                    s.dayBox,
                    isToday && s.today,
                    isSelected && s.selected,
                  ]}
                >
                  <Text
                    style={[
                      s.dayText,
                      isToday && !isSelected && { color: colors.accent, fontWeight: '800' },
                      isSelected && { color: colors.onAccent, fontWeight: '800' },
                    ]}
                  >
                    {Number(key.slice(8, 10))}
                  </Text>
                </View>
                <View style={s.dots}>
                  {dots.map((d, i) => (
                    <View
                      key={i}
                      style={[
                        s.dot,
                        d.done
                          ? { backgroundColor: d.color, borderColor: d.color }
                          : { backgroundColor: 'transparent', borderColor: d.color },
                      ]}
                    />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const s = themedStyles((colors) => ({
  wrap: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  navBtn: {
    width: 36,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navText: { color: colors.text, fontSize: 20, fontWeight: '700', lineHeight: 24 },
  monthText: { color: colors.text, fontSize: 16, fontWeight: '800' },
  row: { flexDirection: 'row' },
  weekday: {
    flex: 1,
    textAlign: 'center',
    color: colors.textFaint,
    fontSize: 10.5,
    fontWeight: '700',
    paddingBottom: 6,
  },
  cell: { flex: 1, alignItems: 'center', paddingVertical: 3 },
  dayBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  today: { borderColor: colors.accent },
  selected: { backgroundColor: colors.accent, borderColor: colors.accent },
  dayText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  dots: { flexDirection: 'row', gap: 3, height: 8, alignItems: 'center' },
  dot: { width: 5, height: 5, borderRadius: 3, borderWidth: 1.2 },
}));

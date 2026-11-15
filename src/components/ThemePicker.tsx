import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { t } from '../i18n';
import { useStore } from '../store';
import { paletteFor, radius, SCHEMES, Scheme } from '../theme';
import { themedStyles, useTheme } from '../themeContext';
import { Button, Muted } from './ui';

/**
 * Görünüm seçici. Tek eksen kaldı: gece ya da gündüz. Seçim cihazda ve
 * hesapta saklanır; hesaptaki alan adı eskiden beri `themeBg`.
 */
export default function ThemePicker({
  onApplied,
  compact,
  selectionOnly,
  onChange,
}: {
  /** Seçim uygulandıktan sonra çağrılır. */
  onApplied?: (scheme: Scheme) => void;
  /** Başlık ve uzun açıklama dışarıda yazılıyor. */
  compact?: boolean;
  /**
   * Kurulum akışında kullanılır: seçim hemen uygulanmaz, yalnızca bildirilir.
   * Tema uygulanınca uygulama kökü tazelendiği için kurulum baştan başlardı.
   */
  selectionOnly?: boolean;
  onChange?: (scheme: Scheme) => void;
}) {
  const { updateSettings } = useStore();
  const { scheme, setScheme } = useTheme();
  const [picked, setPicked] = useState<Scheme>(scheme);
  const dirty = picked !== scheme;

  const pick = (next: Scheme) => {
    setPicked(next);
    onChange?.(next);
  };

  const apply = () => {
    // Önce hesaba yaz (diğer cihazda da aynı tema), sonra cihaza uygula.
    updateSettings({ themeBg: picked });
    setScheme(picked);
    onApplied?.(picked);
  };

  return (
    <View>
      {!compact && (
        <Muted style={{ marginBottom: 12 }}>{t('app.theme.intro')}</Muted>
      )}

      <View style={s.grid}>
        {SCHEMES.map((sc) => {
          const p = paletteFor(sc.key);
          const on = picked === sc.key;
          return (
            <Pressable
              key={sc.key}
              onPress={() => pick(sc.key)}
              style={({ pressed }) => [
                s.tile,
                { backgroundColor: p.bg, borderColor: on ? p.accent : p.border },
                on && s.tileOn,
                pressed && { opacity: 0.8 },
              ]}
            >
              {/* Kutucuğun içi o temanın kendi renkleriyle çizilir — seçmeden önce görünür */}
              <View style={[s.preview, { backgroundColor: p.card, borderColor: p.border }]}>
                <View style={[s.bar, { backgroundColor: p.accent, width: '70%' }]} />
                <View style={[s.bar, { backgroundColor: p.textDim, width: '45%' }]} />
                <View style={[s.bar, { backgroundColor: p.border, width: '58%' }]} />
              </View>
              {/* SCHEMES (theme.ts) Türkçe metin taşıyor; gösterimde anahtardan çevrilir */}
              <Text style={[s.label, { color: p.text }]}>{t(`app.theme.${sc.key}`)}</Text>
              <Text style={[s.hint, { color: p.textDim }]}>{t(`app.theme.${sc.key}Hint`)}</Text>
              {on ? (
                <View style={[s.check, { backgroundColor: p.accentDeep }]}>
                  <Text style={[s.checkMark, { color: p.onAccent }]}>✓</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {!selectionOnly && dirty ? (
        <Button title={t('common.apply')} onPress={apply} style={{ marginTop: 14 }} />
      ) : null}
    </View>
  );
}

const s = themedStyles((colors) => ({
  grid: { flexDirection: 'row', gap: 12 },
  tile: {
    flex: 1,
    borderWidth: 2,
    borderRadius: radius.md,
    padding: 12,
    gap: 4,
    position: 'relative',
  },
  tileOn: { ...colors.shadow },
  preview: {
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: 8,
    gap: 5,
    marginBottom: 8,
  },
  bar: { height: 5, borderRadius: 3 },
  label: { fontSize: 15, fontWeight: '800' },
  hint: { fontSize: 11.5, lineHeight: 16 },
  check: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: { fontSize: 12, fontWeight: '900' },
}));

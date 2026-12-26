/**
 * Öneri program sayfası (pilates, kalistenik): öneriler arasından seçilir, zorluk
 * belirlenir, gün önizlemesi görünür. "Planı kullan" programı üst ekrana bırakır;
 * yazma ve onay orada yapılır. "Sadece süre kaydet" serbest spor kaydına geçer.
 */

import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Caution, Level, Place, PLACES } from '../exercises';
import { dayTitle } from '../gym';
import { t } from '../i18n';
import { GoalKey } from '../onboarding';
import { DIFFICULTIES, DisciplineKey } from '../programGen';
import { buildPreset, Preset } from '../programPresets';
import { themedStyles } from '../themeContext';
import { ArtBodyweight, ArtGym, ArtHome } from './Art';
import Gorsel from './Gorsel';
import { Button, Chip, Muted } from './ui';

const ART: Record<Place, (p: { size?: number }) => React.JSX.Element> = {
  gym: ArtGym,
  home: ArtHome,
  bodyweight: ArtBodyweight,
};

/** Konumun görseli; öneri kartlarında kullanılır. */
function PlaceArt({ place, size = 48 }: { place: Place; size?: number }) {
  const Art = ART[place];
  return <Art size={size} />;
}

/** Önerinin görseli: pilatesin kendi görselleri var, diğerleri konumunkini kullanır. */
export function PresetArt({ preset, size = 48 }: { preset: Preset; size?: number }) {
  if (preset.key === 'pilatesMat') return <Gorsel ad="pilates_mat" size={size} />;
  if (preset.key === 'pilatesReformer') return <Gorsel ad="pilates_reformer" size={size} />;
  return <PlaceArt place={preset.place} size={size} />;
}

/** Konumun kısa adı (Evde / Spor salonu / Vücut ağırlığı). */
export function placeLabel(place: Place): string {
  return PLACES.find((p) => p.key === place)?.label ?? place;
}

export default function SportPlanSheet({
  title,
  presets,
  initialKey,
  goal,
  cautions,
  onClose,
  onApply,
  onLogOnly,
}: {
  title: string;
  presets: Preset[];
  /** Açılışta seçili öneri; verilmezse listenin ilki. */
  initialKey?: DisciplineKey;
  goal: GoalKey;
  cautions: Caution[];
  onClose: () => void;
  onApply: (preset: Preset, level: Level) => void;
  onLogOnly: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [key, setKey] = useState<DisciplineKey | undefined>(initialKey ?? presets[0]?.key);
  const [level, setLevel] = useState<Level>('beginner');
  const preset = presets.find((p) => p.key === key) ?? presets[0];

  const program = useMemo(
    () => (preset ? buildPreset(preset, level, goal, cautions).program : []),
    [preset, level, goal, cautions]
  );
  const hint = DIFFICULTIES.find((d) => d.key === level)?.hint;

  const apply = () => {
    if (preset) onApply(preset, level);
  };

  return (
    <View style={[s.root, { paddingTop: insets.top + 10 }]}>
      <View style={s.top}>
        <Pressable onPress={onClose} hitSlop={10}>
          <Text style={s.close}>{t('common.close')}</Text>
        </Pressable>
        <Text style={s.title}>{title}</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={[s.body, { paddingBottom: insets.bottom + 140 }]}>
        <Text style={s.section}>{t('sport.plans.suggest')}</Text>
        <View style={s.list}>
          {presets.map((p) => {
            const on = p.key === preset?.key;
            return (
              <Pressable
                key={p.key}
                onPress={() => setKey(p.key)}
                style={[s.card, on && s.cardOn]}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
              >
                <PresetArt preset={p} size={44} />
                <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                  <Text style={s.cardName}>{t(`sport.preset.${p.key}`)}</Text>
                  <Muted>{t('sport.plans.meta', { n: p.days, place: placeLabel(p.place) })}</Muted>
                </View>
                <View style={[s.radio, on && s.radioOn]} />
              </Pressable>
            );
          })}
        </View>

        <Text style={s.section}>{t('sport.plans.level')}</Text>
        <View style={s.chips}>
          {DIFFICULTIES.map((d) => (
            <Chip key={d.key} label={d.label} active={level === d.key} onPress={() => setLevel(d.key)} />
          ))}
        </View>
        {hint ? <Muted style={s.hint}>{hint}</Muted> : null}

        <Text style={s.section}>{t('sport.plans.days')}</Text>
        {program.length ? (
          <View style={s.list}>
            {program.map((d, i) => (
              <View key={`${d.day}-${i}`} style={s.row}>
                <Text style={s.index}>{i + 1}</Text>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.rowName}>{dayTitle(d.day)}</Text>
                  <Muted>{t('sport.a2.dayMoves', { n: d.exercises.length })}</Muted>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Muted style={s.hint}>{t('sport.plans.empty')}</Muted>
        )}

        <Pressable onPress={onLogOnly} style={s.logOnly} accessibilityRole="button">
          <Text style={s.logOnlyText}>{t('sport.plans.logOnly')}</Text>
        </Pressable>
      </ScrollView>

      <View style={[s.footer, { paddingBottom: insets.bottom + 14 }]}>
        <Button title={t('sport.plans.use')} onPress={apply} disabled={!program.length || !preset} />
      </View>
    </View>
  );
}

const s = themedStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  close: { color: colors.accent, fontSize: 16, fontWeight: '600' },
  title: { color: colors.text, fontSize: 17, fontWeight: '800', flex: 1, textAlign: 'center' },
  body: { paddingHorizontal: 16, paddingTop: 8 },
  section: { color: colors.text, fontSize: 16, fontWeight: '800', marginTop: 22, marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hint: { marginTop: 8, lineHeight: 18 },
  list: { gap: 8 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  cardOn: { borderColor: colors.accent, borderWidth: 2 },
  cardName: { color: colors.text, fontSize: 15, fontWeight: '800', lineHeight: 20 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colors.border },
  radioOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  index: { color: colors.textFaint, fontSize: 14, fontWeight: '800', width: 22, textAlign: 'center' },
  rowName: { color: colors.text, fontSize: 15, fontWeight: '700' },
  logOnly: { alignSelf: 'center', marginTop: 22, paddingVertical: 10 },
  logOnlyText: { color: colors.accent, fontSize: 14, fontWeight: '700' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
}));

/** Hareket değiştirme penceresi: aynı kası çalıştıran seçenekler, tek dokunuşla seçilir. */

import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EQUIPMENT_LABELS, ExerciseDef, exerciseName } from '../exercises';
import { t } from '../i18n';
import { themedStyles } from '../themeContext';
import { ExerciseInfo } from './ExerciseAnim';
import { Muted } from './ui';

export default function SwapSheet({
  name,
  options,
  hint,
  onPick,
  onClose,
}: {
  /** Değiştirilecek hareket; null iken pencere kapalıdır. */
  name: string | null;
  options: ExerciseDef[];
  /** Değişikliğin nereye işleyeceği: yalnızca bu antrenman ya da program. */
  hint: string;
  onPick: (def: ExerciseDef) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={name !== null} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.bg}>
        <Pressable style={s.fill} onPress={onClose} accessibilityLabel={t('common.close')} />
        <View style={[s.sheet, { paddingBottom: insets.bottom + 14 }]}>
          <View style={s.head}>
            <Text style={s.title}>{t('rev.sport.swapTitle', { name: exerciseName(name ?? '') })}</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button">
              <Text style={s.close}>{t('common.close')}</Text>
            </Pressable>
          </View>
          <Muted style={s.hint}>{options.length ? hint : t('rev.sport.swapNone')}</Muted>
          <ScrollView contentContainerStyle={s.list}>
            {options.map((e) => (
              <Pressable
                key={e.id}
                onPress={() => onPick(e)}
                style={({ pressed }) => [s.row, pressed && { opacity: 0.7 }]}
                accessibilityRole="button"
                accessibilityLabel={exerciseName(e.name)}
              >
                <View style={s.rowBody}>
                  <Text style={s.name}>{exerciseName(e.name)}</Text>
                  <Muted>{EQUIPMENT_LABELS[e.equipment]}</Muted>
                </View>
                <ExerciseInfo name={e.name} />
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const s = themedStyles((colors) => ({
  bg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  fill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  sheet: {
    maxHeight: '75%',
    backgroundColor: colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: colors.border,
    padding: 18,
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { color: colors.text, fontSize: 17, fontWeight: '800', flex: 1 },
  close: { color: colors.accent, fontSize: 15, fontWeight: '700' },
  hint: { marginTop: 6, marginBottom: 12, lineHeight: 18 },
  list: { gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.bgElevated,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  rowBody: { flex: 1, minWidth: 0 },
  name: { color: colors.text, fontSize: 15, fontWeight: '700' },
}));

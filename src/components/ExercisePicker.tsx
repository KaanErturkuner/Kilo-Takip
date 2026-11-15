import React, { useMemo, useState } from 'react';
import { Keyboard, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ExerciseInfo } from './ExerciseAnim';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardPad } from '../keyboard';
import {
  EQUIPMENT_LABELS,
  ExerciseDef,
  exerciseName,
  MUSCLE_LABELS,
  MUSCLE_ORDER,
  Muscle,
  Place,
  searchExercises,
  Caution,
  cautionAllowed,
} from '../exercises';
import { getLocale, t } from '../i18n';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import KeyboardScroll from './KeyboardScroll';
import { Card, Chip, DismissBackdrop, Muted, Row } from './ui';

/**
 * Hareket havuzundan seçim penceresi. Arama, kas grubu filtresi ve
 * "kendi hareketimi yaz" seçeneği var — havuzda olmayan bir hareketi de
 * programına ekleyebilirsin.
 */
export default function ExercisePicker({
  visible,
  place,
  cautions = [],
  title,
  onPick,
  onClose,
}: {
  visible: boolean;
  /** Seçildiyse yalnızca o ortamda yapılabilen hareketler listelenir. */
  place?: Place;
  /** Kullanıcının sakatlık bölgeleri; ağrıtan hareketler listeden çıkarılır. */
  cautions?: Caution[];
  /** Başlık; verilmezse genel seçici başlığı. */
  title?: string;
  onPick: (name: string, def?: ExerciseDef) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const pad = useKeyboardPad(insets.bottom + 12);
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<Muscle | null>(null);

  const results = useMemo(
    () =>
      searchExercises(query, { muscle: muscle ?? undefined, place }).filter((e) =>
        cautionAllowed(e, cautions)
      ),
    [query, muscle, place, cautions]
  );

  const grouped = useMemo(() => {
    const map = new Map<Muscle, ExerciseDef[]>();
    for (const e of results) {
      if (!map.has(e.muscle)) map.set(e.muscle, []);
      map.get(e.muscle)!.push(e);
    }
    return MUSCLE_ORDER.filter((m) => map.has(m)).map((m) => ({ muscle: m, items: map.get(m)! }));
  }, [results]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.bg}>
        <DismissBackdrop />
        <View style={[s.sheet, { paddingBottom: pad }]}>
          <Row style={{ alignItems: 'center' }}>
            <Text style={s.title}>{title ?? t('sport.picker.title')}</Text>
            <View style={{ flex: 1 }} />
            <Pressable onPress={onClose} hitSlop={10}>
              <Text style={s.close}>{t('common.close')}</Text>
            </Pressable>
          </Row>

          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('sport.picker.search')}
                returnKeyType="search"
                onSubmitEditing={Keyboard.dismiss}
            placeholderTextColor={colors.textFaint}
            style={s.search}
          />

          {/* flexGrow: 0 — şerit yalnızca çipler kadar yer kaplasın; liste
              kısaldığında boşluğu doldurup çipleri şişirmesin. */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={[s.filterBar, { marginTop: 10 }]}
            contentContainerStyle={s.filterContent}
          >
            <Chip label={t('sport.picker.all')} active={muscle == null} onPress={() => setMuscle(null)} />
            {MUSCLE_ORDER.map((m) => (
              <Chip
                key={m}
                label={MUSCLE_LABELS[m]}
                active={muscle === m}
                onPress={() => setMuscle(muscle === m ? null : m)}
              />
            ))}
          </ScrollView>

          <KeyboardScroll style={{ flex: 1, marginTop: 12 }} padKeyboard={false}>
            {grouped.length === 0 ? (
              <Muted style={{ paddingVertical: 20, textAlign: 'center' }}>
                {t('sport.picker.empty')}
              </Muted>
            ) : (
              grouped.map((g) => (
                <View key={g.muscle} style={{ marginBottom: 14 }}>
                  <Text style={s.group}>{MUSCLE_LABELS[g.muscle].toLocaleUpperCase(getLocale())}</Text>
                  <Card style={{ padding: 0 }}>
                    {g.items.map((e, i) => (
                      <Pressable
                        key={e.id}
                        onPress={() => onPick(e.name, e)}
                        style={({ pressed }) => [s.row, i > 0 && s.sep, pressed && { opacity: 0.6 }]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={s.name}>{exerciseName(e.name)}</Text>
                          <Text style={s.meta}>
                            {EQUIPMENT_LABELS[e.equipment]}
                            {' · '}
                            {e.compound ? t('sport.picker.compound') : t('sport.picker.isolation')}
                            {e.advanced ? ` · ${t('sport.picker.advanced')}` : ''}
                          </Text>
                        </View>
                        <ExerciseInfo exercise={e} />
                        <Text style={s.plus}>+</Text>
                      </Pressable>
                    ))}
                  </Card>
                </View>
              ))
            )}

            {/* Serbest ad yazılamaz: yalnızca havuzdaki hareketler eklenir. */}
            <Muted style={{ marginTop: 8, lineHeight: 18 }}>{t('sportv2.edit.poolNote')}</Muted>
            <View style={{ height: 20 }} />
          </KeyboardScroll>
        </View>
      </View>
    </Modal>
  );
}

const s = themedStyles((colors) => ({
  bg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 16,
    height: '88%',
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  title: { color: colors.text, fontSize: 18, fontWeight: '800' },
  close: { color: colors.accent, fontSize: 14, fontWeight: '700' },
  filterBar: { flexGrow: 0, flexShrink: 0 },
  filterContent: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 16 },
  search: {
    marginTop: 12,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    color: colors.text,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 15,
  },
  group: {
    color: colors.textDim,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginTop: 4,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 11 },
  sep: { borderTopWidth: 1, borderTopColor: colors.border },
  name: { color: colors.text, fontSize: 14.5, fontWeight: '600' },
  meta: { color: colors.textFaint, fontSize: 11.5, marginTop: 2 },
  plus: { color: colors.accent, fontSize: 22, fontWeight: '800' },
}));

import React, { useState } from 'react';
import { Alert, Keyboard, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import KeyboardScroll from '../components/KeyboardScroll';
import { useKeyboardPad } from '../keyboard';
import { Button, Card, Chip, Field, KeyboardDoneBar, Label, Muted, Row } from '../components/ui';
import { parseProgramText } from '../dietText';
import { t } from '../i18n';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { DietProgram, Meal } from '../types';
import { fromKey, toKey, todayKey, uid } from '../utils';

function keyToTr(key: string) {
  const [y, m, d] = key.split('-');
  return `${d}.${m}.${y}`;
}

function trToKey(s: string): string | undefined {
  const m = s.trim().match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})$/);
  if (!m) return undefined;
  const d = Number(m[1]);
  const mo = Number(m[2]);
  const y = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return undefined;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function mondayOf(key: string): string {
  const d = fromKey(key);
  const diff = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - diff);
  return toKey(d);
}

export default function DietEditor({
  initial,
  onSave,
  onCancel,
}: {
  initial?: DietProgram;
  onSave: (d: DietProgram) => void;
  onCancel: () => void;
}) {
  const insets = useSafeAreaInsets();
  const pad = useKeyboardPad(insets.bottom + 16);
  const [title, setTitle] = useState(initial?.title ?? t('diet.editor.defaultTitle'));
  const [dateText, setDateText] = useState(keyToTr(initial?.startDate ?? todayKey()));
  const [meals, setMeals] = useState<Meal[]>(
    initial?.meals ? JSON.parse(JSON.stringify(initial.meals)) : [blankMeal()]
  );
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');

  function blankMeal(): Meal {
    return { id: uid(), name: '', time: '', options: [{ items: [] }] };
  }

  const patchMeal = (id: string, patch: Partial<Meal>) =>
    setMeals((ms) => ms.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  const patchOption = (mealId: string, idx: number, patch: Partial<{ label: string; text: string }>) =>
    setMeals((ms) =>
      ms.map((m) => {
        if (m.id !== mealId) return m;
        const options = m.options.map((o, i) => {
          if (i !== idx) return o;
          return {
            label: patch.label !== undefined ? patch.label : o.label,
            items:
              patch.text !== undefined
                ? patch.text.split(/\r?\n/).map((x) => x.replace(/^[-•*]\s*/, ''))
                : o.items,
          };
        });
        return { ...m, options };
      })
    );

  const addOption = (mealId: string) =>
    setMeals((ms) =>
      ms.map((m) =>
        m.id === mealId
          ? {
              ...m,
              options: [
                ...m.options,
                { label: t('diet.editor.menuN', { n: m.options.length + 1 }), items: [] },
              ],
            }
          : m
      )
    );

  const removeOption = (mealId: string, idx: number) =>
    setMeals((ms) =>
      ms.map((m) =>
        m.id === mealId ? { ...m, options: m.options.filter((_, i) => i !== idx) } : m
      )
    );

  const removeMeal = (mealId: string) => setMeals((ms) => ms.filter((m) => m.id !== mealId));

  const moveMeal = (mealId: string, dir: -1 | 1) =>
    setMeals((ms) => {
      const i = ms.findIndex((m) => m.id === mealId);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= ms.length) return ms;
      const next = [...ms];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const applyPaste = () => {
    const parsed = parseProgramText(pasteText);
    if (parsed.length === 0) {
      Alert.alert(t('diet.unreadable'), t('diet.editor.unreadableMsg'));
      return;
    }
    setMeals(parsed);
    setPasteOpen(false);
    setPasteText('');
  };

  const save = () => {
    const startDate = trToKey(dateText);
    if (!startDate) {
      Alert.alert(t('diet.editor.badDate'), t('diet.editor.badDateMsg'));
      return;
    }
    const cleaned: Meal[] = meals
      .map((m) => ({
        ...m,
        // Boş ad için saklanan varsayılan Türkçe kalır; ekranda `mealLabel` çevirir
        name: m.name.trim() || 'Öğün',
        time: m.time?.trim() || undefined,
        options: m.options
          .map((o) => ({
            label: o.label?.trim() || undefined,
            items: o.items.map((x) => x.trim()).filter(Boolean),
          }))
          .filter((o) => o.items.length > 0),
      }))
      .filter((m) => m.options.length > 0);

    if (cleaned.length === 0) {
      Alert.alert(t('diet.editor.empty'), t('diet.editor.emptyMsg'));
      return;
    }

    onSave({
      id: initial?.id ?? uid(),
      title: title.trim() || t('diet.editor.defaultTitle'),
      startDate,
      meals: cleaned,
      createdAt: initial?.createdAt ?? new Date().toISOString(),
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.topBar, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={onCancel} hitSlop={10}>
          <Text style={s.topAction}>{t('common.cancel')}</Text>
        </Pressable>
        <Text style={s.topTitle}>
          {initial ? t('diet.editor.editTitle') : t('diet.editor.newTitle')}
        </Text>
        <Pressable onPress={save} hitSlop={10}>
          <Text style={[s.topAction, { color: colors.accent, fontWeight: '700' }]}>
            {t('common.save')}
          </Text>
        </Pressable>
      </View>

      <KeyboardScroll
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        <Card>
          <Field
            label={t('diet.editor.name')}
            value={title}
            onChangeText={setTitle}
            placeholder={t('diet.editor.defaultTitle')}
          />
          <View style={{ height: 12 }} />
          <Field
            label={t('diet.editor.startDate')}
            value={dateText}
            onChangeText={setDateText}
            placeholder={t('diet.editor.datePlaceholder')}
            keyboardType="numbers-and-punctuation"
          />
          <Row style={{ marginTop: 10 }}>
            <Chip label={t('diet.editor.today')} onPress={() => setDateText(keyToTr(todayKey()))} />
            <Chip
              label={t('diet.editor.thisMonday')}
              onPress={() => setDateText(keyToTr(mondayOf(todayKey())))}
            />
          </Row>
        </Card>

        <Button
          title={t('diet.editor.paste')}
          variant="soft"
          onPress={() => setPasteOpen(true)}
          style={{ marginTop: 12 }}
        />
        <Muted style={{ marginTop: 8 }}>{t('diet.editor.pasteHint')}</Muted>

        {meals.map((meal, mi) => (
          <Card key={meal.id} style={{ marginTop: 14 }}>
            <Row>
              <Field
                label={t('diet.editor.meal')}
                value={meal.name}
                onChangeText={(v) => patchMeal(meal.id, { name: v })}
                placeholder={t('diet.editor.mealPlaceholder')}
              />
              <View style={{ width: 120 }}>
                <Field
                  label={t('diet.editor.time')}
                  value={meal.time ?? ''}
                  onChangeText={(v) => patchMeal(meal.id, { time: v })}
                  placeholder="10.00 - 10.30"
                />
              </View>
            </Row>

            {meal.options.map((opt, oi) => (
              <View key={oi} style={s.optionBlock}>
                <View style={s.optionHead}>
                  <TextInput
                    value={opt.label ?? ''}
                    onChangeText={(v) => patchOption(meal.id, oi, { label: v })}
                    placeholder={
                      meal.options.length > 1
                        ? t('diet.editor.menuN', { n: oi + 1 })
                        : t('diet.editor.menuName')
                    }
                    placeholderTextColor={colors.textFaint}
                    style={s.optionLabel}
                  />
                  {meal.options.length > 1 && (
                    <Pressable onPress={() => removeOption(meal.id, oi)} hitSlop={8}>
                      <Text style={s.removeLink}>{t('diet.editor.remove')}</Text>
                    </Pressable>
                  )}
                </View>
                <TextInput
                  value={opt.items.join('\n')}
                  onChangeText={(v) => patchOption(meal.id, oi, { text: v })}
                  placeholder={t('diet.editor.itemsPlaceholder')}
                  placeholderTextColor={colors.textFaint}
                  multiline
                  textAlignVertical="top"
                  style={s.itemsInput}
                />
              </View>
            ))}

            <Row style={{ marginTop: 12, flexWrap: 'wrap' }}>
              <Chip label={t('diet.editor.addOption')} onPress={() => addOption(meal.id)} />
              {mi > 0 && <Chip label="↑" onPress={() => moveMeal(meal.id, -1)} />}
              {mi < meals.length - 1 && <Chip label="↓" onPress={() => moveMeal(meal.id, 1)} />}
              <Chip label={t('diet.deleteMeal')} onPress={() => removeMeal(meal.id)} />
            </Row>
          </Card>
        ))}

        <Button
          title={t('diet.editor.addMeal')}
          variant="soft"
          onPress={() => setMeals((ms) => [...ms, blankMeal()])}
          style={{ marginTop: 14 }}
        />
        <Button title={t('diet.editor.saveProgram')} onPress={save} style={{ marginTop: 10 }} />
      </KeyboardScroll>
      <KeyboardDoneBar />

      <Modal visible={pasteOpen} animationType="slide" transparent>
        <Pressable
          style={s.modalBg}
          onPress={() => {
            if (Keyboard.isVisible()) Keyboard.dismiss();
            else setPasteOpen(false);
          }}
        >
          <Pressable
            style={[s.modalCard, { paddingBottom: pad }]}
            onPress={Keyboard.dismiss}
          >
            <Text style={s.modalTitle}>{t('diet.editor.pasteTitle')}</Text>
            <Label>{t('diet.editor.text')}</Label>
            <TextInput
              value={pasteText}
              onChangeText={setPasteText}
              multiline
              textAlignVertical="top"
              placeholder={t('diet.editor.pastePlaceholder')}
              placeholderTextColor={colors.textFaint}
              style={[s.itemsInput, { minHeight: 240 }]}
            />
            <Row style={{ marginTop: 14 }}>
              <Button
                title={t('common.cancel')}
                variant="ghost"
                onPress={() => setPasteOpen(false)}
                style={{ flex: 1 }}
              />
              <Button title={t('diet.convert')} onPress={applyPaste} style={{ flex: 1 }} />
            </Row>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const s = themedStyles((colors) => ({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.bgElevated,
  },
  topTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  topAction: { color: colors.textDim, fontSize: 15 },
  optionBlock: {
    marginTop: 14,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
  },
  optionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  optionLabel: {
    flex: 1,
    color: colors.accent,
    fontSize: 13,
    fontWeight: '700',
    paddingVertical: 4,
  },
  removeLink: { color: colors.bad, fontSize: 12, fontWeight: '600' },
  itemsInput: {
    minHeight: 110,
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
    paddingTop: 8,
    paddingBottom: 8,
  },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: { color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 14 },
}));

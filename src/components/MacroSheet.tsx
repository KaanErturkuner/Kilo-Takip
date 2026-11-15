import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '../i18n';
import { useKeyboardPad } from '../keyboard';
import { themedStyles } from '../themeContext';
import { Targets } from '../types';
import { parseNum } from '../utils';
import KeyboardScroll from './KeyboardScroll';
import { Button, Card, Chip, DismissBackdrop, Field, Muted, Row } from './ui';

/** Makro başına kalori: protein 4, karbonhidrat 4, yağ 9. */
const KCAL = { p: 4, c: 4, f: 9 } as const;

type Draft = { kcal: string; p: string; c: string; f: string };

/**
 * Hazır dağılımlar — yüzde olarak protein / karbonhidrat / yağ. Etiket
 * `diet.preset.<key>` anahtarından render sırasında okunur.
 */
const PRESETS: { key: string; p: number; c: number; f: number }[] = [
  { key: 'balanced', p: 30, c: 40, f: 30 },
  { key: 'highProtein', p: 40, c: 35, f: 25 },
  { key: 'lowCarb', p: 35, c: 20, f: 45 },
  { key: 'endurance', p: 25, c: 55, f: 20 },
];

const kcalOf = (p: number, c: number, f: number) => p * KCAL.p + c * KCAL.c + f * KCAL.f;

/** Yüzdeden gram: hedef kalorinin o kadarlık dilimini makro kalorisine böler. */
const gramsFor = (kcal: number, pct: number, per: number) => Math.round((kcal * pct) / 100 / per);

/**
 * Kalori ve makro hedefini elle düzenleme penceresi. Gram ya da yüzde
 * girilebilir; ikisi de aynı değerleri gösterir, biri değişince diğeri
 * yeniden hesaplanır. "Kaloriye oturt" karbonhidratı kullanarak toplamı
 * hedef kaloriye eşitler.
 */
export default function MacroSheet({
  visible,
  targets,
  onSave,
  onClose,
}: {
  visible: boolean;
  targets: Targets;
  onSave: (next: Targets) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const pad = useKeyboardPad(insets.bottom + 14);
  const [unit, setUnit] = useState<'g' | '%'>('g');
  const [draft, setDraft] = useState<Draft>({
    kcal: String(targets.kcal),
    p: String(targets.protein),
    c: String(targets.carbs),
    f: String(targets.fat),
  });

  // Pencere her açılışta güncel hedeflerle başlasın
  useEffect(() => {
    if (visible) {
      setDraft({
        kcal: String(targets.kcal),
        p: String(targets.protein),
        c: String(targets.carbs),
        f: String(targets.fat),
      });
      setUnit('g');
    }
  }, [visible, targets]);

  const nums = useMemo(() => {
    const kcal = Math.max(0, Math.round(parseNum(draft.kcal) ?? 0));
    const p = Math.max(0, Math.round(parseNum(draft.p) ?? 0));
    const c = Math.max(0, Math.round(parseNum(draft.c) ?? 0));
    const f = Math.max(0, Math.round(parseNum(draft.f) ?? 0));
    const fromMacros = kcalOf(p, c, f);
    const diff = fromMacros - kcal;
    const pct = (g: number, per: number) => (fromMacros ? Math.round((g * per * 100) / fromMacros) : 0);
    return {
      kcal,
      p,
      c,
      f,
      fromMacros,
      diff,
      pp: pct(p, KCAL.p),
      cp: pct(c, KCAL.c),
      fp: pct(f, KCAL.f),
    };
  }, [draft]);

  /** Yüzde kutularına yazılanı grama çevirip taslağa yazar. */
  const setPct = (key: 'p' | 'c' | 'f', text: string) => {
    const pct = Math.max(0, Math.min(100, Math.round(parseNum(text) ?? 0)));
    const per = key === 'f' ? KCAL.f : KCAL.p;
    setDraft((d) => ({ ...d, [key]: String(gramsFor(nums.kcal, pct, per)) }));
  };

  const applyPreset = (preset: (typeof PRESETS)[number]) =>
    setDraft((d) => ({
      ...d,
      p: String(gramsFor(nums.kcal, preset.p, KCAL.p)),
      c: String(gramsFor(nums.kcal, preset.c, KCAL.c)),
      f: String(gramsFor(nums.kcal, preset.f, KCAL.f)),
    }));

  /** Protein ve yağ sabit kalır, karbonhidrat toplamı hedefe oturtur. */
  const balance = () => {
    const rest = nums.kcal - nums.p * KCAL.p - nums.f * KCAL.f;
    setDraft((d) => ({ ...d, c: String(Math.max(0, Math.round(rest / KCAL.c))) }));
  };

  const save = () => {
    onSave({
      ...targets,
      kcal: nums.kcal,
      protein: nums.p,
      carbs: nums.c,
      fat: nums.f,
      satFat: `≤${Math.round((nums.kcal * 0.1) / 9)} g`,
    });
    onClose();
  };

  const off = Math.abs(nums.diff) > Math.max(40, nums.kcal * 0.02);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.bg}>
        <DismissBackdrop />
        <View style={[s.sheet, { paddingBottom: pad }]}>
          <Row style={{ alignItems: 'center' }}>
            <Text style={s.title}>{t('diet.macroSheet.title')}</Text>
            <View style={{ flex: 1 }} />
            <Pressable onPress={onClose} hitSlop={10}>
              <Text style={s.close}>{t('common.close')}</Text>
            </Pressable>
          </Row>

          <KeyboardScroll style={{ marginTop: 12 }}>
            <Row>
              <Field
                label={t('diet.macroSheet.dailyKcal')}
                value={draft.kcal}
                onChangeText={(v) => setDraft((d) => ({ ...d, kcal: v }))}
                keyboardType="number-pad"
                suffix="kcal"
              />
            </Row>

            <Text style={s.label}>{t('diet.macroSheet.presets')}</Text>
            <View style={s.chips}>
              {PRESETS.map((p) => (
                <Chip
                  key={p.key}
                  label={`${t(`diet.preset.${p.key}`)} ${p.p}/${p.c}/${p.f}`}
                  onPress={() => applyPreset(p)}
                />
              ))}
            </View>

            <Row style={{ marginTop: 16, alignItems: 'center' }}>
              <Text style={[s.label, { marginTop: 0 }]}>{t('diet.macroSheet.input')}</Text>
              <View style={{ flex: 1 }} />
              <Chip
                label={t('diet.macroSheet.gram')}
                active={unit === 'g'}
                onPress={() => setUnit('g')}
              />
              <Chip
                label={t('diet.macroSheet.percent')}
                active={unit === '%'}
                onPress={() => setUnit('%')}
              />
            </Row>

            {unit === 'g' ? (
              <View style={{ marginTop: 10 }}>
                <Row>
                  <Field
                    label={t('diet.field.protein')}
                    value={draft.p}
                    onChangeText={(v) => setDraft((d) => ({ ...d, p: v }))}
                    keyboardType="number-pad"
                    suffix="g"
                  />
                  <Field
                    label={t('diet.field.carbs')}
                    value={draft.c}
                    onChangeText={(v) => setDraft((d) => ({ ...d, c: v }))}
                    keyboardType="number-pad"
                    suffix="g"
                  />
                </Row>
                <Row style={{ marginTop: 12 }}>
                  <Field
                    label={t('diet.field.fat')}
                    value={draft.f}
                    onChangeText={(v) => setDraft((d) => ({ ...d, f: v }))}
                    keyboardType="number-pad"
                    suffix="g"
                  />
                  <View style={{ flex: 1 }} />
                </Row>
              </View>
            ) : (
              <View style={{ marginTop: 10 }}>
                <Row>
                  <Field
                    label={t('diet.field.protein')}
                    value={String(nums.pp)}
                    onChangeText={(v) => setPct('p', v)}
                    keyboardType="number-pad"
                    suffix="%"
                  />
                  <Field
                    label={t('diet.field.carbs')}
                    value={String(nums.cp)}
                    onChangeText={(v) => setPct('c', v)}
                    keyboardType="number-pad"
                    suffix="%"
                  />
                </Row>
                <Row style={{ marginTop: 12 }}>
                  <Field
                    label={t('diet.field.fat')}
                    value={String(nums.fp)}
                    onChangeText={(v) => setPct('f', v)}
                    keyboardType="number-pad"
                    suffix="%"
                  />
                  <View style={{ flex: 1 }} />
                </Row>
              </View>
            )}

            <Card style={{ marginTop: 16 }} tone="accent">
              <Text style={s.sumTitle}>
                {t('diet.macroSheet.sum', { p: nums.p, c: nums.c, f: nums.f })}
              </Text>
              <Muted style={{ marginTop: 6, lineHeight: 18 }}>
                {t('diet.macroSheet.equals', {
                  kcal: nums.fromMacros,
                  split: `${nums.pp}/${nums.cp}/${nums.fp}`,
                })}{' '}
                {off
                  ? t('diet.macroSheet.off', { diff: `${nums.diff > 0 ? '+' : ''}${nums.diff}` })
                  : t('diet.macroSheet.ok')}
              </Muted>
              {off ? (
                <Button
                  title={t('diet.macroSheet.balance')}
                  variant="soft"
                  onPress={balance}
                  style={{ marginTop: 10 }}
                />
              ) : null}
            </Card>

            <Muted style={{ marginTop: 14, lineHeight: 18 }}>
              {t('diet.macroSheet.note')}
            </Muted>

            <Row style={{ marginTop: 18 }}>
              <Button
                title={t('common.cancel')}
                variant="ghost"
                onPress={onClose}
                style={{ flex: 1 }}
              />
              <Button title={t('common.save')} onPress={save} style={{ flex: 1.3 }} />
            </Row>
            <View style={{ height: 24 }} />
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
    maxHeight: '90%',
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  title: { color: colors.text, fontSize: 18, fontWeight: '800' },
  close: { color: colors.accent, fontSize: 14, fontWeight: '700' },
  label: {
    color: colors.textDim,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 16,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  sumTitle: { color: colors.text, fontSize: 15, fontWeight: '800' },
}));

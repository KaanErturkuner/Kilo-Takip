import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Alert } from '../alert';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import KeyboardScroll from '../components/KeyboardScroll';
import { Button, Card, Chip, Field, Muted, Row } from '../components/ui';
import { groupLabel, METRICS, SEGMENT_LABELS } from '../analysis';
import { getLocale, t } from '../i18n';
import { colors, themedStyles } from '../themeContext';
import { BodyAnalysis, Segments } from '../types';
import { bmiOf, fromKey, parseNum, toKey, todayKey, uid } from '../utils';

/** `group` saklanan Türkçe anahtardır (analysis.ts ile aynı); ekranda groupLabel ile çevrilir. */
type ExtraField = { key: keyof BodyAnalysis; labelKey: string; unit: string; group: string };

const EXTRA: ExtraField[] = [
  { key: 'height', labelKey: 'body.metric.height', unit: 'cm', group: 'Temel' },
  { key: 'idealWeight', labelKey: 'body.metric.idealWeight', unit: 'kg', group: 'Temel' },
  { key: 'fatFreePct', labelKey: 'body.metric.fatFreePct', unit: '%', group: 'Vücut Kompozisyonu' },
  { key: 'proteinPct', labelKey: 'body.metric.proteinPct', unit: '%', group: 'Vücut Kompozisyonu' },
  { key: 'mineralPct', labelKey: 'body.metric.mineralPct', unit: '%', group: 'Vücut Kompozisyonu' },
  { key: 'organMuscle', labelKey: 'body.metric.organMuscle', unit: 'kg', group: 'Vücut Kompozisyonu' },
];

const GROUPS = ['Temel', 'Vücut Kompozisyonu', 'Metabolizma', 'Oranlar ve Ölçüler'] as const;

/** Segment etiketleri analysis.ts'de okunduğu anda çevriliyor. */
const SEGMENTS = SEGMENT_LABELS;

function keyToTr(key: string) {
  const [y, m, d] = key.split('-');
  return `${d}.${m}.${y}`;
}

function trToKey(s: string): string | undefined {
  const m = s.trim().match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})$/);
  if (!m) return undefined;
  const mo = Number(m[2]);
  const d = Number(m[1]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return undefined;
  return `${m[3]}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export default function BodyEditor({
  initial,
  lastHeight,
  onSave,
  onCancel,
}: {
  initial?: BodyAnalysis;
  lastHeight?: number;
  onSave: (a: BodyAnalysis) => void;
  onCancel: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [dateText, setDateText] = useState(keyToTr(initial?.date ?? todayKey()));
  const [time, setTime] = useState(initial?.time ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [showAll, setShowAll] = useState(!!initial);

  const fields = useMemo(() => {
    const fromMetrics = METRICS.map((m) => ({
      key: m.key,
      label: m.label,
      unit: m.unit,
      group: m.group as string,
    }));
    const extra = EXTRA.map(({ labelKey, ...f }) => ({ ...f, label: t(labelKey) }));
    return [...fromMetrics, ...extra];
  }, []);

  const [values, setValues] = useState<Record<string, string>>(() => {
    const v: Record<string, string> = {};
    for (const f of fields) {
      const raw = initial ? (initial[f.key] as number | undefined) : undefined;
      v[f.key as string] = raw != null ? String(raw).replace('.', ',') : '';
    }
    if (!initial && lastHeight) v['height'] = String(lastHeight);
    return v;
  });

  const [segs, setSegs] = useState<Record<string, { fatPct: string; fat: string; muscle: string }>>(
    () => {
      const out: Record<string, { fatPct: string; fat: string; muscle: string }> = {};
      for (const sgm of SEGMENTS) {
        const src = initial?.segments?.[sgm.key];
        out[sgm.key] = {
          fatPct: src?.fatPct != null ? String(src.fatPct).replace('.', ',') : '',
          fat: src?.fat != null ? String(src.fat).replace('.', ',') : '',
          muscle: src?.muscle != null ? String(src.muscle).replace('.', ',') : '',
        };
      }
      return out;
    }
  );

  const set = (k: string, v: string) => setValues((p) => ({ ...p, [k]: v }));
  const setSeg = (k: string, f: 'fatPct' | 'fat' | 'muscle', v: string) =>
    setSegs((p) => ({ ...p, [k]: { ...p[k], [f]: v } }));

  const save = () => {
    const date = trToKey(dateText);
    if (!date) {
      Alert.alert(t('body.editor.dateErrTitle'), t('body.editor.dateErrMsg'));
      return;
    }

    const a: BodyAnalysis = { id: initial?.id ?? uid(), date };
    if (time.trim()) a.time = time.trim();
    if (note.trim()) a.note = note.trim();

    for (const f of fields) {
      const n = parseNum(values[f.key as string]);
      if (n != null) (a as any)[f.key] = n;
    }

    // Girilmeyen türevleri hesapla
    if (a.bmi == null) {
      const bmi = bmiOf(a.weight, a.height);
      if (bmi != null) a.bmi = Math.round(bmi * 10) / 10;
    }
    if (a.fatPct == null && a.fat != null && a.weight) {
      a.fatPct = Math.round((a.fat / a.weight) * 1000) / 10;
    }
    if (a.fat == null && a.fatPct != null && a.weight) {
      a.fat = Math.round(((a.fatPct / 100) * a.weight) * 100) / 100;
    }
    if (a.fatFreeMass == null && a.weight != null && a.fat != null) {
      a.fatFreeMass = Math.round((a.weight - a.fat) * 100) / 100;
    }
    if (a.musclePct == null && a.muscle != null && a.weight) {
      a.musclePct = Math.round((a.muscle / a.weight) * 10000) / 100;
    }
    if (a.waterPct == null && a.water != null && a.weight) {
      a.waterPct = Math.round((a.water / a.weight) * 1000) / 10;
    }

    const segments: Segments = {} as Segments;
    let hasSeg = false;
    for (const sgm of SEGMENTS) {
      const src = segs[sgm.key];
      const obj = {
        fatPct: parseNum(src.fatPct),
        fat: parseNum(src.fat),
        muscle: parseNum(src.muscle),
      };
      if (obj.fatPct != null || obj.fat != null || obj.muscle != null) hasSeg = true;
      segments[sgm.key] = obj;
    }
    if (hasSeg) a.segments = segments;

    if (a.weight == null && a.fat == null) {
      Alert.alert(t('body.editor.missingTitle'), t('body.editor.missingMsg'));
      return;
    }

    onSave(a);
  };

  const visibleGroups = showAll ? GROUPS : (['Temel', 'Vücut Kompozisyonu'] as const);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.topBar, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={onCancel} hitSlop={10}>
          <Text style={s.topAction}>{t('common.cancel')}</Text>
        </Pressable>
        <Text style={s.topTitle}>
          {initial ? t('body.editor.titleEdit') : t('body.editor.titleNew')}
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
          <Row>
            <Field
              label={t('body.editor.date')}
              value={dateText}
              onChangeText={setDateText}
              placeholder={t('body.editor.datePh')}
              keyboardType="numbers-and-punctuation"
            />
            <View style={{ width: 110 }}>
              <Field
                label={t('body.editor.time')}
                value={time}
                onChangeText={setTime}
                placeholder="15:00"
                keyboardType="numbers-and-punctuation"
              />
            </View>
          </Row>
          <Row style={{ marginTop: 10 }}>
            <Chip label={t('body.editor.today')} onPress={() => setDateText(keyToTr(todayKey()))} />
            <Chip
              label={t('body.editor.yesterday')}
              onPress={() => {
                const d = fromKey(todayKey());
                d.setDate(d.getDate() - 1);
                setDateText(keyToTr(toKey(d)));
              }}
            />
          </Row>
          <Muted style={{ marginTop: 12 }}>{t('body.editor.intro')}</Muted>
        </Card>

        {visibleGroups.map((g) => {
          const list = fields.filter((f) => f.group === g);
          if (list.length === 0) return null;
          return (
            <View key={g}>
              <Text style={s.groupTitle}>{groupLabel(g).toLocaleUpperCase(getLocale())}</Text>
              <Card>
                {chunk(list, 2).map((pair, i) => (
                  <Row key={i} style={{ marginTop: i === 0 ? 0 : 12 }}>
                    {pair.map((f) => (
                      <Field
                        key={f.key as string}
                        label={`${f.label}${f.unit ? ` (${f.unit})` : ''}`.toLocaleUpperCase(getLocale())}
                        value={values[f.key as string]}
                        onChangeText={(v) => set(f.key as string, v)}
                        keyboardType="decimal-pad"
                        placeholder="—"
                      />
                    ))}
                    {pair.length === 1 ? <View style={{ flex: 1 }} /> : null}
                  </Row>
                ))}
              </Card>
            </View>
          );
        })}

        {!showAll && (
          <Button
            title={t('body.editor.showAll')}
            variant="soft"
            onPress={() => setShowAll(true)}
            style={{ marginTop: 14 }}
          />
        )}

        {showAll && (
          <>
            <Text style={s.groupTitle}>{t('body.editor.segmental')}</Text>
            <Card>
              <Row style={{ paddingBottom: 8 }}>
                <Text style={[s.segHead, { flex: 1.3 }]}>{t('body.segHead.region')}</Text>
                <Text style={s.segHead}>{t('body.segHead.fatPct')}</Text>
                <Text style={s.segHead}>{t('body.segHead.fatKg')}</Text>
                <Text style={s.segHead}>{t('body.segHead.muscleKg')}</Text>
              </Row>
              {SEGMENTS.map((sgm) => (
                <Row key={sgm.key} style={{ alignItems: 'center', marginTop: 8 }}>
                  <Text style={[s.segLabel, { flex: 1.3 }]}>{sgm.label}</Text>
                  <Field
                    value={segs[sgm.key].fatPct}
                    onChangeText={(v) => setSeg(sgm.key, 'fatPct', v)}
                    keyboardType="decimal-pad"
                    placeholder="—"
                    style={{ paddingVertical: 9, textAlign: 'center' }}
                  />
                  <Field
                    value={segs[sgm.key].fat}
                    onChangeText={(v) => setSeg(sgm.key, 'fat', v)}
                    keyboardType="decimal-pad"
                    placeholder="—"
                    style={{ paddingVertical: 9, textAlign: 'center' }}
                  />
                  <Field
                    value={segs[sgm.key].muscle}
                    onChangeText={(v) => setSeg(sgm.key, 'muscle', v)}
                    keyboardType="decimal-pad"
                    placeholder="—"
                    style={{ paddingVertical: 9, textAlign: 'center' }}
                  />
                </Row>
              ))}
            </Card>

            <Text style={s.groupTitle}>{t('body.editor.note')}</Text>
            <Card>
              <Field value={note} onChangeText={setNote} placeholder={t('body.editor.notePh')} />
            </Card>
          </>
        )}

        <Button title={t('body.editor.save')} onPress={save} style={{ marginTop: 18 }} />
      </KeyboardScroll>
    </View>
  );
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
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
  groupTitle: {
    color: colors.textDim,
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 20,
    marginBottom: 8,
  },
  segHead: { flex: 1, color: colors.textFaint, fontSize: 10, fontWeight: '700', textAlign: 'center' },
  segLabel: { color: colors.text, fontSize: 13, fontWeight: '600' },
}));

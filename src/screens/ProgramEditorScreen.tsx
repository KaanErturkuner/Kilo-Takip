import React, { useState } from 'react';
import { Keyboard, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { Alert } from '../alert';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import KeyboardScroll from '../components/KeyboardScroll';
import ExercisePicker from '../components/ExercisePicker';
import { Badge, Button, Card, Chip, DismissBackdrop, Field, Muted, Row } from '../components/ui';
import { useKeyboardPad } from '../keyboard';
import { cautionAllowed, exerciseByName, ExerciseDef, exerciseName, Place } from '../exercises';
import { useStore } from '../store';
import { estimateKcal, isCardioName, parseMinutes, resolveKcal } from '../calories';
import { lastWeightKg } from '../trend';
import { dayTitle } from '../gym';
import { t } from '../i18n';
import { colors, themedStyles } from '../themeContext';
import { Exercise, TrainingDay } from '../types';

/**
 * "4 x 8–12" → { count: '4', reps: '8–12' }.
 *
 * Alanlar tamamen silinebildiği için kısmi değerler de kayıpsız okunur:
 * "4 set" → yalnız set, "8–12 tekrar" → yalnız tekrar. Boş metin iki boş alan
 * demektir; eskiden olduğu gibi '3' / '8–12' varsayılmaz — varsayılırsa
 * kullanıcı alanı hiç boşaltamıyor.
 */
function splitSets(sets: string | undefined | null): { count: string; reps: string } {
  const raw = (sets ?? '').trim();
  if (!raw) return { count: '', reps: '' };
  const both = raw.match(/^(\d+)\s*[x×*]\s*(.+)$/i);
  if (both) return { count: both[1], reps: both[2].trim() };
  const onlyCount = raw.match(/^(\d+)\s*set$/i);
  if (onlyCount) return { count: onlyCount[1], reps: '' };
  const onlyReps = raw.match(/^(.+?)\s*tekrar$/i);
  if (onlyReps) return { count: '', reps: onlyReps[1].trim() };
  // Eski kayıt ya da elle yazılmış serbest metin: tekrar alanına düşer
  return { count: '', reps: raw };
}

/**
 * Set ve tekrarı tek metne yazar. Yarım metin ("3 x ") bırakmaz: tek parça
 * varsa onu kendi başına okunabilir biçimde saklar, ikisi de boşsa boş dize
 * döner. Program kartı ve salon modu bu metni ayrıştıramadığında ham
 * gösterdiği için her hâli insan tarafından okunabilir olmak zorunda.
 */
function joinSets(count: string, reps: string): string {
  const c = count.trim();
  const r = reps.trim();
  if (c && r) return `${c} x ${r}`;
  if (c) return `${c} set`;
  if (r) return `${r} tekrar`;
  return '';
}

/**
 * Hareketin zorunlu alanlarından eksik olanların adları. Zorunlu olanlar:
 * ağırlık hareketinde set ve tekrar, kardiyoda süre. Kalori ve RPE zorunlu
 * değil — kalori boşsa sistem hesaplıyor.
 */
function missingFields(e: Exercise): string[] {
  if (isCardioName(e.name)) {
    return parseMinutes(e.minutes) == null ? ['süre'] : [];
  }
  const { count, reps } = splitSets(e.sets);
  const out: string[] = [];
  if (!count) out.push('set');
  if (!reps) out.push('tekrar');
  return out;
}

/**
 * Eksik alan kodu → çeviri anahtarı. Kodlar ('set', 'tekrar', 'süre') yalnızca
 * iç tanımlayıcı; ekranda `fieldName` / `FIELD_WARNING_KEY` üzerinden çevrilir.
 */
const FIELD_KEY: Record<string, string> = { set: 'set', tekrar: 'reps', süre: 'duration' };

/** Alan başına uyarı metni — ne yapılması gerektiğini söyler. */
const fieldWarning = (code: string) => t(`sport.editor.warn.${FIELD_KEY[code]}`);

/** Eksik alanların listesi: "set ve tekrar". */
const missingText = (codes: string[]) =>
  codes.map((c) => t(`sport.editor.field.${FIELD_KEY[c]}`)).join(t('sport.editor.and'));

// "Gün" saklanan varsayılan addır (veri); ekranda `dayTitle` ile çevrilir.
const blankDay = (n: number): TrainingDay => ({
  day: `${n}. Gün`,
  exercises: [],
  cardio: null,
});

/** Gün adındaki "1. " ön ekini atar. */
const dayLabel = (name: string) => name.replace(/^\d+\.\s*/, '');

/** Günleri yeniden numaralar — sıra değişince başlıklar bozulmasın. */
function renumber(days: TrainingDay[]): TrainingDay[] {
  return days.map((d, i) => ({ ...d, day: `${i + 1}. ${dayLabel(d.day)}` }));
}

/** Programda en az bir hareketli gün var mı — kayıtlı bir program varlığını söyler. */
export function hasProgramData(days?: TrainingDay[] | null): boolean {
  return !!days?.some((d) => d.exercises.length > 0);
}

/**
 * Kaydetmeden önce onay: mevcut ve yeni program olgusal olarak yan yana. Etiket
 * ve set/hacim sayısı yazılmaz; altta hafta şeridi (her kutu bir antrenman günü).
 * Geri alma yok: önceki programı saklayan bir alan yok.
 */
export function ProgramSaveSheet({
  visible,
  current,
  next,
  newLabel,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  current?: TrainingDay[] | null;
  next: TrainingDay[];
  /** Yeni programın tür etiketi (varsa "Antrenör onayı bekliyor" işaretiyle gösterilir). */
  newLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const insets = useSafeAreaInsets();
  const cur = (current ?? []).filter((d) => d.exercises.length > 0);
  const nxt = next.filter((d) => d.exercises.length > 0);
  const exCount = (ds: TrainingDay[]) => ds.reduce((n, d) => n + d.exercises.length, 0);
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onCancel}>
      <View style={s.modalBg}>
        <DismissBackdrop />
        <View style={[s.modalCard, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={s.modalTitle}>{t('sportv2.save.title')}</Text>
          <Muted style={{ marginTop: 4, lineHeight: 18 }}>{t('sportv2.save.sub')}</Muted>

          <View style={s.cmpRow}>
            <View style={s.cmpBox}>
              <Text style={s.cmpKick}>{t('sportv2.save.old')}</Text>
              <Text style={s.cmpName}>{t('sportv2.save.oldName')}</Text>
              <Muted style={s.cmpMeta}>{t('sportv2.save.noLabel')}</Muted>
              <Muted style={s.cmpMeta}>
                {t('sportv2.save.counts', { d: cur.length, e: exCount(cur) })}
              </Muted>
            </View>
            <View style={[s.cmpBox, s.cmpNew]}>
              <Text style={s.cmpKick}>{t('sportv2.save.new')}</Text>
              <Text style={s.cmpName}>{newLabel ?? t('sportv2.save.newName')}</Text>
              {newLabel ? <Text style={s.mk}>{t('sportv2.approval')}</Text> : null}
              <Muted style={s.cmpMeta}>
                {t('sportv2.save.counts', { d: nxt.length, e: exCount(nxt) })}
              </Muted>
            </View>
          </View>

          <Muted style={{ marginTop: 14, lineHeight: 18 }}>{t('sportv2.save.week')}</Muted>
          {nxt.length <= 7 ? (
            <View style={s.week}>
              {Array.from({ length: 7 }, (_, i) => {
                const d = nxt[i];
                return (
                  <View key={i} style={[s.weekCell, d && s.weekCellOn]}>
                    <Text style={[s.weekNum, d && s.weekNumOn]}>{i + 1}</Text>
                    <Text style={[s.weekSub, d && s.weekNumOn]}>{d ? d.exercises.length : '–'}</Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <Muted style={{ marginTop: 6 }}>{t('sportv2.save.manyDays', { n: nxt.length })}</Muted>
          )}

          <Text style={s.cmpKick}>{t('sportv2.save.ne')}</Text>
          <Muted style={{ lineHeight: 18 }}>• {t('sportv2.save.line1')}</Muted>
          <Muted style={{ lineHeight: 18 }}>• {t('sportv2.save.line2')}</Muted>

          <Row style={{ marginTop: 18 }}>
            <Button title={t('sportv2.save.cancel')} variant="ghost" onPress={onCancel} style={{ flex: 1 }} />
            <Button title={t('sportv2.save.confirm')} onPress={onConfirm} style={{ flex: 1.3 }} />
          </Row>
          <Muted style={{ marginTop: 10, textAlign: 'center' }}>{t('sportv2.save.foot')}</Muted>
        </View>
      </View>
    </Modal>
  );
}

/**
 * Antrenman programı düzenleyici. Gün ekle/sil/adlandır, hareket ekle/değiştir/çıkar,
 * sırayı değiştir, set-tekrar-RPE gir. Üretilen programı da sıfırdan kurulan
 * programı da aynı ekran düzenler. Kayıtlı bir program varsa kaydetmeden önce onay gösterir.
 */
export default function ProgramEditorScreen({
  initial,
  place,
  onSave,
  onClose,
}: {
  initial: TrainingDay[];
  place?: Place;
  onSave: (days: TrainingDay[]) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const pad = useKeyboardPad(insets.bottom + 16);
  // Sakatlık bölgeleri: ağrıtan hareketler hem listede hem elle eklemede engellenir.
  const { settings, plan, weights } = useStore();
  /** Kalori tahmini kullanıcının son kilosuyla yapılır (yoksa 70 kg varsayılanı). */
  const bodyKg = lastWeightKg(weights);
  const cautions = settings.cautions ?? [];
  const [days, setDays] = useState<TrainingDay[]>(() =>
    initial.length ? JSON.parse(JSON.stringify(initial)) : [blankDay(1)]
  );
  const [index, setIndex] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  /** Seçici "değiştir" modunda açıldıysa hangi satırın yerine yazılacağı. */
  const [replaceAt, setReplaceAt] = useState<number | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [rename, setRename] = useState(false);
  const [nameText, setNameText] = useState('');
  /** Kaydetmeden önce onay bekleyen program. */
  const [confirmFor, setConfirmFor] = useState<TrainingDay[] | null>(null);

  const day = days[Math.min(index, days.length - 1)];

  const patchDay = (patch: Partial<TrainingDay>) =>
    setDays((prev) => prev.map((d, i) => (i === index ? { ...d, ...patch } : d)));

  const patchExercise = (k: number, patch: Partial<Exercise>) =>
    patchDay({ exercises: day.exercises.map((e, i) => (i === k ? { ...e, ...patch } : e)) });

  const addDay = () => {
    setDays((prev) => renumber([...prev, blankDay(prev.length + 1)]));
    setIndex(days.length);
  };

  const removeDay = () => {
    if (days.length === 1) {
      Alert.alert(t('sport.editor.lastDayTitle'), t('sport.editor.lastDayMsg'));
      return;
    }
    Alert.alert(t('sport.editor.deleteDayTitle'), t('sport.editor.deleteDayMsg', { day: dayTitle(day.day) }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          setDays((prev) => renumber(prev.filter((_, i) => i !== index)));
          setIndex((i) => Math.max(0, i - 1));
        },
      },
    ]);
  };

  /**
   * Havuzdan seçilen hareketten yeni satır. Sakatlığı zorlayan hareket için
   * `null` döner (uyarı gösterilir) — ekle ve değiştir aynı kuralı kullanır.
   */
  const buildRow = (name: string, def?: ExerciseDef): Exercise | null => {
    // Havuzdan seçilmediyse (elle yazılan ad) tanımı addan çözmeyi dene
    const found = def ?? exerciseByName(name);
    // Sakatlığı zorlayan hareket eklenmez (antrenman §7).
    if (found && !cautionAllowed(found, cautions)) {
      Alert.alert(t('sport.editor.cautionBlockedTitle'), t('sport.editor.cautionBlockedMsg'));
      return null;
    }
    const compound = found?.compound ?? true;
    // `start` ve `note` artık bu ekranda gösterilmiyor; tipte kalıyorlar ama
    // yeni satırlarda doldurulmuyor
    return found?.muscle === 'cardio'
      ? { name, sets: '', rpe: '', start: '', note: '', minutes: '20', kcal: '' }
      : {
          name,
          sets: compound ? '4 x 8–12' : '3 x 10–15',
          rpe: '7–8',
          start: '',
          note: '',
          kcal: '',
        };
  };

  const addExercise = (name: string, def?: ExerciseDef) => {
    const row = buildRow(name, def);
    if (!row) return;
    // Seçici açık kalır: birden çok hareket seçilebilir, kapatmak için "Kapat".
    patchDay({ exercises: [...day.exercises, row] });
  };

  /** Satırı yerine yazar. Sakatlık engelinde `false` döner ve seçici açık kalır. */
  const replaceExercise = (k: number, name: string, def?: ExerciseDef): boolean => {
    const row = buildRow(name, def);
    if (!row) return false;
    patchDay({ exercises: day.exercises.map((e, i) => (i === k ? row : e)) });
    return true;
  };

  /** Seçiciden dönen hareket: değiştir modundaysa yerine yazılır, değilse eklenir. */
  const onPickExercise = (name: string, def?: ExerciseDef) => {
    if (replaceAt != null) {
      if (replaceExercise(replaceAt, name, def)) {
        setReplaceAt(null);
        setPickerOpen(false);
      }
      return;
    }
    addExercise(name, def);
  };

  const openAdd = () => {
    setReplaceAt(null);
    setPickerOpen(true);
  };

  const openReplace = (k: number) => {
    setReplaceAt(k);
    setPickerOpen(true);
  };

  const removeExercise = (k: number) =>
    patchDay({ exercises: day.exercises.filter((_, i) => i !== k) });

  /**
   * Kaydederken elle girilmemiş kaloriyi hesaplanan değerle doldurur —
   * kullanıcı kutuyu hiç açmasa bile program kartında kalori görünsün.
   */
  const fillKcal = (d: TrainingDay): TrainingDay => ({
    ...d,
    exercises: d.exercises.map((e) => {
      if (e.kcal?.trim()) return e;
      const auto = estimateKcal(e, bodyKg);
      return auto == null ? e : { ...e, kcal: String(auto) };
    }),
  });

  /**
   * Zorunlu alanı eksik hareketler. Hem listedeki uyarı işaretini hem de
   * kaydetme engelini besler — iki yerde ayrı kural olmasın.
   */
  const gaps = days.flatMap((d, di) =>
    d.exercises
      .map((e, k) => ({ di, k, name: e.name, miss: missingFields(e) }))
      .filter((g) => g.miss.length > 0)
  );

  /** Gün değiştirip o hareketin detayını açar — kullanıcı eksiği düzeltebilsin. */
  const goToGap = (g: { di: number; k: number }) => {
    setIndex(g.di);
    setEditing(g.k);
  };

  const save = () => {
    if (gaps.length > 0) {
      const lines = gaps
        .slice(0, 3)
        .map(
          (g) =>
            `• ${t('sport.editor.gapLine', {
              day: dayTitle(days[g.di].day),
              name: exerciseName(g.name),
              fields: missingText(g.miss),
            })}`
        );
      if (gaps.length > 3) lines.push(`• ${t('sport.editor.gapMore', { n: gaps.length - 3 })}`);
      Alert.alert(
        t('sport.editor.gapsTitle'),
        t('sport.editor.gapsMsg', { lines: lines.join('\n') }),
        [
          { text: t('sport.editor.later'), style: 'cancel' },
          { text: t('sport.editor.goFirstGap'), onPress: () => goToGap(gaps[0]) },
        ]
      );
      return;
    }
    const clean = renumber(days)
      .filter((d) => d.exercises.length > 0)
      .map(fillKcal);
    if (clean.length === 0) {
      Alert.alert(t('sport.editor.emptyTitle'), t('sport.editor.emptyMsg'));
      return;
    }
    // Kayıtlı program varsa önce olgusal karşılaştırma onayı
    if (hasProgramData(plan?.program)) setConfirmFor(clean);
    else onSave(clean);
  };

  const current = editing != null ? day.exercises[editing] : null;
  const parts = current ? splitSets(current.sets) : { count: '', reps: '' };
  /** Düzenlenen hareket kardiyo mu — havuzda yoksa ağırlık hareketi sayılır. */
  const editingCardio = current ? isCardioName(current.name) : false;
  /** Zorunlu alan boşsa Field kenarlığı kırmızıya döner ve uyarı yazar. */
  const setError = current && !editingCardio && !parts.count ? fieldWarning('set') : null;
  const repsError = current && !editingCardio && !parts.reps ? fieldWarning('tekrar') : null;
  const minutesError =
    current && editingCardio && parseMinutes(current.minutes) == null
      ? fieldWarning('süre')
      : null;
  /** Set/tekrar ya da süreden türeyen kalori; kullanıcı elle girdiyse ezilmez. */
  const autoKcal = current ? estimateKcal(current, bodyKg) : null;
  const manualKcal = !!current?.kcal?.trim();
  /** Ekran okuyucu da duysun: değer otomatik mi geldi, elle mi girildi. */
  const kcalHint = manualKcal
    ? t('sport.editor.kcalManual')
    : editingCardio
      ? autoKcal != null
        ? t('sport.editor.kcalAutoCardio', { n: autoKcal })
        : t('sport.editor.kcalNoneCardio')
      : autoKcal != null
        ? t('sport.editor.kcalAutoSets', { n: autoKcal })
        : t('sport.editor.kcalNoneSets');

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.top, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={onClose} hitSlop={10}>
          <Text style={s.topAction}>{t('common.close')}</Text>
        </Pressable>
        <Text style={s.topTitle}>{t('sport.editProgram')}</Text>
        <Pressable onPress={save} hitSlop={10}>
          <Text style={[s.topAction, { textAlign: 'right' }]}>{t('common.save')}</Text>
        </Pressable>
      </View>

      <KeyboardScroll
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 30 }}
        showsVerticalScrollIndicator={false}
      >
        <Row style={{ flexWrap: 'wrap' }}>
          {days.map((d, i) => (
            <Chip
              key={`${d.day}-${i}`}
              label={dayTitle(d.day)}
              active={i === index}
              onPress={() => setIndex(i)}
            />
          ))}
          <Chip label={t('sport.editor.addDay')} onPress={addDay} />
        </Row>

        <Row style={{ marginTop: 14, alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={s.dayName}>{dayTitle(day.day)}</Text>
            <Text style={s.dayMeta}>
              {t('sport.exerciseCount', { n: day.exercises.length })}
              {day.cardio ? t('sport.editor.hasCardio') : ''}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              setNameText(dayLabel(day.day));
              setRename(true);
            }}
            hitSlop={8}
          >
            <Text style={s.link}>{t('sport.editor.rename')}</Text>
          </Pressable>
        </Row>

        {/* Eksikler başka günde olabilir — kaydetmeye basmadan da görünsün */}
        {gaps.length > 0 ? (
          <Card style={{ marginTop: 14 }}>
            <Row style={{ alignItems: 'center' }}>
              <Badge text={`⚠ ${t('sport.editor.gapCount', { n: gaps.length })}`} tone="bad" />
              <View style={{ flex: 1 }} />
              <Pressable
                onPress={() => goToGap(gaps[0])}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t('sport.editor.goFirstGapA11y')}
              >
                <Text style={s.link}>{t('sport.editor.goFirstGap')}</Text>
              </Pressable>
            </Row>
            <Muted style={{ marginTop: 8, lineHeight: 18 }}>
              {t('sport.editor.gapCard', {
                day: dayTitle(days[gaps[0].di].day),
                name: exerciseName(gaps[0].name),
                fields: missingText(gaps[0].miss),
              })}
            </Muted>
          </Card>
        ) : null}

        {day.exercises.length === 0 ? (
          <Card style={{ marginTop: 14 }}>
            <Muted>{t('sport.editor.noExercises')}</Muted>
          </Card>
        ) : (
          <View style={{ marginTop: 14 }}>
            {day.exercises.map((e, k) => {
              const kcal = resolveKcal(e, bodyKg);
              const miss = missingFields(e);
              // Kardiyoda set yerine süre yazılır
              const head = isCardioName(e.name)
                ? e.minutes?.trim()
                  ? t('sport.minutes', { n: e.minutes.trim() })
                  : ''
                : [e.sets, e.rpe ? `RPE ${e.rpe}` : ''].filter(Boolean).join(' · ');
              const meta = [head, kcal != null ? `~${kcal} kcal` : ''].filter(Boolean).join(' · ');
              return (
                <Card key={`${e.name}-${k}`} style={{ marginBottom: 10, padding: 0 }}>
                  <View style={s.exWrap}>
                    <Pressable
                      onPress={() => setEditing(k)}
                      accessibilityRole="button"
                      accessibilityLabel={t('sport.editor.editExA11y', { name: exerciseName(e.name) })}
                      accessibilityHint={
                        miss.length
                          ? t('sport.editor.missingHint', { fields: missingText(miss) })
                          : meta || undefined
                      }
                      style={({ pressed }) => [s.exRow, { flex: 1 }, pressed && { opacity: 0.7 }]}
                    >
                      <Text style={s.order}>{k + 1}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={s.exName}>{exerciseName(e.name)}</Text>
                        {meta ? <Text style={s.exMeta}>{meta}</Text> : null}
                        {/* Renk tek başına bilgi taşımasın: işaret + "eksik" yazısı */}
                        {miss.length ? (
                          <Row style={{ marginTop: 5, alignItems: 'center' }}>
                            <Badge
                              text={`⚠ ${t('sport.editor.missingBadge', { fields: missingText(miss) })}`}
                              tone="bad"
                            />
                            <View style={{ flex: 1 }} />
                          </Row>
                        ) : null}
                      </View>
                    </Pressable>
                    <Pressable
                      onPress={() => openReplace(k)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={t('sportv2.edit.changeA11y', { name: exerciseName(e.name) })}
                    >
                      <Text style={s.link}>{t('sportv2.edit.change')}</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => removeExercise(k)}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={t('sportv2.edit.removeA11y', { name: exerciseName(e.name) })}
                      style={s.exRemove}
                    >
                      <Text style={s.removeX}>×</Text>
                    </Pressable>
                  </View>
                </Card>
              );
            })}
          </View>
        )}

        <Button title={t('sport.editor.addExercise')} onPress={openAdd} style={{ marginTop: 6 }} />

        <Text style={s.section}>{t('sport.editor.dayCardio')}</Text>
        <Card style={{ padding: 10 }}>
          <TextInput
            value={day.cardio ?? ''}
            onChangeText={(v) => patchDay({ cardio: v.trim() ? v : null })}
            placeholder={t('sport.editor.cardioPlaceholder')}
            returnKeyType="done"
            onSubmitEditing={Keyboard.dismiss}
            placeholderTextColor={colors.textFaint}
            style={s.cardioInput}
          />
        </Card>

        <Button
          title={t('sport.editor.deleteDay')}
          variant="danger"
          onPress={removeDay}
          style={{ marginTop: 20 }}
        />

        <Muted style={{ marginTop: 16, lineHeight: 19 }}>{t('sport.editor.footer')}</Muted>
      </KeyboardScroll>

      <ExercisePicker
        visible={pickerOpen}
        place={place}
        title={replaceAt != null ? t('sportv2.edit.pickReplace') : t('sportv2.edit.pickAdd')}
        onPick={onPickExercise}
        cautions={cautions}
        onClose={() => {
          setPickerOpen(false);
          setReplaceAt(null);
        }}
      />

      <ProgramSaveSheet
        visible={confirmFor != null}
        current={plan?.program}
        next={confirmFor ?? []}
        onCancel={() => setConfirmFor(null)}
        onConfirm={() => {
          const c = confirmFor;
          setConfirmFor(null);
          if (c) onSave(c);
        }}
      />

      {/* Hareket detayı */}
      <Modal visible={editing != null} animationType="slide" transparent onRequestClose={() => setEditing(null)}>
        <View style={s.modalBg}>
          <DismissBackdrop />
          <View style={[s.modalCard, { paddingBottom: pad }]}>
            <Text style={s.modalTitle}>{current ? exerciseName(current.name) : null}</Text>

            {editingCardio ? (
              /* Kardiyoda set/tekrar/RPE'nin karşılığı yok — süre sorulur */
              <Row style={{ marginTop: 14 }}>
                <Field
                  label={t('sport.editor.durationLabel')}
                  value={current?.minutes ?? ''}
                  keyboardType="number-pad"
                  onChangeText={(v) => editing != null && patchExercise(editing, { minutes: v })}
                  placeholder="20"
                  error={minutesError}
                  accessibilityLabel={t('sport.editor.durationA11y')}
                />
              </Row>
            ) : (
              <>
                <Row style={{ marginTop: 14 }}>
                  <Field
                    label={t('sport.editor.setLabel')}
                    value={parts.count}
                    keyboardType="number-pad"
                    onChangeText={(v) => editing != null && patchExercise(editing, { sets: joinSets(v, parts.reps) })}
                    placeholder="3"
                    error={setError}
                    accessibilityLabel={t('sport.editor.setA11y')}
                  />
                  <Field
                    label={t('sport.editor.repsLabel')}
                    value={parts.reps}
                    onChangeText={(v) => editing != null && patchExercise(editing, { sets: joinSets(parts.count, v) })}
                    placeholder="8–12"
                    error={repsError}
                    accessibilityLabel={t('sport.editor.repsA11y')}
                  />
                </Row>

                <View style={{ marginTop: 12 }}>
                  <Row>
                    <Field
                      label={t('sport.editor.rpeLabel')}
                      value={current?.rpe ?? ''}
                      onChangeText={(v) => editing != null && patchExercise(editing, { rpe: v })}
                      placeholder="7–8"
                      accessibilityLabel={t('sport.editor.rpeA11y')}
                      accessibilityHint={t('sport.editor.optionalA11y')}
                    />
                  </Row>
                  <Muted style={s.fieldHint}>{t('sport.editor.optional')}</Muted>
                </View>
              </>
            )}

            {/*
              Kalori zorunlu değil. Hesaplanan değer kutuya YAZILMAZ — yazılsaydı
              kullanıcı alanı boşaltamazdı; otomatik değer ipucu olarak görünür.
            */}
            <View style={{ marginTop: 12 }}>
              <Row>
                <Field
                  label={t('sport.editor.kcalLabel')}
                  value={current?.kcal ?? ''}
                  keyboardType="number-pad"
                  suffix="kcal"
                  onChangeText={(v) => editing != null && patchExercise(editing, { kcal: v })}
                  placeholder={
                    autoKcal != null ? t('sport.editor.kcalAutoPh', { n: autoKcal }) : t('sport.editor.auto')
                  }
                  accessibilityLabel={t('sport.editor.kcalA11y')}
                  accessibilityHint={kcalHint}
                />
              </Row>
              <Muted style={s.fieldHint}>{kcalHint}</Muted>
            </View>

            <Row style={{ marginTop: 18 }}>
              <Button
                title={t('sport.editor.removeExercise')}
                variant="danger"
                onPress={() => {
                  if (editing != null) removeExercise(editing);
                  setEditing(null);
                }}
                style={{ flex: 1 }}
              />
              <Button title={t('common.ok')} onPress={() => setEditing(null)} style={{ flex: 1 }} />
            </Row>
          </View>
        </View>
      </Modal>

      {/* Gün adı */}
      <Modal visible={rename} animationType="fade" transparent onRequestClose={() => setRename(false)}>
        <View style={s.modalBg}>
          <DismissBackdrop />
          <View style={[s.modalCard, { paddingBottom: pad }]}>
            <Text style={s.modalTitle}>{t('sport.editor.dayName')}</Text>
            {/* Row içinde: Field'in flex'i yatay çözülsün, yüksekliği çökmesin */}
            <Row style={{ marginTop: 14 }}>
              <Field
                value={nameText}
                onChangeText={setNameText}
                placeholder={t('sport.editor.dayNamePlaceholder')}
                autoFocus
              />
            </Row>
            <Row style={{ marginTop: 16 }}>
              <Button
                title={t('common.cancel')}
                variant="ghost"
                onPress={() => setRename(false)}
                style={{ flex: 1 }}
              />
              <Button
                title={t('common.save')}
                onPress={() => {
                  const name = nameText.trim();
                  if (name) patchDay({ day: `${index + 1}. ${name}` });
                  setRename(false);
                }}
                style={{ flex: 1 }}
              />
            </Row>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = themedStyles((colors) => ({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: colors.bgElevated,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  topAction: { color: colors.accent, fontSize: 15, fontWeight: '600', width: 56 },
  link: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  dayName: { color: colors.text, fontSize: 20, fontWeight: '800' },
  dayMeta: { color: colors.textFaint, fontSize: 12, marginTop: 2 },
  section: {
    color: colors.textDim,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 24,
    marginBottom: 8,
  },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13 },
  order: {
    width: 22,
    textAlign: 'center',
    color: colors.accent,
    fontSize: 13,
    fontWeight: '800',
  },
  exName: { color: colors.text, fontSize: 14.5, fontWeight: '700' },
  exMeta: { color: colors.textDim, fontSize: 12, marginTop: 2 },
  /** Kalori kutusunun altındaki açıklama — otomatik mi elle mi doldu. */
  fieldHint: { marginTop: 6, fontSize: 11.5, lineHeight: 16 },
  cardioInput: { color: colors.text, fontSize: 14, padding: 4, minHeight: 36 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  // Hareket satırı: ad alanı + "Değiştir" + "×"
  exWrap: { flexDirection: 'row', alignItems: 'center', paddingRight: 12 },
  exRemove: { paddingLeft: 10, paddingVertical: 4 },
  removeX: { color: colors.textDim, fontSize: 20, fontWeight: '600' },
  // Kaydet onayı: eski / yeni kutular ve hafta şeridi
  cmpRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  cmpBox: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 11,
    gap: 3,
  },
  cmpNew: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  cmpKick: { color: colors.textDim, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.6, marginTop: 4 },
  cmpName: { color: colors.text, fontSize: 14, fontWeight: '700' },
  cmpMeta: { fontSize: 12, lineHeight: 16 },
  mk: {
    alignSelf: 'flex-start',
    color: colors.text,
    fontSize: 11,
    fontWeight: '700',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.textFaint,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginTop: 2,
  },
  week: { flexDirection: 'row', gap: 4, marginTop: 8 },
  weekCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  weekCellOn: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  weekNum: { color: colors.textFaint, fontSize: 12, fontWeight: '700' },
  weekSub: { color: colors.textFaint, fontSize: 10.5, marginTop: 1 },
  weekNumOn: { color: colors.text },
}));

import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Alert } from '../alert';
import { ensureAiConsent } from '../aiConsent';
import { t } from '../i18n';
import { analyzeLab } from '../miniAnalyze';
import { useStore } from '../store';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { LabChange, LabFile, LabReview } from '../types';
import { Button, Muted, Row } from './ui';

/** Son kilo: hedef önerisini denetlemek için gerekiyor. */
function latestKg(weights: { date: string; kg: number }[]): number | undefined {
  let best: { date: string; kg: number } | undefined;
  for (const w of weights) if (!best || w.date > best.date) best = w;
  return best?.kg;
}

/**
 * Tahlil analizini başlatan ve sonucunu tutan kanca. Tahlil eklenir
 * eklenmez çağrılabilsin diye ekranın üst katmanında kullanılır.
 */
export function useLabReview() {
  const { settings, plan, weights, updateLabFile, updateSettings } = useStore();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  /**
   * Tahlil sağlık verisidir. Dosya yorum için sunucumuz üzerinden yapay zekâ
   * servisine gönderildiği için ilk seferde kullanıcıdan açık izin alınır;
   * izin verilmezse hiçbir şey gönderilmez.
   */
  const run = (entry: LabFile) => {
    void (async () => {
      const ok = await ensureAiConsent(settings.aiConsent || settings.labAiConsent, () =>
        updateSettings({ aiConsent: true })
      );
      if (ok) await send(entry);
    })();
  };

  const send = async (entry: LabFile) => {
    setBusyId(entry.id);
    setErrors((e) => ({ ...e, [entry.id]: '' }));
    try {
      const review = await analyzeLab(entry, { settings, plan, weightKg: latestKg(weights) });
      updateLabFile(entry.id, { review });
    } catch (e: any) {
      setErrors((prev) => ({ ...prev, [entry.id]: e?.message ?? t('common.error') }));
    } finally {
      setBusyId(null);
    }
  };

  return { run, busyId, errors };
}

export type LabReviewState = ReturnType<typeof useLabReview>;

const STATUS_TONE: Record<string, 'bad' | 'warn' | 'good' | 'textFaint'> = {
  low: 'warn',
  high: 'bad',
  normal: 'good',
  unknown: 'textFaint',
};

/**
 * "Mini yorumu" — bir tahlil dosyasının altında görünür.
 *
 * Mini'nin önerdiği değişiklikler (su hedefi, kalori/makro hedefi, not)
 * kendiliğinden uygulanmaz: her biri için kullanıcıya önce önerinin ne
 * değiştireceği gösterilir, onay alınırsa uygulanır. Kararlar kayıtta tutulur
 * ki aynı öneri her açılışta yeniden sorulmasın.
 */
export default function LabReviewCard({
  entry,
  state,
  available,
}: {
  entry: LabFile;
  state: LabReviewState;
  /** Dosya bu cihazda var mı — yoksa Mini'ye gönderilemez. */
  available: boolean;
}) {
  const { settings, plan, setPlan, updateSettings, addLabNote, updateLabFile } = useStore();
  const review = entry.review;
  const busy = state.busyId === entry.id;
  const error = state.errors[entry.id];

  const setChangeState = (index: number, next: LabChange['state']) => {
    if (!review) return;
    const changes = review.changes.map((c, i) => (i === index ? { ...c, state: next } : c)) as LabChange[];
    updateLabFile(entry.id, { review: { ...review, changes } });
  };

  /** Önerinin neyi neye çevireceği — onay penceresinde gösterilir. */
  const describe = (c: LabChange): string => {
    if (c.kind === 'water_goal') {
      return t('labReview.changeWater', { from: settings.waterGoalMl, to: c.ml });
    }
    if (c.kind === 'targets') {
      const cur = plan?.targets;
      const line = (x: { kcal: number; protein: number; carbs: number; fat: number }) =>
        t('labReview.targetsLine', { kcal: x.kcal, p: x.protein, c: x.carbs, f: x.fat });
      return t('labReview.changeTargets', { from: cur ? line(cur) : '—', to: line(c) });
    }
    return t('labReview.changeNote', { title: c.title });
  };

  const apply = (c: LabChange, index: number) => {
    if (c.kind === 'water_goal') {
      updateSettings({ waterGoalMl: c.ml });
    } else if (c.kind === 'targets') {
      if (!plan) {
        Alert.alert(t('labReview.noPlanTitle'), t('labReview.noPlan'));
        return;
      }
      setPlan({
        ...plan,
        targets: { ...plan.targets, kcal: c.kcal, protein: c.protein, carbs: c.carbs, fat: c.fat },
      });
    } else {
      addLabNote(c.title, c.text);
    }
    setChangeState(index, 'applied');
  };

  const ask = (c: LabChange, index: number) => {
    Alert.alert(t('labReview.confirmTitle'), `${describe(c)}\n\n${c.reason}`, [
      { text: t('labReview.decline'), style: 'cancel', onPress: () => setChangeState(index, 'declined') },
      { text: t('common.apply'), onPress: () => apply(c, index) },
    ]);
  };

  const visibleChanges = useMemo(
    () => (review?.changes ?? []).map((c, i) => ({ c, i })).filter(({ c }) => c.state !== 'blocked'),
    [review]
  );
  const blocked = (review?.changes ?? []).some((c) => c.state === 'blocked');

  if (!review) {
    return (
      <View style={s.box}>
        <Text style={s.title}>{t('labReview.title')}</Text>
        {busy ? (
          <Row style={{ alignItems: 'center', marginTop: 6 }}>
            <ActivityIndicator color={colors.accent} />
            <Muted style={{ marginLeft: 10 }}>{t('labReview.reading')}</Muted>
          </Row>
        ) : (
          <>
            <Muted style={{ marginTop: 4, lineHeight: 18 }}>
              {available ? t('labReview.empty') : t('labReview.notHere')}
            </Muted>
            {error ? <Text style={s.error}>{error}</Text> : null}
            {available ? (
              <Button
                title={error ? t('common.retry') : t('labReview.ask')}
                variant="soft"
                onPress={() => state.run(entry)}
                style={{ marginTop: 10 }}
              />
            ) : null}
          </>
        )}
      </View>
    );
  }

  return (
    <View style={s.box}>
      <Text style={s.title}>{t('labReview.title')}</Text>
      <Text style={s.comment}>{review.comment || t('labReview.noComment')}</Text>

      {review.findings.length ? (
        <View style={s.findings}>
          {review.findings.map((f, k) => (
            <View key={k} style={s.finding}>
              <Text style={s.findingName} numberOfLines={1}>
                {f.name}
              </Text>
              <Text style={s.findingValue}>{f.value}</Text>
              <Text style={[s.findingStatus, { color: colors[STATUS_TONE[f.status] ?? 'textFaint'] }]}>
                {t(`labReview.status.${f.status}`)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {review.seeDoctor ? (
        <View style={s.warn} accessibilityRole="alert">
          <Text style={s.warnText}>{t('labReview.seeDoctor')}</Text>
        </View>
      ) : null}

      {visibleChanges.length ? (
        <View style={{ marginTop: 12 }}>
          <Text style={s.sub}>{t('labReview.suggestions')}</Text>
          {visibleChanges.map(({ c, i }) => (
            <View key={i} style={s.change}>
              <Text style={s.changeWhat}>{describe(c)}</Text>
              <Text style={s.changeWhy}>{c.reason}</Text>
              {c.state === 'pending' ? (
                <Row style={{ marginTop: 8 }}>
                  <Button
                    title={t('labReview.decline')}
                    variant="ghost"
                    onPress={() => setChangeState(i, 'declined')}
                    style={{ flex: 1 }}
                  />
                  <Button title={t('labReview.review')} onPress={() => ask(c, i)} style={{ flex: 1.3 }} />
                </Row>
              ) : (
                <Text style={[s.changeState, c.state === 'applied' && { color: colors.good }]}>
                  {c.state === 'applied' ? t('labReview.applied') : t('labReview.declined')}
                </Text>
              )}
            </View>
          ))}
        </View>
      ) : (
        <Muted style={{ marginTop: 10 }}>{t('labReview.noChanges')}</Muted>
      )}

      {blocked ? <Muted style={s.small}>{t('labReview.blocked')}</Muted> : null}

      <Muted style={s.small}>{t('labReview.disclaimer')}</Muted>

      {available ? (
        <Button
          title={busy ? t('labReview.reading') : t('labReview.again')}
          variant="ghost"
          disabled={busy}
          onPress={() => state.run(entry)}
          style={{ marginTop: 10 }}
        />
      ) : null}
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

/** Kayıtta yorum var mı ve bekleyen öneri kaldı mı — liste rozetleri için. */
export function pendingChanges(review?: LabReview): number {
  return (review?.changes ?? []).filter((c) => c.state === 'pending').length;
}

const s = themedStyles((colors) => ({
  box: {
    marginTop: 8,
    marginHorizontal: 12,
    marginBottom: 6,
    padding: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.accentDeep,
    backgroundColor: colors.cardAlt,
  },
  title: { color: colors.accent, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  comment: { color: colors.text, fontSize: 13.5, lineHeight: 20, marginTop: 6 },
  findings: { marginTop: 10, gap: 4 },
  finding: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  findingName: { flex: 1, color: colors.textDim, fontSize: 12.5 },
  findingValue: { color: colors.text, fontSize: 12.5, fontWeight: '700' },
  findingStatus: { fontSize: 11.5, fontWeight: '700', minWidth: 56, textAlign: 'right' },
  warn: {
    marginTop: 10,
    padding: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.warn,
  },
  warnText: { color: colors.text, fontSize: 12.5, lineHeight: 18 },
  sub: { color: colors.textDim, fontSize: 11, fontWeight: '800', letterSpacing: 0.5, marginBottom: 6 },
  change: {
    padding: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    marginBottom: 8,
  },
  changeWhat: { color: colors.text, fontSize: 13, fontWeight: '700', lineHeight: 18 },
  changeWhy: { color: colors.textDim, fontSize: 12.5, lineHeight: 18, marginTop: 4 },
  changeState: { color: colors.textFaint, fontSize: 12, fontWeight: '700', marginTop: 8 },
  small: { marginTop: 10, fontSize: 11.5, lineHeight: 16, color: colors.textFaint },
  error: { color: colors.bad, fontSize: 12.5, marginTop: 8, lineHeight: 18 },
}));

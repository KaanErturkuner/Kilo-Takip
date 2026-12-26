import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Alert } from '../alert';
import BackLink from '../components/BackLink';
import MarqueeText from '../components/MarqueeText';
import Screen from '../components/Screen';
import {
  Button,
  Field,
  Mosaic,
  MosaicTile,
  Muted,
  SectionTitle,
  TileAction,
  TileHint,
  TileLabel,
  TileSpan,
  TileValue,
} from '../components/ui';
import { t } from '../i18n';
import { MEASURE_SITES } from '../plan';
import { siteHow, siteLabel } from '../reportBuild';
import { useStore } from '../store';
import { colors, themedStyles } from '../themeContext';
import { formatLong, parseNum, signed, todayKey } from '../utils';

/**
 * Bölge kutucuklarının genişlik sırası. Satırdan satıra değiştiği için
 * ızgara tek sütun gibi okunmuyor; toplam yüzde 100'ü geçmediğinden
 * kutucuklar ikili akıyor.
 */
const SPANS: TileSpan[] = ['wide', 'narrow', 'narrow', 'wide'];

/**
 * Ölçüler. Eskiden ölçü girmek iki adımdı: "Bugünün ölçüsünü gir"
 * düğmesine basılır, sonra form açılırdı; son değerler de ayrı bir
 * kartta durduğu için yeni değeri yazarken eskisi görünmezdi.
 *
 * Artık tek adım: her bölge kendi kutucuğunda son değerini ve ilk
 * ölçüme göre farkını gösterir, bugünün değeri de aynı kutucuğa
 * yazılır. Alttaki tek "Kaydet" hepsini birlikte kaydeder.
 */
/** Bel / boy oranı. Boy profilden alınır; geçersizse oran hesaplanmaz. */
function waistRatio(waistCm: number, heightCm: number | undefined): string {
  return heightCm && heightCm > 100 ? (waistCm / heightCm).toFixed(2) : '—';
}

export default function MeasureScreen({ back }: { back: () => void }) {
  const { measures, upsertMeasure, removeMeasure, settings } = useStore();
  const [vals, setVals] = useState<Record<string, string>>({});
  const first = measures[0];
  const last = measures[measures.length - 1];

  /** Bugün için doldurulmuş, sayıya çevrilebilen alan sayısı. */
  const filled = MEASURE_SITES.filter((s) => parseNum(vals[s.key] ?? '') != null).length;

  const saveEntry = () => {
    const values: Record<string, number> = {};
    for (const s of MEASURE_SITES) {
      const n = parseNum(vals[s.key] ?? '');
      if (n != null) values[s.key] = n;
    }
    if (!Object.keys(values).length) return;
    upsertMeasure({ date: todayKey(), values });
    setVals({});
  };

  const confirmDelete = (date: string) =>
    Alert.alert(t('body.deleteMeasureTitle'), formatLong(date), [
      { text: t('common.cancel') },
      { text: t('common.delete'), style: 'destructive', onPress: () => removeMeasure(date) },
    ]);

  const waist = last?.values['belgobekhizasi'];

  return (
    <Screen
      doneBar
      title={t('body.measure.title')}
      subtitle={
        last
          ? t('body.measure.lastSub', { date: formatLong(last.date) })
          : t('body.measure.noneSub')
      }
      right={<BackLink onPress={back} label={t('body.hub.title')} />}
    >
      <Mosaic style={{ marginTop: 10 }}>
        <MosaicTile span="wide" tone="accent">
          <TileLabel>{t('body.measure.today')}</TileLabel>
          <TileValue unit={t('body.measure.unitFilled')}>{filled}</TileValue>
          <TileHint>{t('body.measure.todayHint')}</TileHint>
        </MosaicTile>
        <MosaicTile span="narrow" tone="quiet">
          <TileLabel>{t('body.savedMeasures')}</TileLabel>
          <TileValue unit={t('body.measure.unitTimes')}>{measures.length}</TileValue>
          <TileHint>{last ? formatLong(last.date) : t('body.notYet')}</TileHint>
        </MosaicTile>

        {waist != null ? (
          <MosaicTile span="full" tone="quiet">
            <TileLabel>{t('body.measure.waistHeight')}</TileLabel>
            <TileValue>{waistRatio(waist, settings.heightCm)}</TileValue>
            <TileHint>{t('body.measure.waistTarget')}</TileHint>
          </MosaicTile>
        ) : null}

        <MosaicTile span="full" tone="quiet">
          <TileLabel>{t('body.measure.how')}</TileLabel>
          {/* plan.ts MEASURE_HOW metninin çevirisi */}
          <Muted>{t('body.measure.howText')}</Muted>
          <TileHint>{t('body.measure.howHint')}</TileHint>
        </MosaicTile>
      </Mosaic>

      {/* Bölgeler — son değer, ilk ölçüme göre fark ve bugünün girişi bir arada */}
      <SectionTitle>
        {t('body.measure.sites')} {measures.length > 1 ? t('body.measure.firstLast') : ''}
      </SectionTitle>
      <Mosaic>
        {MEASURE_SITES.map((site, i) => {
          const a = first?.values[site.key];
          const b = last?.values[site.key];
          const diff = a != null && b != null && measures.length > 1 ? b - a : undefined;
          return (
            <MosaicTile key={site.key} span={SPANS[i % SPANS.length]} style={s.siteTile}>
              <TileLabel>{siteLabel(site)}</TileLabel>
              <View style={s.valRow}>
                <Text style={s.val}>{b != null ? b : '—'}</Text>
                {diff != null ? (
                  <Text style={[s.diff, { color: diff <= 0 ? colors.good : colors.warn }]}>
                    {signed(diff)}
                  </Text>
                ) : null}
              </View>
              <Field
                keyboardType="decimal-pad"
                value={vals[site.key] ?? ''}
                onChangeText={(text) => setVals((v) => ({ ...v, [site.key]: text }))}
                placeholder={t('body.measure.todayPh')}
                accessibilityLabel={t('body.measure.todayA11y', { site: siteLabel(site) })}
              />
              <MarqueeText style={s.how}>{siteHow(site)}</MarqueeText>
            </MosaicTile>
          );
        })}
      </Mosaic>

      <Button
        title={filled > 0 ? t('body.measure.saveN', { n: filled }) : t('common.save')}
        onPress={saveEntry}
        disabled={filled === 0}
        style={{ marginTop: 14 }}
      />
      <Muted style={{ marginTop: 8, textAlign: 'center' }}>{t('body.measure.onlyFilled')}</Muted>

      {measures.length > 0 && (
        <>
        <SectionTitle>{t('body.measure.history')}</SectionTitle>
        <Mosaic>
          {[...measures].reverse().map((m, i) => (
            <MosaicTile key={m.date} span={i % 3 === 0 ? 'full' : 'half'}>
              <TileLabel>{formatLong(m.date)}</TileLabel>
              <TileHint>
                {MEASURE_SITES.filter((x) => m.values[x.key] != null)
                  .map((x) => `${siteLabel(x)}: ${m.values[x.key]}`)
                  .join(' · ')}
              </TileHint>
              <TileAction
                title={t('common.delete')}
                tone="quiet"
                onPress={() => confirmDelete(m.date)}
                accessibilityLabel={t('body.deleteMeasureA11y', { date: formatLong(m.date) })}
                style={{ alignSelf: 'flex-start', marginTop: 2 }}
              />
            </MosaicTile>
          ))}
        </Mosaic>
        </>
      )}
    </Screen>
  );
}

const s = themedStyles((colors) => ({
  siteTile: { gap: 7 },
  valRow: { flexDirection: 'row', alignItems: 'baseline', gap: 7 },
  val: { color: colors.text, fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  diff: { fontSize: 12.5, fontWeight: '800' },
  how: { color: colors.textFaint, fontSize: 11, lineHeight: 15 },
}));

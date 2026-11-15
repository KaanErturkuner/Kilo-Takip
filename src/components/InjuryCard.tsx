import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Caution } from '../exercises';
import { t } from '../i18n';
import { analyzeInjury } from '../miniAnalyze';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { Button, Chip, Field, Muted, Row } from './ui';

/** Programda korunacak bölgeler — sıra ekranda görünen sıradır. */
export const INJURY_REGIONS: Caution[] = ['knee', 'lowBack', 'shoulder', 'elbow', 'wrist'];

export type InjuryValue = {
  /** Kullanıcının kendi cümleleri. */
  text: string;
  /** Programda korunacak bölgeler — Mini önerir, kullanıcı düzeltebilir. */
  cautions: Caution[];
  /** Mini'nin kısa özeti. */
  summary: string;
  /** Mini'nin en son incelediği metin — metin değişince yeniden sorulur. */
  analyzedText: string;
  seeDoctor: boolean;
};

export function emptyInjury(init?: Partial<InjuryValue>): InjuryValue {
  return {
    text: init?.text ?? '',
    cautions: init?.cautions ?? [],
    summary: init?.summary ?? '',
    analyzedText: init?.analyzedText ?? init?.text ?? '',
    seeDoctor: init?.seeDoctor ?? false,
  };
}

/** Metin yazılmış ama Mini henüz bakmamış mı. */
export function injuryNeedsReview(v: InjuryValue): boolean {
  return v.text.trim().length > 0 && v.text.trim() !== v.analyzedText.trim();
}

/**
 * Sakatlık sorusunun durumu ve Mini'ye sorma işi. Ekran bunu kullanarak
 * "Devam"a basıldığında incelenmemiş metni otomatik olarak Mini'ye gönderir.
 */
export function useInjury(initial: InjuryValue) {
  const [value, setValue] = useState<InjuryValue>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const review = useCallback(async (): Promise<boolean> => {
    const text = value.text.trim();
    if (!text) return true;
    setBusy(true);
    setError(null);
    try {
      const r = await analyzeInjury(text);
      setValue((v) => ({
        ...v,
        // Kullanıcının elle seçtikleri korunur; Mini'nin bulduklarıyla birleşir.
        cautions: Array.from(new Set([...v.cautions, ...r.cautions])),
        summary: r.unclear ? t('injury.unclear') : r.summary,
        analyzedText: text,
        seeDoctor: r.seeDoctor,
      }));
      return true;
    } catch (e: any) {
      setError(e?.message ?? t('common.error'));
      // İnceleme yapılamadı: kullanıcı bölgeleri elle seçerek devam edebilir.
      setValue((v) => ({ ...v, analyzedText: text }));
      return false;
    } finally {
      setBusy(false);
    }
  }, [value.text]);

  return { value, setValue, busy, error, review };
}

export type InjuryState = ReturnType<typeof useInjury>;

/**
 * Sakatlık / ağrı kartı. Kullanıcı durumunu kendi cümleleriyle yazar, Mini
 * okuyup programda korunacak bölgeleri önerir. Bölgeler her zaman elle de
 * seçilebilir: Mini'ye ulaşılamasa bile güvenlik filtresi devre dışı kalmaz.
 *
 * Uygulama teşhis koymaz ve tedavi önermez (knowledge/antrenman.md §7):
 * işaretlenen bölge yalnızca hareket seçimini daraltır.
 */
export default function InjuryCard({ state }: { state: InjuryState }) {
  const { value, setValue, busy, error, review } = state;
  const pending = injuryNeedsReview(value);

  const toggle = (c: Caution) =>
    setValue((v) => ({
      ...v,
      cautions: v.cautions.includes(c) ? v.cautions.filter((x) => x !== c) : [...v.cautions, c],
    }));

  return (
    <View>
      <Field
        label={t('injury.label')}
        value={value.text}
        onChangeText={(text) => setValue((v) => ({ ...v, text }))}
        placeholder={t('injury.placeholder')}
        multiline
        textAlignVertical="top"
        style={{ minHeight: 76 }}
        accessibilityLabel={t('injury.label')}
      />
      <Muted style={s.hint}>{t('injury.hint')}</Muted>

      {value.text.trim() ? (
        <Row style={{ marginTop: 10, alignItems: 'center' }}>
          <Button
            title={busy ? t('injury.reviewing') : pending ? t('injury.review') : t('injury.reviewAgain')}
            variant="soft"
            onPress={review}
            disabled={busy}
            style={{ flex: 1 }}
          />
          {busy ? <ActivityIndicator color={colors.accent} style={{ marginLeft: 10 }} /> : null}
        </Row>
      ) : null}

      {value.summary && !pending ? (
        <View style={s.mini} accessibilityRole="summary">
          <Text style={s.miniTitle}>{t('injury.miniSays')}</Text>
          <Text style={s.miniText}>{value.summary}</Text>
        </View>
      ) : null}

      {value.seeDoctor && !pending ? (
        <View style={s.warn} accessibilityRole="alert">
          <Text style={s.warnText}>{t('injury.seeDoctor')}</Text>
        </View>
      ) : null}

      {error ? (
        <Text style={s.error} accessibilityRole="alert">
          {error} {t('injury.pickManually')}
        </Text>
      ) : null}

      <Text style={s.label}>{t('injury.regions')}</Text>
      <Row style={{ flexWrap: 'wrap' }}>
        {INJURY_REGIONS.map((c) => (
          <Chip
            key={c}
            label={t(`injury.region.${c}`)}
            active={value.cautions.includes(c)}
            onPress={() => toggle(c)}
          />
        ))}
      </Row>
      <Muted style={s.hint}>
        {value.cautions.length
          ? t('injury.protected', {
              list: value.cautions.map((c) => t(`injury.region.${c}`)).join(', '),
            })
          : t('injury.none')}
      </Muted>
    </View>
  );
}

const s = themedStyles((colors) => ({
  hint: { marginTop: 6, fontSize: 12, lineHeight: 17, color: colors.textFaint },
  label: {
    color: colors.textDim,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginTop: 14,
    marginBottom: 8,
  },
  mini: {
    marginTop: 12,
    padding: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.accentDeep,
    backgroundColor: colors.cardAlt,
  },
  miniTitle: { color: colors.accent, fontSize: 11, fontWeight: '800', letterSpacing: 0.5, marginBottom: 4 },
  miniText: { color: colors.text, fontSize: 13.5, lineHeight: 19 },
  warn: {
    marginTop: 10,
    padding: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.warn,
    backgroundColor: colors.cardAlt,
  },
  warnText: { color: colors.text, fontSize: 12.5, lineHeight: 18 },
  error: { color: colors.bad, fontSize: 12.5, marginTop: 10, lineHeight: 18 },
}));

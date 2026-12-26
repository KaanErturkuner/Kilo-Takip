import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, Text, View } from 'react-native';
import { Alert } from '../alert';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { getLang, getLocale, t } from '../i18n';
import { Badge, Button, Chip, Muted, Row } from './ui';

/** Çip üstündeki kısa tarih. Türkçede eski "gg/aa/yyyy" biçimi aynen kalır. */
function chipDate(key: string): string {
  const [y, m, d] = key.split('-');
  if (getLang() === 'tr') return `${d}/${m}/${y}`;
  try {
    return new Intl.DateTimeFormat(getLocale(), {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(Number(y), Number(m) - 1, Number(d)));
  } catch {
    return `${d}/${m}/${y}`;
  }
}

/**
 * Rapor aralığı seçme penceresi. Yalnızca veri olan günler listelenir,
 * böylece boş bir aralık seçilemez. Antrenman ve ölçü raporları aynı
 * pencereyi kullanıyor.
 */
export default function ReportRange({
  visible,
  dates,
  title,
  note,
  countLabel,
  onClose,
  onGenerate,
}: {
  visible: boolean;
  /** Veri bulunan günler, artan sırada. */
  dates: string[];
  title?: string;
  /** Raporun ne içerdiğini anlatan açıklama. */
  note?: string;
  /** Seçilen aralıktaki kayıt sayısını yazan metin üretir. */
  countLabel?: (from: string, to: string) => string;
  onClose: () => void;
  onGenerate: (from: string, to: string) => Promise<void>;
}) {
  const insets = useSafeAreaInsets();
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setFrom(dates[0] ?? null);
    setTo(dates[dates.length - 1] ?? null);
  }, [visible, dates]);

  const run = async () => {
    if (!from || !to) return;
    if (to < from) {
      Alert.alert(t('home.range.badTitle'), t('home.range.badBody'));
      return;
    }
    setBusy(true);
    try {
      await onGenerate(from, to);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.bg}>
        <View style={[s.card, { paddingBottom: insets.bottom + 18 }]}>
          <Text style={s.title}>{title ?? t('home.range.title')}</Text>
          <Muted>{t('home.range.onlyData')}</Muted>

          <Text style={s.label}>{t('home.range.from')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}>
            <Row style={{ alignItems: 'center' }}>
              {dates.map((d) => (
                <Chip key={d} label={chipDate(d)} active={from === d} onPress={() => setFrom(d)} />
              ))}
            </Row>
          </ScrollView>

          <Text style={s.label}>{t('home.range.to')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}>
            <Row style={{ alignItems: 'center' }}>
              {dates.map((d) => (
                <Chip key={d} label={chipDate(d)} active={to === d} onPress={() => setTo(d)} />
              ))}
            </Row>
          </ScrollView>

          {from && to && (
            <View style={s.preview}>
              {countLabel ? <Badge text={countLabel(from, to)} tone="good" /> : null}
              {note ? <Muted style={{ marginTop: 8 }}>{note}</Muted> : null}
            </View>
          )}

          <Row style={{ marginTop: 18 }}>
            <Button title={t('common.cancel')} variant="ghost" onPress={onClose} style={{ flex: 1 }} />
            <Button
              title={busy ? t('home.range.preparing') : t('home.range.excel')}
              onPress={run}
              disabled={busy || !from || !to}
              style={{ flex: 1.2 }}
            />
          </Row>
          {busy && <ActivityIndicator color={colors.accent} style={{ marginTop: 12 }} />}
        </View>
      </View>
    </Modal>
  );
}

const s = themedStyles((colors) => ({
  bg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  card: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    maxHeight: '88%',
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  title: { color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 6 },
  label: {
    color: colors.textDim,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 18,
    marginBottom: 8,
  },
  preview: {
    marginTop: 18,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    alignItems: 'flex-start',
  },
}));

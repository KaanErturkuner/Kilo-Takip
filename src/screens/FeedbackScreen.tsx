import React, { useRef, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import BackLink from '../components/BackLink';
import Screen from '../components/Screen';
import { Button, Card, Chip, Field, Muted } from '../components/ui';
import { FEEDBACK_KINDS, FeedbackKind, MAX_SHOTS, MAX_TEXT, pickShots, sendFeedback, Shot } from '../feedback';
import { t } from '../i18n';
import { themedStyles } from '../themeContext';

/** İstek ve hata kutusu: tür, metin ve en çok üç ekran görüntüsü. */
export default function FeedbackScreen({ back, backLabel }: { back: () => void; backLabel?: string }) {
  const [kind, setKind] = useState<FeedbackKind>('request');
  const [text, setText] = useState('');
  const [shots, setShots] = useState<Shot[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  /** Hızlı çift dokunuşta ikinci gönderimi engeller. */
  const sending = useRef(false);

  const add = async () => {
    setError(null);
    try {
      const picked = await pickShots(MAX_SHOTS - shots.length);
      setShots((cur) => [...cur, ...picked].slice(0, MAX_SHOTS));
    } catch (e) {
      setError(e instanceof Error ? e.message : t('rev.fb.failed'));
    }
  };

  const send = async () => {
    if (sending.current || !text.trim()) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      await sendFeedback(kind, text, shots);
      setText('');
      setShots([]);
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('rev.fb.failed'));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen title={t('rev.fb.title')} subtitle={t('rev.fb.subtitle')} right={<BackLink onPress={back} label={backLabel} />} doneBar>
      <Card style={s.card}>
        {sent ? (
          <>
            <Text style={s.sent}>{t('rev.fb.sent')}</Text>
            <Muted>{t('rev.fb.sentHint')}</Muted>
            <Button title={t('rev.fb.another')} variant="soft" onPress={() => setSent(false)} />
          </>
        ) : (
          <>
            <View style={s.chips}>
              {FEEDBACK_KINDS.map((k) => (
                <Chip key={k} label={t(`rev.fb.kind.${k}`)} active={kind === k} onPress={() => setKind(k)} />
              ))}
            </View>
            <Field
              label={t('rev.fb.text')}
              placeholder={t(`rev.fb.ph.${kind}`)}
              value={text}
              onChangeText={setText}
              maxLength={MAX_TEXT}
              editable={!busy}
              multiline
              textAlignVertical="top"
              style={s.input}
            />
            {shots.length ? (
              <View style={s.chips}>
                {shots.map((x, i) => (
                  <Pressable
                    key={i}
                    onPress={() => setShots((cur) => cur.filter((y) => y !== x))}
                    disabled={busy}
                    accessibilityRole="button"
                    accessibilityLabel={t('rev.fb.removeShot', { n: i + 1 })}
                  >
                    <Image source={{ uri: `data:${x.mime};base64,${x.base64}` }} style={s.shot} />
                    <View style={s.remove}>
                      <Text style={s.removeText}>✕</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : null}
            {shots.length < MAX_SHOTS ? (
              <Button title={t('rev.fb.addShot')} variant="soft" onPress={add} disabled={busy} />
            ) : null}
            {error ? <Text style={s.error}>{error}</Text> : null}
            <Button title={t(busy ? 'rev.fb.sending' : 'rev.fb.send')} onPress={send} disabled={busy || !text.trim()} />
            <Muted>{t('rev.fb.privacy')}</Muted>
          </>
        )}
      </Card>
    </Screen>
  );
}

const s = themedStyles((colors) => ({
  card: { marginTop: 14, gap: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  input: { minHeight: 130 },
  shot: { width: 84, height: 120, borderRadius: 12, backgroundColor: colors.cardAlt },
  remove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  removeText: { color: colors.text, fontSize: 12, fontWeight: '800' },
  error: { color: colors.bad, fontSize: 13, fontWeight: '600' },
  sent: { color: colors.good, fontSize: 18, fontWeight: '800' },
}));

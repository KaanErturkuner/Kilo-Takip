import React, { useState } from 'react';
import { ActivityIndicator, Modal, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { confirmPhrase, deleteAccount, phraseMatches } from '../account';
import { t } from '../i18n';
import { useKeyboardPad } from '../keyboard';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { Button, DismissBackdrop, Field, Muted, Row } from './ui';

/**
 * Hesap silme penceresi. İki kilit var:
 *   1. Onay cümlesi, uygulamanın dilinde harfi harfine yazılmalı.
 *   2. Şifre girilmeli; sunucu şifreyi yeniden doğrulamadan silmez.
 * İkisi de tamam olmadan "Hesabımı sil" düğmesi çalışmaz.
 */
export default function DeleteAccountSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const pad = useKeyboardPad(insets.bottom + 18);
  const [phrase, setPhrase] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const required = confirmPhrase();
  const ok = phraseMatches(phrase) && password.length > 0;
  const typedWrong = phrase.trim().length > 0 && !phraseMatches(phrase);

  const close = () => {
    if (busy) return;
    setPhrase('');
    setPassword('');
    setError(null);
    onClose();
  };

  const submit = async () => {
    if (!ok || busy) return;
    setBusy(true);
    setError(null);
    const err = await deleteAccount(password);
    setBusy(false);
    // Başarılıysa oturum kapanır ve uygulama giriş ekranına döner; bu pencere de söner.
    if (err) setError(err);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={close}>
      <View style={s.bg}>
        <DismissBackdrop />
        <View style={[s.card, { paddingBottom: pad }]}>
          <Text style={s.title}>{t('account.deleteTitle')}</Text>
          <Muted style={{ marginTop: 6, lineHeight: 19 }}>{t('account.deleteBody')}</Muted>

          <Text style={s.label}>{t('account.typeThis')}</Text>
          {/* Yazılması gereken cümle — seçilebilir değil, gözle okunup yazılsın diye */}
          <View style={s.phraseBox}>
            <Text style={s.phrase} selectable={false}>
              {required}
            </Text>
          </View>

          <View style={{ marginTop: 12 }}>
            <Field
              value={phrase}
              onChangeText={setPhrase}
              placeholder={required}
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              accessibilityLabel={t('account.typeThis')}
              error={typedWrong ? t('account.phraseMismatch') : null}
            />
          </View>
          <View style={{ marginTop: 12 }}>
            <Field
              label={t('account.password')}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="password"
              autoComplete="current-password"
              onSubmitEditing={submit}
            />
          </View>

          {error ? (
            <Text style={s.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <Row style={{ marginTop: 18, alignItems: 'center' }}>
            <Button title={t('common.cancel')} variant="ghost" onPress={close} disabled={busy} style={{ flex: 1 }} />
            <Button
              title={busy ? t('account.deleting') : t('account.deleteButton')}
              variant="danger"
              onPress={submit}
              disabled={!ok || busy}
              style={{ flex: 1.3 }}
            />
          </Row>
          {busy ? <ActivityIndicator color={colors.bad} style={{ marginTop: 12 }} /> : null}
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
    maxHeight: '92%',
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  title: { color: colors.bad, fontSize: 18, fontWeight: '800' },
  label: {
    color: colors.textDim,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginTop: 16,
    marginBottom: 8,
  },
  phraseBox: {
    padding: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.bad,
    backgroundColor: colors.bgElevated,
  },
  phrase: { color: colors.text, fontSize: 15, fontWeight: '700' },
  error: { color: colors.bad, fontSize: 13, fontWeight: '600', marginTop: 12, lineHeight: 19 },
}));

import React, { useState } from 'react';
import { Keyboard, Text } from 'react-native';
import { Alert } from '../alert';
import { useAuth } from '../auth';
import Screen from '../components/Screen';
import { Button, Card, Field, Muted } from '../components/ui';
import { t } from '../i18n';
import { themedStyles } from '../themeContext';

/** E-postadaki sıfırlama bağlantısıyla gelen kişinin yeni şifresini belirlediği ekran. */
export default function NewPasswordScreen() {
  const { setNewPassword } = useAuth();
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    Keyboard.dismiss();
    if (password.length < 6) return setError(t('app.auth.passwordShort'));
    if (password !== again) return setError(t('rev.reset.mismatch'));
    setError(null);
    setBusy(true);
    const err = await setNewPassword(password);
    setBusy(false);
    if (err) setError(err);
    else Alert.alert(t('rev.reset.done'), t('rev.reset.doneBody'));
  };

  return (
    <Screen title={t('rev.reset.title')}>
      <Card style={{ marginTop: 12, gap: 12 }}>
        <Muted>{t('rev.reset.body')}</Muted>
        <Field
          label={t('rev.reset.new')}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          textContentType="newPassword"
        />
        <Field
          label={t('rev.reset.again')}
          value={again}
          onChangeText={setAgain}
          secureTextEntry
          autoCapitalize="none"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        {error ? <Text style={s.error}>{error}</Text> : null}
        <Button title={busy ? t('app.login.wait') : t('rev.reset.save')} onPress={submit} disabled={busy} />
      </Card>
    </Screen>
  );
}

const s = themedStyles((colors) => ({
  error: { color: colors.bad, fontSize: 13, fontWeight: '600', lineHeight: 19 },
}));

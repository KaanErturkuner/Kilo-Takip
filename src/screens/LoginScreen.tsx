import React, { useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, Text, View } from 'react-native';
import { Alert } from '../alert';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import KeyboardScroll from '../components/KeyboardScroll';
import { Button, Card, Field, Muted, Row } from '../components/ui';
import { useAuth } from '../auth';
import { authLink } from '../supabase';
import { t } from '../i18n';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';

/** K harfi sabit; çizgi rengi kullanıcının seçtiği temanın gradyanı. */
function Logo({ size = 64 }: { size?: number }) {
  const stops = colors.gradient;
  return (
    <View style={[s.logo, { width: size + 24, height: size + 24, borderRadius: (size + 24) / 4 }]}>
      <Svg width={size} height={size} viewBox="0 0 120 120">
        <Defs>
          <LinearGradient id="logoK" x1="0" y1="0" x2="1" y2="1">
            {stops.map((c, i) => (
              <Stop
                key={i}
                offset={stops.length === 1 ? '0' : `${(i / (stops.length - 1)) * 100}%`}
                stopColor={c}
              />
            ))}
          </LinearGradient>
        </Defs>
        <Path
          d="M36 22v76"
          stroke="url(#logoK)"
          strokeWidth={12}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M84 22L40 60l44 38"
          stroke="url(#logoK)"
          strokeWidth={12}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    </View>
  );
}

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { signIn, signUp, sendReset } = useAuth();

  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(authLink === 'expired' ? t('rev.reset.expired') : null);
  const [info, setInfo] = useState<string | null>(null);

  const submit = async () => {
    Keyboard.dismiss();
    setError(null);
    setInfo(null);

    if (!email.trim() || !password) {
      setError(t('app.login.required'));
      return;
    }
    if (mode === 'up' && password.length < 6) {
      setError(t('app.auth.passwordShort'));
      return;
    }

    setBusy(true);
    const err =
      mode === 'in'
        ? await signIn(email, password)
        : await signUp(email, password, name || t('app.login.defaultName'));
    setBusy(false);

    if (err) {
      setError(err);
      return;
    }
    if (mode === 'up') {
      setInfo(t('app.login.created'));
      setMode('in');
      setPassword('');
    }
  };

  const forgot = async () => {
    if (!email.trim()) {
      setError(t('app.login.forgotNeedsEmail'));
      return;
    }
    setBusy(true);
    const err = await sendReset(email);
    setBusy(false);
    if (err) setError(err);
    else Alert.alert(t('app.login.sent'), t('app.login.sentBody'));
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardScroll
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          padding: 22,
          paddingTop: insets.top + 30,
          paddingBottom: insets.bottom + 30,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ alignItems: 'center', marginBottom: 26 }}>
          <Logo />
          <Text style={s.title}>Kilo Takip</Text>
          <Muted style={{ marginTop: 6 }}>
            {mode === 'in' ? t('app.login.subIn') : t('app.login.subUp')}
          </Muted>
        </View>

        <View style={s.switcher}>
          <Pressable
            onPress={() => {
              setMode('in');
              setError(null);
            }}
            style={[s.switchBtn, mode === 'in' && s.switchActive]}
          >
            <Text style={[s.switchText, mode === 'in' && s.switchTextActive]}>{t('app.login.signIn')}</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setMode('up');
              setError(null);
            }}
            style={[s.switchBtn, mode === 'up' && s.switchActive]}
          >
            <Text style={[s.switchText, mode === 'up' && s.switchTextActive]}>{t('app.login.signUp')}</Text>
          </Pressable>
        </View>

        <Card style={{ marginTop: 16 }}>
          {mode === 'up' && (
            <View style={{ marginBottom: 12 }}>
              <Field
                label={t('app.settings.name')}
                value={name}
                onChangeText={setName}
                placeholder={t('app.settings.namePlaceholder')}
                autoCapitalize="words"
              />
            </View>
          )}

          <Field
            label={t('app.login.email')}
            value={email}
            onChangeText={setEmail}
            placeholder={t('app.login.emailPlaceholder')}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="emailAddress"
          />

          <View style={{ height: 12 }} />

          <Field
            label={t('app.login.password')}
            value={password}
            onChangeText={setPassword}
            placeholder="••••••"
            secureTextEntry
            autoCapitalize="none"
            textContentType={mode === 'in' ? 'password' : 'newPassword'}
            returnKeyType="go"
            onSubmitEditing={submit}
          />

          {error ? <Text style={s.error}>{error}</Text> : null}
          {info ? <Text style={s.info}>{info}</Text> : null}

          <Button
            title={busy ? t('app.login.wait') : mode === 'in' ? t('app.login.signIn') : t('app.login.createAccount')}
            onPress={submit}
            disabled={busy}
            style={{ marginTop: 18 }}
          />

          {busy ? <ActivityIndicator color={colors.accent} style={{ marginTop: 14 }} /> : null}

          {mode === 'in' && (
            <Row style={{ justifyContent: 'center', marginTop: 16 }}>
              <Pressable onPress={forgot} disabled={busy} hitSlop={8}>
                <Text style={s.link}>{t('app.login.forgot')}</Text>
              </Pressable>
            </Row>
          )}
        </Card>

        <Muted style={{ textAlign: 'center', marginTop: 22, lineHeight: 19 }}>
          {t('app.login.privacy')}
        </Muted>
      </KeyboardScroll>
    </View>
  );
}

const s = themedStyles((colors) => ({
  logo: {
    backgroundColor: '#0D2B57',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginTop: 14,
  },
  switcher: {
    flexDirection: 'row',
    backgroundColor: colors.bgElevated,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    gap: 4,
  },
  switchBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  switchActive: { backgroundColor: colors.accentDeep },
  switchText: { color: colors.textDim, fontSize: 14, fontWeight: '700' },
  switchTextActive: { color: colors.onAccent },
  error: {
    color: colors.bad,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 14,
    lineHeight: 19,
  },
  info: {
    color: colors.good,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 14,
    lineHeight: 19,
  },
  link: { color: colors.accent, fontSize: 13, fontWeight: '700' },
}));

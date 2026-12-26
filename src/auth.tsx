import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session, User } from '@supabase/supabase-js';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { t } from './i18n';
import { wipe } from './storage';
import { forgetDevice } from './device';
import { AUTH_STORAGE_KEY, authLink, supabase, WEB_URL } from './supabase';

type AuthValue = {
  /** Oturum bilgisi okunana kadar false — açılışta giriş ekranı yanıp sönmesin diye. */
  ready: boolean;
  session: Session | null;
  user: User | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, name: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  sendReset: (email: string) => Promise<string | null>;
  /** Sıfırlama bağlantısıyla gelindi: önce yeni şifre belirlenir. */
  recovering: boolean;
  setNewPassword: (password: string) => Promise<string | null>;
};

const Ctx = createContext<AuthValue | null>(null);

/** Supabase hata metinlerini kullanıcının dilinde anlaşılır bir cümleye çevirir. */
function tr(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return t('app.auth.invalidCredentials');
  if (m.includes('email not confirmed')) return t('app.auth.emailNotConfirmed');
  if (m.includes('user already registered')) return t('app.auth.alreadyRegistered');
  if (m.includes('different from the old')) return t('rev.reset.same');
  if (m.includes('password should be at least')) return t('app.auth.passwordShort');
  if (m.includes('unable to validate email') || m.includes('invalid email'))
    return t('app.auth.invalidEmail');
  if (m.includes('network') || m.includes('fetch')) return t('app.auth.network');
  if (m.includes('rate limit') || m.includes('too many')) return t('app.auth.rateLimit');
  return message;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [recovering, setRecovering] = useState(authLink === 'recovery');

  useEffect(() => {
    let alive = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!alive) return;
        setSession(data.session ?? null);
        setReady(true);
      })
      .catch(() => {
        if (alive) setReady(true);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next ?? null);
    });

    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      ready,
      session,
      user: session?.user ?? null,

      async signIn(email, password) {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        return error ? tr(error.message) : null;
      },

      async signUp(email, password, name) {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { name: name.trim() }, emailRedirectTo: WEB_URL },
        });
        return error ? tr(error.message) : null;
      },

      async signOut() {
        // Çıkıştan sonra bu telefona eski hesabın bildirimleri gelmesin
        await forgetDevice();
        const { error } = await supabase.auth.signOut();
        if (error) {
          // Ağ yokken istemci oturumu silmiyor. Oturum açık kalıp yerel veri silinirse
          // boş depo bulutla eşitlenir; bu yüzden oturum burada elle kapatılır.
          await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
          setSession(null);
        }
        // Telefonda başkasının verisi kalmasın; her şey bulutta duruyor.
        await wipe();
      },

      async sendReset(email) {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: WEB_URL });
        return error ? tr(error.message) : null;
      },

      recovering,

      async setNewPassword(password) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) return tr(error.message);
        setRecovering(false);
        return null;
      },
    }),
    [ready, session, recovering]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth, AuthProvider içinde kullanılmalı');
  return v;
}

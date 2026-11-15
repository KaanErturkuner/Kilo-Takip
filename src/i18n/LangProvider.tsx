import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { applyDirection, getLang, Lang, loadLang, storeLang } from '.';

type LangValue = {
  lang: Lang;
  /** Dili değiştirir: kaydeder, gerekirse yazı yönünü çevirip yeniden başlatır. */
  setLang: (lang: Lang) => Promise<void>;
};

const Ctx = createContext<LangValue | null>(null);

/**
 * Dil sağlayıcısı. Kayıtlı dil okunana kadar hiçbir şey çizmez; aksi hâlde
 * ekran bir an yanlış dilde görünürdü. Dil değişince `lang` değişir ve
 * `App.tsx` ağacı `key` ile yeniden kurar.
 */
export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang | null>(null);

  useEffect(() => {
    let alive = true;
    loadLang().then(async (l) => {
      if (!alive) return;
      // Arapça kayıtlıysa ama düzen soldan sağa açıldıysa bir kez yeniden başlar.
      const reloading = await applyDirection(l);
      if (!reloading && alive) setLangState(l);
    });
    return () => {
      alive = false;
    };
  }, []);

  const setLang = useCallback(async (next: Lang) => {
    if (next === getLang()) return;
    await storeLang(next);
    const reloading = await applyDirection(next);
    if (!reloading) setLangState(next);
  }, []);

  const value = useMemo(() => (lang ? { lang, setLang } : null), [lang, setLang]);
  if (!value) return null;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang(): LangValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLang, LangProvider içinde kullanılmalı');
  return v;
}

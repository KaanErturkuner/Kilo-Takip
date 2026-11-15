import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ImageStyle, StyleSheet, TextStyle, ViewStyle } from 'react-native';
import { KEYS, load, save } from './storage';
import { DEFAULT_SCHEME, isScheme, Palette, paletteFor, Scheme } from './theme';

/**
 * Aktif palet modül seviyesinde tutuluyor. Bunun sebebi: stil tabloları
 * (StyleSheet.create) modül yüklenirken bir kez kuruluyor, o yüzden renk
 * değerlerini okuma anına bırakmak gerekiyor. `colors` ve `themedStyles`
 * birer proxy döndürür; okuma anında hangi palet aktifse onu verirler.
 * Tema değiştiğinde uygulama kökü yeni bir `key` ile yeniden kurulur ve
 * bütün stiller tazelenir.
 */
let activeScheme: Scheme = DEFAULT_SCHEME;
let activePalette: Palette = paletteFor(DEFAULT_SCHEME);

function applyPalette(scheme: Scheme) {
  activeScheme = scheme;
  activePalette = paletteFor(scheme);
}

/**
 * Aktif renkler. Doğrudan okunabilir (`colors.accent`) ve tema değişince
 * yeni değeri verir — import edildiği yerde bir şey yapmak gerekmez.
 */
export const colors: Palette = new Proxy({} as Palette, {
  get: (_t, prop) => (activePalette as any)[prop],
  has: (_t, prop) => prop in (activePalette as object),
  ownKeys: () => Reflect.ownKeys(activePalette as object),
  getOwnPropertyDescriptor: (_t, prop) => ({
    value: (activePalette as any)[prop],
    enumerable: true,
    configurable: true,
    writable: false,
  }),
});

type Named<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

/**
 * Tema duyarlı stil tablosu. `StyleSheet.create` yerine kullanılır:
 *
 *   const s = themedStyles((colors) => ({ title: { color: colors.accent } }));
 *
 * Her şema için bir kez üretilir, sonraki okumalarda önbellekten gelir.
 */
export function themedStyles<T extends Named<T>>(factory: (colors: Palette) => T | Named<T>): T {
  const cache = new Map<string, T>();
  const current = (): T => {
    const hit = cache.get(activeScheme);
    if (hit) return hit;
    const created = StyleSheet.create(factory(activePalette) as T);
    cache.set(activeScheme, created);
    return created;
  };

  return new Proxy({} as T, {
    get: (_t, prop) => (current() as any)[prop],
    has: (_t, prop) => prop in (current() as object),
    ownKeys: () => Reflect.ownKeys(current() as object),
    getOwnPropertyDescriptor: (_t, prop) => ({
      value: (current() as any)[prop],
      enumerable: true,
      configurable: true,
      writable: false,
    }),
  });
}

type ThemeCtx = {
  /** Seçili tema: gece ya da gündüz. */
  scheme: Scheme;
  palette: Palette;
  /** Uygulama kökünü tazelemek için kullanılan kimlik. */
  key: string;
  ready: boolean;
  setScheme: (scheme: Scheme) => void;
};

const Ctx = createContext<ThemeCtx>({
  scheme: DEFAULT_SCHEME,
  palette: activePalette,
  key: DEFAULT_SCHEME,
  ready: true,
  setScheme: () => {},
});

/**
 * Tema sağlayıcı. Seçilen şema cihazda saklanır (giriş ekranı da temalı
 * açılsın diye), ayrıca ayarlarla birlikte buluta yazılır.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [scheme, setSchemeState] = useState<Scheme>(activeScheme);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      // Eski sürümler buraya arka plan anahtarı ('navy', 'snow'...) yazıyordu;
      // şema olmayan değerler yok sayılır ve varsayılana düşer.
      const stored = await load<unknown>(KEYS.themeBg, null);
      const next = isScheme(stored) ? stored : activeScheme;
      applyPalette(next);
      setSchemeState(next);
      setReady(true);
    })();
  }, []);

  const setScheme = useCallback((next: Scheme) => {
    applyPalette(next);
    setSchemeState(next);
    save(KEYS.themeBg, next);
  }, []);

  const value = useMemo<ThemeCtx>(() => {
    // Alt ağaç çizilmeden önce aktif paletin doğru olmasını garanti eder.
    applyPalette(scheme);
    return { scheme, palette: activePalette, key: scheme, ready, setScheme };
  }, [scheme, ready, setScheme]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): ThemeCtx {
  return useContext(Ctx);
}

/** Aktif renk paleti — bileşen içinde okumak için. */
export function usePalette(): Palette {
  return useContext(Ctx).palette;
}

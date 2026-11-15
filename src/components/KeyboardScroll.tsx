import React, {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import {
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  ScrollViewProps,
  TextInput,
  View,
} from 'react-native';
import { useKeyboard } from '../keyboard';

/** İhtiyacımız olan tek ScrollView yöntemi — RN 0.88 örnek tipini dışa açmıyor. */
export type ScrollLike = { scrollTo: (opts: { y: number; animated?: boolean }) => void };

/**
 * Odaklanılan alanı klavyenin üstüne taşıma isteği. Alanlar (Field) odak
 * aldığında bunu çağırır; böylece klavye açıkken alandan alana geçince de
 * görünür kalır.
 */
const EnsureCtx = createContext<(() => void) | null>(null);

export function useEnsureVisible() {
  return useContext(EnsureCtx);
}

/** O an odakta olan giriş alanının ekrandaki yeri. */
function focusedInput(): { measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void } | null {
  const state = (TextInput as unknown as { State?: { currentlyFocusedInput?: () => unknown } }).State;
  return (state?.currentlyFocusedInput?.() ?? null) as never;
}

/**
 * Form ekranlarının kaydırma kabı. Üç işi birden yapar:
 *  - klavye açılınca odaklı alanı klavyenin üstüne kaydırır,
 *  - boşluğa dokununca klavyeyi kapatır (sürüklemek de kapatır),
 *  - en alta klavye kadar boşluk koyar; son alan klavyenin altında kalmaz.
 */
const KeyboardScroll = forwardRef<
  ScrollLike,
  ScrollViewProps & { extraPad?: number; padKeyboard?: boolean }
>(
  function KeyboardScroll(
    { children, onScroll, extraPad = 24, padKeyboard = true, ...rest },
    ref
  ) {
    const scroller = useRef<ScrollLike | null>(null);
    const offset = useRef(0);
    const kb = useKeyboard();

    useImperativeHandle(ref, () => ({
      scrollTo: (opts) => scroller.current?.scrollTo(opts),
    }));

    const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.current = e.nativeEvent.contentOffset.y;
      onScroll?.(e);
    };

    /** Odaklı alan klavyenin altında kalıyorsa gereken kadar kaydırır. */
    const ensureVisible = useCallback(() => {
      const run = () => {
        const { height, resized } = kb;
        if (!height) return;
        const input = focusedInput();
        if (!input?.measureInWindow) return;
        input.measureInWindow((_x, y, _w, h) => {
          if (!(h > 0)) return;
          const winH = Dimensions.get('window').height;
          // Pencere küçüldüyse klavye yüksekliğini bir daha düşmeyiz
          const limit = (resized ? winH : winH - height) - 16;
          const bottom = y + h;
          if (bottom > limit) {
            scroller.current?.scrollTo({
              y: Math.max(0, offset.current + (bottom - limit) + 16),
              animated: true,
            });
          }
        });
      };
      // Düzenin klavyeye göre yerleşmesini bekle
      setTimeout(run, 80);
      setTimeout(run, 260);
    }, [kb]);

    // Klavye açıldığında da aynı kontrolü yap
    useEffect(() => {
      if (kb.visible) ensureVisible();
    }, [kb.visible, kb.height, ensureVisible]);

    // Kabın kendisi klavye kadar daralıyorsa (örn. alt sayfalar) içeride
    // ikinci kez boşluk bırakmayız
    const pad = padKeyboard && kb.visible && !kb.resized ? kb.height + extraPad : 0;

    return (
      <EnsureCtx.Provider value={ensureVisible}>
        <ScrollView
          ref={scroller as never}
          onScroll={handleScroll}
          scrollEventThrottle={32}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          {...rest}
        >
          {children}
          {pad > 0 ? <View style={{ height: pad }} /> : null}
        </ScrollView>
      </EnsureCtx.Provider>
    );
  }
);

export default KeyboardScroll;

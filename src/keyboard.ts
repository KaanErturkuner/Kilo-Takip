import { useEffect, useRef, useState } from 'react';
import { Dimensions, Keyboard, Platform } from 'react-native';

export type KeyboardInfo = {
  /** Klavyenin ekranda kapladığı yükseklik (px); kapalıyken 0. */
  height: number;
  visible: boolean;
  /**
   * Android pencereyi klavye kadar küçültüyorsa (adjustResize) true olur.
   * Bu durumda içerik zaten yukarı kaydığı için ayrıca boşluk eklemeyiz;
   * kenardan kenara (edge-to-edge) çizimde ise pencere küçülmediğinden
   * boşluğu kendimiz koymak zorundayız.
   */
  resized: boolean;
};

const CLOSED: KeyboardInfo = { height: 0, visible: false, resized: false };

/**
 * Klavyenin açık olup olmadığını ve yüksekliğini izler. react-native-web'de
 * bu olaylar hiç tetiklenmez; o yüzden web'de her zaman kapalı görünür ve
 * düzen bozulmaz.
 */
export function useKeyboard(): KeyboardInfo {
  const [info, setInfo] = useState<KeyboardInfo>(CLOSED);
  // Klavye kapalıyken ölçülen pencere yüksekliği — kıyas noktası
  const baseH = useRef(Dimensions.get('window').height);

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const show = Keyboard.addListener(showEvt, (e) => {
      const height = Math.round(e?.endCoordinates?.height ?? 0);
      if (height <= 0) return;
      const winH = Dimensions.get('window').height;
      const resized = winH < baseH.current - height / 2;
      setInfo({ height, visible: true, resized });
    });
    const hide = Keyboard.addListener(hideEvt, () => {
      baseH.current = Dimensions.get('window').height;
      setInfo(CLOSED);
    });

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return info;
}

/**
 * Alt kenara eklenecek boşluk. Klavye kapalıyken `base` döner; açıkken
 * (pencere küçülmüyorsa) klavyenin üstünde kalacak kadar yer bırakır.
 */
export function useKeyboardPad(base = 0): number {
  const { height, resized } = useKeyboard();
  if (!height || resized) return base;
  return height + 14;
}

/** Klavyeyi kapatır — boşluğa dokunma ve "Bitti" düğmesi bunu çağırır. */
export function dismissKeyboard() {
  Keyboard.dismiss();
}

import * as Updates from 'expo-updates';
import { useEffect } from 'react';

/**
 * Açılışta OTA güncellemesini indirir ve hemen uygular.
 *
 * Varsayılan davranışta uygulama eldeki sürümle açılır, yeniyi arka planda
 * indirir ve ancak **bir sonraki** açılışta uygular — kullanıcı güncellemeyi
 * göremeden "gelmedi" sanıyordu. Burada indirip yeniden yüklüyoruz, böylece
 * tek açılış yetiyor.
 */
export function useAutoUpdate() {
  useEffect(() => {
    // Geliştirme sunucusunda güncelleme kontrolü yok; `isEnabled` yalnızca
    // gerçek build'lerde true döner.
    if (__DEV__ || !Updates.isEnabled) return;

    let cancelled = false;
    (async () => {
      try {
        const found = await Updates.checkForUpdateAsync();
        if (cancelled || !found.isAvailable) return;
        await Updates.fetchUpdateAsync();
        if (cancelled) return;
        await Updates.reloadAsync();
      } catch {
        // Ağ yoksa ya da sunucuya ulaşılamıyorsa sessizce geç: uygulama
        // eldeki sürümle açılmaya devam etmeli, hata ekranı gösterilmemeli.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
}

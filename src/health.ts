/**
 * Sağlık verisi köprüsü: iOS'ta Apple Health (HealthKit), Android'de Health
 * Connect. Her iki kütüphane de native modül; yalnızca ilgili platformda ve
 * yalnızca istek yapıldığında yüklenir. Native modül yoksa (eski bir build'de)
 * uygulama açılışta çökmez, yalnızca bu özellik "kullanılamıyor" döner.
 *
 * Yalnızca okuma yapılır: günlük adım sayısı. Veri cihazdan dışarı gönderilmez,
 * yalnızca ekranda gösterilir.
 */

import { Platform, TurboModuleRegistry } from 'react-native';

export type HealthStatus = 'unsupported' | 'denied' | 'ok';

/** Platformun sağlık deposu adı — arayüzde gösterilir. */
export function healthStoreName(): string {
  return Platform.OS === 'ios' ? 'Apple Sağlık' : 'Health Connect';
}

/**
 * HealthKit paketinin altındaki Nitro native modülü bu binary'de var mı.
 * Yoksa paket import edilmez: paket yüklenirken "NitroModules bulunamadı"
 * hatası fırlatır ve uygulama açılışta çöker. OTA ile native modül
 * eklenemediği için eski build'ler bu kontrolle korunur.
 */
function iosHealthNativeReady(): boolean {
  try {
    return TurboModuleRegistry.get('NitroModules') != null;
  } catch {
    return false;
  }
}

/** Bu cihazda sağlık deposu desteklenir mi. */
export async function healthAvailable(): Promise<boolean> {
  try {
    if (Platform.OS === 'ios') {
      if (!iosHealthNativeReady()) return false;
      const hk = await import('@kingstinct/react-native-healthkit');
      return hk.isHealthDataAvailable();
    }
    if (Platform.OS === 'android') {
      const hc = await import('react-native-health-connect');
      const status = await hc.getSdkStatus();
      // SDK_AVAILABLE = 3 (react-native-health-connect sabiti)
      return status === 3;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * İzin istemi. iOS'ta sistem sayfasını açar; Android'de Health Connect
 * izin ekranını açar. Dönen değer kullanıcının adım izni verip vermediği.
 */
export async function requestStepsPermission(): Promise<HealthStatus> {
  try {
    if (Platform.OS === 'ios') {
      if (!iosHealthNativeReady()) return 'unsupported';
      const hk = await import('@kingstinct/react-native-healthkit');
      await hk.requestAuthorization({ toRead: ['HKQuantityTypeIdentifierStepCount'] });
      // Apple, okuma iznini gizler; veri gelmiyorsa 'denied' gibi davranıyoruz.
      const today = await todaySteps();
      return today == null ? 'denied' : 'ok';
    }
    if (Platform.OS === 'android') {
      const hc = await import('react-native-health-connect');
      await hc.initialize();
      const granted = await hc.requestPermission([{ accessType: 'read', recordType: 'Steps' }]);
      return granted.some((p) => p.recordType === 'Steps') ? 'ok' : 'denied';
    }
    return 'unsupported';
  } catch {
    return 'unsupported';
  }
}

/** Bugünkü toplam adım sayısı; veri yoksa ya da izin yoksa null. */
export async function todaySteps(): Promise<number | null> {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  try {
    if (Platform.OS === 'ios') {
      if (!iosHealthNativeReady()) return null;
      const hk = await import('@kingstinct/react-native-healthkit');
      const res = await hk.queryStatisticsForQuantity('HKQuantityTypeIdentifierStepCount', ['cumulativeSum'], {
        filter: { date: { startDate: start, endDate: end } },
      });
      const v = res.sumQuantity?.quantity;
      return typeof v === 'number' ? Math.round(v) : null;
    }
    if (Platform.OS === 'android') {
      const hc = await import('react-native-health-connect');
      const res = await hc.readRecords('Steps', {
        timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() },
      });
      return res.records.reduce((sum, r) => sum + (r.count ?? 0), 0);
    }
    return null;
  } catch {
    return null;
  }
}

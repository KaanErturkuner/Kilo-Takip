/**
 * Sağlık verisi köprüsü: iOS'ta Apple Health (HealthKit), Android'de Health
 * Connect. Her iki kütüphane de native modül; yalnızca ilgili platformda ve
 * yalnızca istek yapıldığında yüklenir. Native modül yoksa (eski bir build'de)
 * uygulama açılışta çökmez, yalnızca bu özellik "kullanılamıyor" döner.
 *
 * Yalnızca okuma yapılır. Adım sayısı yalnızca ekranda gösterilir; tartılar,
 * kullanıcı bağlarsa kilo kaydı olur ve öbür kayıtlar gibi hesaba yedeklenir.
 */

import { Platform, TurboModuleRegistry } from 'react-native';
import { dailyWeights } from './healthWeights';
import type { WeightEntry } from './types';
import { todayKey } from './utils';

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
      const today = await stepsOn(todayKey());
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

/** Verilen günün (YYYY-AA-GG) toplam adım sayısı; veri ya da izin yoksa null. */
export async function stepsOn(date: string): Promise<number | null> {
  const [y, m, d] = date.split('-').map(Number);
  const start = new Date(y, m - 1, d);
  const now = new Date();
  if (start > now) return null;
  // Gün uzunluğu yaz saatinde değişebilir: bitiş, ertesi günün yerel başlangıcı
  const nextDay = new Date(y, m - 1, d + 1);
  const end = nextDay < now ? nextDay : now;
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
      await hc.initialize();
      const res = await hc.readRecords('Steps', {
        timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() },
      });
      if (!res.records.length) return null;
      return res.records.reduce((sum, r) => sum + (r.count ?? 0), 0);
    }
    return null;
  } catch {
    return null;
  }
}

/** Geriye dönük bakılan gün: tartı uygulaması kaydı geç yazabilir. */
const WEIGHT_WINDOW_DAYS = 30;

/** Kilo okuma izni ister. iOS reddi gizlediği için 'ok' yalnızca istemin gösterildiğini söyler. */
export async function requestWeightPermission(): Promise<HealthStatus> {
  try {
    if (Platform.OS === 'ios') {
      if (!iosHealthNativeReady()) return 'unsupported';
      const hk = await import('@kingstinct/react-native-healthkit');
      await hk.requestAuthorization({ toRead: ['HKQuantityTypeIdentifierBodyMass'] });
      return 'ok';
    }
    if (Platform.OS === 'android') {
      const hc = await import('react-native-health-connect');
      await hc.initialize();
      const granted = await hc.requestPermission([{ accessType: 'read', recordType: 'Weight' }]);
      return granted.some((p) => p.recordType === 'Weight') ? 'ok' : 'denied';
    }
    return 'unsupported';
  } catch {
    return 'unsupported';
  }
}

/** Son 30 günün tartıları, gün başına bir kayıt. İzin ya da veri yoksa boş. */
export async function readHealthWeights(): Promise<WeightEntry[]> {
  const end = new Date();
  const start = new Date(end.getTime() - WEIGHT_WINDOW_DAYS * 86_400_000);
  try {
    if (Platform.OS === 'ios') {
      if (!iosHealthNativeReady()) return [];
      const hk = await import('@kingstinct/react-native-healthkit');
      const res = await hk.queryQuantitySamples('HKQuantityTypeIdentifierBodyMass', {
        limit: 0,
        unit: 'kg',
        filter: { date: { startDate: start, endDate: end } },
      });
      return dailyWeights(res.map((x) => ({ at: new Date(x.startDate), kg: x.quantity })));
    }
    if (Platform.OS === 'android') {
      const hc = await import('react-native-health-connect');
      await hc.initialize();
      const res = await hc.readRecords('Weight', {
        timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() },
      });
      return dailyWeights(res.records.map((r) => ({ at: new Date(r.time), kg: r.weight.inKilograms })));
    }
    return [];
  } catch {
    return [];
  }
}

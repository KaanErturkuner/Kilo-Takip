import { requireOptionalNativeModule } from 'expo';

/**
 * iOS kilit ekranı ve Dynamic Island dinlenme sayacı (Live Activity).
 * Native modül `modules/rest-activity` içinde; modülü olmayan eski sürümlerde,
 * Android'de ve web'de hiçbir şey yapmaz.
 */
type RestActivityModule = {
  start(endsAt: number, title: string, doneText: string): Promise<void>;
  stop(): Promise<void>;
};

const native = requireOptionalNativeModule<RestActivityModule>('RestActivity');

/** Çağrılar sırayla işlenir: araya giren başlat/durdur sahipsiz sayaç bırakmasın. */
let chain: Promise<void> = Promise.resolve();
const enqueue = (run: () => Promise<void> | undefined) => {
  chain = chain.then(run).catch(() => {});
};

export function showRestActivity(endsAt: number, title: string, doneText: string): void {
  enqueue(() => native?.start(endsAt, title, doneText));
}

export function hideRestActivity(): void {
  enqueue(() => native?.stop());
}

// Dinlenme sürerken uygulama kapatıldıysa sayaç kilit ekranında kalmıştır
hideRestActivity();

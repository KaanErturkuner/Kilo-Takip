import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { t } from './i18n';
import { LabFile } from './types';
import { fmt, uid } from './utils';

/** Tahlil dosyalarının tutulduğu klasör — uygulama silinmedikçe kalıcı. */
const FOLDER = 'tahliller';

function folder(): Directory {
  const dir = new Directory(Paths.document, FOLDER);
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

function fileOf(entry: LabFile): File {
  return new File(folder(), entry.file);
}

/** Dosya hâlâ bu cihazda duruyor mu — başka telefonda açılan kayıtlar için. */
export function labFileExists(entry: LabFile): boolean {
  try {
    return fileOf(entry).exists;
  } catch {
    return false;
  }
}

/** Dosya adında sorun çıkarabilecek işaretleri temizler. */
function safeName(name: string): string {
  const cleaned = name.replace(/[^\w.\- ]+/g, '_').trim();
  return cleaned || 'tahlil.pdf';
}

export type PickedLab = { file: string; original: string; size?: number };

/**
 * Telefondan dosya seçtirir ve uygulamanın kendi klasörüne kopyalar.
 * Kopyalamak şart: seçicinin verdiği geçici dosya bir süre sonra silinir.
 * Kullanıcı vazgeçerse null döner.
 */
export async function pickLabFile(): Promise<PickedLab | null> {
  // Yalnızca bu ekranda gerekiyor; en baştan yüklemek açılışı yavaşlatır.
  const DocumentPicker = await import('expo-document-picker');
  const res = await DocumentPicker.getDocumentAsync({
    type: ['application/pdf', 'image/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (res.canceled || !res.assets?.length) return null;

  const asset = res.assets[0];
  const original = safeName(asset.name ?? 'tahlil.pdf');
  const stored = `${uid()}-${original}`;

  const source = new File(asset.uri);
  const target = new File(folder(), stored);
  source.copy(target);

  return { file: stored, original, size: asset.size ?? undefined };
}

const MIME_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

/** Mini'ye gönderilebilecek en büyük dosya — sunucu sınırının biraz altı. */
const MAX_REVIEW_BYTES = 4_400_000;

/**
 * Dosyayı Mini'ye göndermek için okur. Biçim desteklenmiyorsa ya da dosya çok
 * büyükse açıklayıcı hata atar (HEIC gibi biçimler sunucuda okunamıyor).
 */
export async function readLabFile(entry: LabFile): Promise<{ base64: string; mime: string }> {
  const ext = (entry.original ?? entry.file).split('.').pop()?.toLowerCase() ?? '';
  const mime = MIME_BY_EXT[ext];
  if (!mime) throw new Error('unsupported');
  const f = fileOf(entry);
  if (!f.exists) throw new Error('missing');
  const buf = await f.arrayBuffer();
  if (buf.byteLength > MAX_REVIEW_BYTES) throw new Error('too_large');
  const { toBase64 } = await import('./foodPhoto');
  return { base64: toBase64(new Uint8Array(buf)), mime };
}

/** Dosyayı paylaşım penceresiyle açar (PDF okuyucuya gönderir). */
export async function openLabFile(entry: LabFile): Promise<void> {
  const f = fileOf(entry);
  if (!f.exists) throw new Error(t('app.labs.notOnDevice'));
  if (!(await Sharing.isAvailableAsync())) throw new Error(t('app.labs.openUnsupported'));
  await Sharing.shareAsync(f.uri, { dialogTitle: entry.name });
}

/** Kaydı silerken dosyayı da siler; dosya yoksa sessizce geçer. */
export function deleteLabFile(entry: LabFile): void {
  try {
    const f = fileOf(entry);
    if (f.exists) f.delete();
  } catch {
    // dosya silinemezse kayıt yine de listeden kalkar
  }
}

/** Hesap silinirken: bu telefondaki bütün tahlil dosyaları. */
export function deleteAllLabFiles(): void {
  try {
    const dir = new Directory(Paths.document, FOLDER);
    if (dir.exists) dir.delete();
  } catch {
    // silinemeyen klasör hesabın silinmesini engellemez
  }
}

export function prettySize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${fmt(bytes / (1024 * 1024), 1)} MB`;
}

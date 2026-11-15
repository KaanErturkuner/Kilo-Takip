// @ts-ignore - dist derlemesinin tip tanımı yok
import * as XLSX from 'xlsx/dist/xlsx.full.min.js';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { t } from './i18n';
import { buildMeasureWorkbook, buildReportWorkbook } from './reportBuild';
import { GymSession, MeasureEntry } from './types';

const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const UTI = 'org.openxmlformats.spreadsheetml.sheet';

/** Çalışma kitabını dosyaya yazar ve paylaşım penceresini açar. */
async function writeAndShare(wb: any, name: string, dialogTitle: string): Promise<string> {
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  const bytes = new Uint8Array(out);

  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(bytes);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: MIME, UTI, dialogTitle });
  }
  return file.uri;
}

export type ReportResult = { uri: string; name: string; sessions: number };

/** Antrenman raporunu üretip paylaşır. */
export async function buildAndShareReport(
  sessions: GymSession[],
  from: string,
  to: string
): Promise<ReportResult> {
  const { wb, name, count } = buildReportWorkbook(sessions, from, to);
  const uri = await writeAndShare(wb, name, t('body.data.reportTitle'));
  return { uri, name, sessions: count };
}

export type MeasureReportResult = { uri: string; name: string; entries: number };

/** Vücut ölçü raporunu üretip paylaşır. */
export async function buildAndShareMeasureReport(
  entries: MeasureEntry[],
  from: string,
  to: string
): Promise<MeasureReportResult> {
  const { wb, name, count } = buildMeasureWorkbook(entries, from, to);
  const uri = await writeAndShare(wb, name, t('body.mdata.reportTitle'));
  return { uri, name, entries: count };
}

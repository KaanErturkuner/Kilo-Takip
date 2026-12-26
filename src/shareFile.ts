import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

/** Dosyayı oluşturup paylaşım penceresini açar; web'de indirir. Dönen değer dosyanın adresi. */
export async function shareFile(
  name: string,
  content: string | Uint8Array,
  opts: { mimeType: string; UTI: string; dialogTitle: string }
): Promise<string> {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([content as BlobPart], { type: opts.mimeType }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return name;
  }
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(content);
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri, opts);
  return file.uri;
}

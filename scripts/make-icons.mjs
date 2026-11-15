/**
 * Uygulama ikonlarını üretir: koyu mavi zemin, açık mavi "K".
 * Çalıştırmak için:  node scripts/make-icons.mjs
 */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = resolve(ROOT, 'assets');
mkdirSync(ASSETS, { recursive: true });

const BG = '#0D2B57'; // koyu mavi
const FG = '#38BDF8'; // açık mavi

const SIZE = 1024;
const C = SIZE / 2;

/** Harfin kalınlığı ve köşeleri; glyph 1024'lük tuvale ortalanmış. */
function kGlyph(color, scale = 1) {
  const stroke = 118;
  const body = `
    <path d="M 329 240 V 784"
          stroke="${color}" stroke-width="${stroke}"
          stroke-linecap="round" fill="none" />
    <path d="M 695 240 L 387 512 L 695 784"
          stroke="${color}" stroke-width="${stroke}"
          stroke-linecap="round" stroke-linejoin="round" fill="none" />
  `;
  return `<g transform="translate(${C} ${C}) scale(${scale}) translate(${-C} ${-C})">${body}</g>`;
}

function svg({ background, color, scale = 1 }) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
       ${background ? `<rect width="${SIZE}" height="${SIZE}" fill="${background}"/>` : ''}
       ${color ? kGlyph(color, scale) : ''}
     </svg>`
  );
}

const targets = [
  // iOS + mağaza ikonu: tam dolu, saydamlık yok
  { file: 'icon.png', opts: { background: BG, color: FG }, size: SIZE },
  // Açılış ekranı: zemini app.json'daki backgroundColor veriyor
  { file: 'splash-icon.png', opts: { color: FG, scale: 0.9 }, size: SIZE },
  // Android uyarlanabilir ikon: ön plan güvenli alana sığmalı
  { file: 'android-icon-foreground.png', opts: { color: FG, scale: 0.62 }, size: SIZE },
  { file: 'android-icon-background.png', opts: { background: BG }, size: SIZE },
  { file: 'android-icon-monochrome.png', opts: { color: '#FFFFFF', scale: 0.62 }, size: SIZE },
  // Web sekme ikonu
  { file: 'favicon.png', opts: { background: BG, color: FG }, size: 64 },
];

for (const t of targets) {
  await sharp(svg(t.opts))
    .resize(t.size, t.size)
    .png()
    .toFile(resolve(ASSETS, t.file));
  console.log('yazıldı:', t.file, `${t.size}x${t.size}`);
}

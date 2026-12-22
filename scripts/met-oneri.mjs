#!/usr/bin/env node
/**
 * Egzersiz havuzu (src/exercises.ts) için 2024 Adult Compendium kodlarından
 * MET öneri tablosu üretir. Çıktı yalnızca bir öneridir:
 *   docs/revizyon/met-oneri.md
 * knowledge/antrenman.md'ye ya da exercises.ts'e YAZMAZ; sayılar insan onayı ister.
 *
 *   node scripts/met-oneri.mjs
 *
 * Kurallar: kardiyo hareketleri adına göre doğrulanmış Compendium koduna bağlanır;
 * ağırlık hareketleri ekipman ve bileşik/izole duruma göre üç koda düşer.
 * Eşleşmeyen kardiyo hareketi "eşleşme yok" olarak işaretlenir.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

/** Doğrulanmış Compendium 2024 kodları (kod → ad, MET). */
const CODES = {
  '02020': ['Calisthenics, vigorous effort', 7.5],
  '02024': ['Calisthenics, light effort (curl ups, plank)', 2.8],
  '02040': ['Circuit training incl. kettlebells, vigorous', 7.5],
  '02048': ['Elliptical trainer, moderate effort', 5.0],
  '02050': ['Resistance (weight lifting), power lifting or body building, vigorous effort', 6.0],
  '02052': ['Resistance training, squats, deadlift, slow or explosive effort', 5.0],
  '02054': ['Resistance (weight) training, multiple exercises, 8-15 reps', 3.5],
  '02056': ['Body weight resistance exercises, general', 3.0],
  '02057': ['Body weight resistance exercises, high intensity', 6.5],
  '02058': ['Kettle bell swings', 9.8],
  '02065': ['Stair treadmill ergometer, general', 9.3],
  '02069': ['Jumping rope, 120 jumps/minute', 9.0],
  '02071': ['Rowing, stationary, <100 watts, moderate effort', 5.0],
  '02072': ['Rowing, stationary, 100-149 watts, vigorous effort', 7.5],
  '02103': ['Pilates, traditional, mat', 1.8],
  '02105': ['Pilates, general', 2.8],
  '02214': ['HIIT, burpees, mountain climbers, squat jumps, vigorous', 11.0],
  '01200': ['Bicycling, stationary, general', 6.8],
  '01014': ['Bicycling, general', 7.0],
  '03010': ['Ballet, modern, or jazz, rehearsal or class', 5.0],
  '12028': ['Running, 4 to 4.2 mph', 6.5],
  '15030': ['Badminton, social singles and doubles', 5.5],
  '15055': ['Basketball, general', 7.5],
  '15110': ['Boxing, punching bag', 5.8],
  '15537': ['Rock climbing, ascending or traversing rock', 5.8],
  '15550': ['Rope jumping, fast pace', 12.3],
  '15590': ['Skating, roller', 7.0],
  '15610': ['Soccer, casual, general', 7.0],
  '15652': ['Squash, general', 7.3],
  '15660': ['Table tennis, ping pong', 4.0],
  '15675': ['Tennis, general, moderate effort', 6.8],
  '15710': ['Volleyball', 4.0],
  '17080': ['Hiking, cross country', 6.0],
  '17081': ['Hiking slowly, no load', 3.8],
  '18240': ['Swimming laps, freestyle, slow, recreational', 5.8],
  '18230': ['Swimming laps, freestyle, fast, vigorous effort', 9.8],
  '19075': ['Skiing, general', 7.0],
};

/** Kardiyo hareket kimliği → Compendium kodu (adla doğrulanmış eşleşmeler). */
const CARDIO = {
  treadmill: null,
  bike: '01200',
  elliptical: '02048',
  rower: '02072',
  stairs: '02065',
  jumprope: '02069',
  burpee: '02214',
  mountainclimber: '02214',
  walk: '17081',
  inclinewalk: null,
  run: '12028',
  sprint: null,
  swim: '18240',
  battlerope: '02020',
  sled: null,
  kbswingcardio: '02058',
  jumpingjack: '02020',
  highknees: '02020',
  boxjump: '02214',
  tennis: '15675',
  padel: null,
  scuba: null,
  freedive: null,
  football: '15610',
  basketball: '15055',
  volleyball: '15710',
  badminton: '15030',
  tabletennis: '15660',
  squash: '15652',
  ski: '19075',
  snowboard: null,
  surf: null,
  skating: '15590',
  dance: '03010',
  trekking: '17080',
  outdoorbike: '01014',
  bouldering: '15537',
  boxing: '15110',
  pilates: '02105',
};

const src = readFileSync(join(root, 'src', 'exercises.ts'), 'utf8');
const lines = src.split('\n').filter((l) => /\{ id: '/.test(l));

function ruleFor(e) {
  if (e.muscle === 'cardio') {
    const code = CARDIO[e.id];
    return code ? { code, rule: 'kardiyo, ada göre' } : { code: null, rule: 'eşleşme yok' };
  }
  if (e.equipment === 'bodyweight') {
    return e.compound ? { code: '02057', rule: 'vücut ağırlığı, bileşik' } : { code: '02056', rule: 'vücut ağırlığı, izole/genel' };
  }
  if (e.equipment === 'kettlebell') return { code: '02040', rule: 'kettlebell devresi' };
  return e.compound
    ? { code: '02050', rule: 'ağırlık, bileşik' }
    : { code: '02054', rule: 'ağırlık, izole' };
}

const rows = [];
for (const line of lines) {
  const get = (k) => line.match(new RegExp(`\\b${k}: '([^']*)'`))?.[1];
  const e = {
    id: get('id'),
    name: get('name'),
    muscle: get('muscle'),
    equipment: get('equipment'),
    compound: /compound: true/.test(line),
    kcalPerMin: Number(line.match(/kcalPerMin: ([\d.]+)/)?.[1] ?? NaN),
  };
  if (!e.id) continue;
  const { code, rule } = ruleFor(e);
  const met = code ? CODES[code][1] : null;
  rows.push({ ...e, code, rule, met });
}

const out = [];
out.push('# Egzersiz MET öneri tablosu (Compendium 2024)\n');
out.push('Durum: **öneri, onay bekliyor.** `knowledge/antrenman.md` ve `exercises.ts` değiştirilmedi.');
out.push('Uygulamanın mevcut değeri `kcalPerMin = MET × 1.225` (70 kg referans); önerilen MET ile karşılaştırılabilir.\n');
out.push(`Toplam ${rows.length} hareket; eşleşen ${rows.filter((r) => r.code).length}, eşleşmeyen ${rows.filter((r) => !r.code).length}.\n`);
out.push('| id | Ad | Kas | Önerilen kod | Compendium adı | Öneri MET | Mevcut kcal/dk | Kural |');
out.push('|---|---|---|---|---|---|---|---|');
for (const r of rows) {
  out.push(
    `| ${r.id} | ${r.name} | ${r.muscle} | ${r.code ?? '–'} | ${r.code ? CODES[r.code][0] : 'eşleşme yok'} | ${r.met ?? '–'} | ${Number.isFinite(r.kcalPerMin) ? r.kcalPerMin : '–'} | ${r.rule} |`
  );
}
mkdirSync(join(root, 'docs', 'revizyon'), { recursive: true });
writeFileSync(join(root, 'docs', 'revizyon', 'met-oneri.md'), out.join('\n') + '\n');
console.log(`hareket: ${rows.length}, eşleşen: ${rows.filter((r) => r.code).length}`);

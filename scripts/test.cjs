/**
 * Hesap testleri: node scripts/test.cjs
 * tests/*.test.ts dosyalarını, ek paket gerekmeden TypeScript'in kendi
 * dönüştürücüsüyle çalıştırır (ts-loader.cjs).
 */
require('./ts-loader.cjs');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
for (const f of fs.readdirSync(path.join(root, 'tests')).filter((x) => x.endsWith('.test.ts'))) {
  require(path.join(root, 'tests', f));
}

/**
 * TypeScript dosyalarını ek paket gerekmeden `require` ile yükler. react-native ve
 * öbür paketler boş taklitle değiştirilir; yalnızca saf hesap ve veri dosyaları içindir.
 */
const fs = require('fs');
const Module = require('module');
const ts = require('typescript');

process.env.TZ = 'Europe/Istanbul';

const compile = (module, file) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    fileName: file,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  });
  module._compile(outputText, file);
};
require.extensions['.ts'] = compile;
require.extensions['.tsx'] = compile;
for (const ext of ['.png', '.webp']) require.extensions[ext] = (m) => (m.exports = 1);

const fake = () =>
  new Proxy(function () {}, {
    get: (_, k) => (k === 'then' ? undefined : k === Symbol.toPrimitive ? () => '' : k === '__esModule' ? true : fake()),
    apply: () => fake(),
    construct: () => fake(),
  });
const load = Module._load;
Module._load = function (request, parent, ...rest) {
  const fromProject = parent?.filename && !parent.filename.includes('node_modules') && !parent.filename.endsWith('.cjs');
  if (fromProject && !/^[./]/.test(request) && !request.startsWith('node:')) return fake();
  return load.call(this, request, parent, ...rest);
};


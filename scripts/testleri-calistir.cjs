// Birim testlerini ek paket kurmadan çalıştırır:
// TypeScript dosyaları projedeki `typescript` ile anında JavaScript'e çevrilir,
// `@/` takma adı src/ klasörüne yönlendirilir, testler Node'un yerleşik
// `node:test` modülüyle koşar. Kullanım: npm test
const fs = require('fs');
const path = require('path');
const Module = require('module');
const ts = require('typescript');

const kok = path.resolve(__dirname, '..');
const sahteKvStore = path.join(__dirname, 'sahte-kv-store.cjs');

const asilCozumle = Module._resolveFilename;
Module._resolveFilename = function (istek, ebeveyn, ...digerleri) {
  if (istek === 'expo-sqlite/kv-store') return sahteKvStore;
  let hedef = istek.startsWith('@/') ? path.join(kok, 'src', istek.slice(2)) : istek;
  if (hedef.startsWith('.') && ebeveyn) hedef = path.resolve(path.dirname(ebeveyn.filename), hedef);
  if (path.isAbsolute(hedef)) {
    for (const uzanti of ['', '.ts', '.tsx']) {
      const aday = hedef + uzanti;
      if (fs.existsSync(aday) && fs.statSync(aday).isFile()) return aday;
    }
  }
  return asilCozumle.call(this, istek, ebeveyn, ...digerleri);
};

require.extensions['.ts'] = function (modul, dosya) {
  const { outputText } = ts.transpileModule(fs.readFileSync(dosya, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: dosya,
  });
  modul._compile(outputText, dosya);
};

const testKlasoru = path.join(kok, 'tests');
for (const dosya of fs.readdirSync(testKlasoru).filter((d) => d.endsWith('.test.ts')).sort()) {
  require(path.join(testKlasoru, dosya));
}

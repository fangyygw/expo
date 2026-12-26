const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { test } = require('node:test');
const { createFingerprintAsync } = require(
  require('./companion/local.cjs')(path.resolve(__dirname, '../../apps/expo-example')).modules[
    '@expo/fingerprint'
  ].dir + '/node'
);

test('Harmony fingerprints track ArkTS, module configuration and HARs but ignore build output', async (t) => {
  const app = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'fingerprint-harmony-')));
  t.after(() => fs.rmSync(app, { recursive: true, force: true }));
  function write(file, contents) {
    const dest = path.join(app, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, contents);
  }
  write('package.json', '{"name":"fixture","version":"1.0.0"}');
  const linker = 'node_modules/expo-modules-autolinking';
  write(linker + '/package.json', '{"name":"expo-modules-autolinking","version":"57.0.0"}');
  write(
    linker + '/bin/expo-modules-autolinking.js',
    `
    if (!process.argv.includes('harmony')) process.exit(1);
    console.log(JSON.stringify({modules:[{packageName:'demo',harPath:process.cwd()+'/modules/demo/harmony/library.har'}]}));
  `
  );
  const har = 'modules/demo/harmony/library.har';
  const source = 'harmony/entry/src/main/ets/Entry.ets';
  const manifest = 'harmony/entry/src/main/module.json5';
  write(har, 'v1');
  write(source, 'export const version = 1;');
  write(manifest, '{}');
  const hash = async () =>
    (await createFingerprintAsync(app, { platforms: ['harmony'], silent: true })).hash;
  const original = await hash();
  write('harmony/entry/build/default/app.hap', 'output');
  write('harmony/oh_modules/demo/index.ets', 'cached');
  write('harmony/.hvigor/cache.json', '{}');
  write('harmony/entry/build/default/generated.ets', 'generated');
  assert.equal(await hash(), original);
  write(source, 'export const version = 2;');
  const edited = await hash();
  assert.notEqual(edited, original);
  write(manifest, '{"module":{"name":"entry"}}');
  const configured = await hash();
  assert.notEqual(configured, edited);
  write(har, 'v2');
  assert.notEqual(await hash(), configured);
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { test } = require('node:test');
const { updateHarmonyProject } = require(
  require('./companion/local.cjs')(path.resolve(__dirname, '../../apps/expo-example')).modules[
    '@expo/inline-modules'
  ].dir + '/node'
);
const cache = require(
  require('./companion/local.cjs')(path.resolve(__dirname, '../../apps/expo-example')).modules[
    '@expo/local-build-cache-provider'
  ].dir + '/node'
).default;
const plugins = require('../../packages/@expo/config-plugins');

function temp(t) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'expo-sdk-tools-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('Harmony build cache distinguishes signing, product, build mode and architecture', async (t) => {
  const projectRoot = temp(t);
  const buildPath = path.join(projectRoot, 'test.hap');
  fs.writeFileSync(buildPath, 'fixture');
  const runOptions = { buildMode: 'release', signed: true };
  const params = {
    projectRoot,
    buildPath,
    platform: 'harmony',
    fingerprintHash: 'abc',
    runOptions,
  };
  const file = await cache.uploadBuildCache(params);
  assert.equal(fs.readFileSync(file, 'utf8'), 'fixture');
  assert.equal(await cache.resolveBuildCache(params), file);
  for (const change of [
    { signed: false },
    { product: 'other' },
    { buildMode: 'debug' },
    { architecture: 'x86_64' },
  ])
    assert.equal(
      await cache.resolveBuildCache({ ...params, runOptions: { ...runOptions, ...change } }),
      null
    );
  assert.equal(await cache.resolveBuildCache({ ...params, fingerprintHash: 'abcd' }), null);
  assert.equal(await cache.uploadBuildCache({ ...params, buildPath: 'example.apk' }), null);
});

test('ArkTS inline modules register in the actual generated Expo provider', async (t) => {
  const projectRoot = temp(t);
  const etsRoot = path.join(projectRoot, 'harmony/entry/src/main/ets');
  const provider = path.join(etsRoot, 'ExpoModulesProvider.ets');
  const {
    generateHarmonyProviderAsync,
  } = require('../../packages/expo-modules-autolinking/build/platforms/harmony');
  await generateHarmonyProviderAsync(
    [
      {
        packageName: 'expo-modules-core',
        ohPackageName: '@expo-rnoh/expo-modules-core',
        modules: ['Existing'],
        views: {},
      },
    ],
    provider
  );
  fs.mkdirSync(path.join(projectRoot, 'native'));
  const source = path.join(projectRoot, 'native/Demo.ets');
  fs.writeFileSync(source, 'export class Demo extends ExpoModule {}');
  const params = { projectRoot, etsRoot, watchedDirectories: ['native'] };
  updateHarmonyProject(params);
  const text = fs.readFileSync(provider, 'utf8');
  assert.match(text, /new Demo\(context\)/);
  assert.match(text, /new Existing\(context\)/);
  assert.equal(
    fs.readFileSync(path.join(etsRoot, 'ExpoInline/native/Demo.ets'), 'utf8'),
    fs.readFileSync(source, 'utf8')
  );
  fs.writeFileSync(source, 'export class Existing extends ExpoModule {}');
  assert.throws(() => updateHarmonyProject(params), /Duplicate Harmony/);
  assert.throws(
    () => updateHarmonyProject({ ...params, watchedDirectories: ['..'] }),
    /inside the app/
  );
});

test('Harmony JSON5 introspection runs without modifying the host', async (t) => {
  const projectRoot = temp(t);
  const file = path.join(projectRoot, 'harmony/entry/src/main/module.json5');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const original = "{module:{name:'entry',requestPermissions:[{name:'existing',reason:'keep'}]}}";
  fs.writeFileSync(file, original);
  const cfg = plugins.withHarmonyPermissions({ name: 'Demo', slug: 'demo' }, ['existing', 'new']);
  const result = await plugins.compileModsAsync(cfg, {
    projectRoot,
    platforms: ['harmony'],
    introspect: true,
  });
  assert.equal(fs.readFileSync(file, 'utf8'), original);
  assert.deepEqual(result._internal.modResults.harmony.moduleJson5.module.requestPermissions, [
    { name: 'existing', reason: 'keep' },
    { name: 'new' },
  ]);
});

test('RNOH resolves the active HTTP bundle and ignores packaged rawfiles', () => {
  const ts = require('typescript');
  const src = fs.readFileSync(
    path.resolve(
      __dirname,
      '../../packages/@expo/metro-runtime/overlay/src/getDevServer.harmony.ts'
    ),
    'utf8'
  );
  const code = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const output = {};
  const NativeModules = {};
  require('node:vm').runInNewContext(code, {
    exports: output,
    URL,
    require: () => ({ NativeModules }),
  });
  assert.equal(output.default().bundleLoadedFromServer, false);
  NativeModules.SourceCode = { scriptURL: 'resource://RAWFILE/index.js' };
  assert.equal(output.default().url, '');
  const scriptURL = 'http://[::1]:8081/index.bundle?platform=harmony';
  NativeModules.SourceCode = { getConstants: () => ({ scriptURL }) };
  assert.equal(output.default().fullBundleUrl, scriptURL);
  assert.equal(output.default().url, 'http://[::1]:8081/');
});

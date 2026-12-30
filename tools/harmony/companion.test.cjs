const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { test } = require('node:test');
const { buildModule, definitions } = require('./companion/modules.cjs');
const { entry, plan, sync } = require('../../packages/@expo/cli/src/run/harmony/companion.cjs');
const { entryManifest, inventory } = require('./companion/pack.cjs');
const {
  withCompanionFiles,
} = require('../../packages/@expo/metro-config/build/harmonyResolver.js');
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
function write(file, o) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(o) + '\n');
}
function fixture(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'companion-fixture-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const app = path.join(root, 'apps', 'example'),
    store = path.join(root, 'node_modules');
  const dep = (name, extra = {}) =>
    write(path.join(store, name, 'package.json'), { name, version: '57.0.1', ...extra });
  const modules = {};
  for (const name of [
    'expo',
    'expo-modules-core',
    'expo-blur',
    'expo-image',
    'expo-image-loader',
  ]) {
    modules[name] = {
      name: '@expo-rnoh/' + name,
      version: '57.0.1',
      revision: '57.0.1-oh.1',
      native: true,
      plugin: false,
      files: [],
      integrity: 'sha512-' + Buffer.from(name).toString('base64'),
      requires: [],
    };
  }
  modules['expo-image'].requires.push('@expo-rnoh/expo-image-loader');
  const rnoh = '@react-native-oh/react-native-harmony';
  const catalog = {
    schema: 1,
    modules,
    reactNative: '0.86.3',
    runtime: { [rnoh]: '0.86.2', [rnoh + '-cli']: '0.86.2' },
  };
  const deps = {
    expo: 'npm:@expo-rnoh/expo@57.0.1-oh.1',
    'react-native': '0.86.3',
    'expo-image': '~57.0.1',
  };
  const manifest = path.join(app, 'package.json');
  write(manifest, { dependencies: deps });
  dep('expo', {
    name: '@expo-rnoh/expo',
    version: '57.0.1-oh.1',
    harmony: { alias: 'expo', companion: 1 },
    dependencies: { 'expo-modules-core': '~57.0.1' },
  });
  dep('react-native', { version: '0.86.3' });
  dep('expo-modules-core');
  dep('expo-image', { exports: { '.': './index.js' } });
  dep('expo-blur');
  const sdk = path.join(store, 'expo/harmony');
  write(path.join(sdk, 'catalog.json'), catalog);
  function provide(dir, key) {
    const r = modules[key];
    write(path.join(dir, 'package.json'), {
      name: r.name,
      version: r.revision,
      harmony: { companion: 1, upstream: key },
    });
    write(path.join(dir, 'harmony/library.har'), {});
  }
  provide(sdk, 'expo');
  const calls = [];
  function install(stage, frozen, offline) {
    calls.push({ frozen, offline });
    const { dependencies } = read(path.join(stage, 'package.json'));
    if (frozen) {
      for (const name of Object.keys(modules)) {
        const { name: pkg } = modules[name];
        if (dependencies[pkg]) provide(path.join(stage, 'node_modules', pkg), name);
      }
      write(path.join(stage, 'node_modules', rnoh, 'react_native_openharmony.har'), {});
    } else {
      const packages = { '': { dependencies } };
      for (const [name, version] of Object.entries(dependencies)) {
        const spec = Object.values(modules).find((x) => x.name === name);
        packages['node_modules/' + name] = {
          version: spec?.revision ?? version,
          integrity: spec?.integrity ?? 'sha512-fake',
          resolved: spec?.archive ? version : 'https://registry.example/fixture.tgz',
        };
      }
      write(path.join(stage, 'package-lock.json'), { lockfileVersion: 3, packages });
    }
  }
  return {
    root,
    app,
    store,
    dep,
    manifest,
    deps,
    modules,
    calls,
    install,
    options: { install, frozen: false, offline: false },
    lock: path.join(app, 'harmony-lock.json'),
    cache: path.join(app, '.expo/harmony'),
  };
}

test('entry retains the public API, official business dependencies and bin scripts', () => {
  const base = {
    name: 'expo',
    version: '57.0.1',
    bin: { expo: 'bin/cli' },
    files: ['ios', 'android', 'src'],
    main: 'src/Expo.ts',
    dependencies: {
      '@expo/cli': '~57.0.2',
      'expo-modules-core': '~57.0.1',
      'expo-asset': '~57.0.1',
    },
  };
  const pkgs = new Map(
    ['expo', '@expo/cli'].map((k, i) => [
      k,
      {
        pkg: {
          name: i ? '@expo-rnoh/cli' : '@expo-rnoh/expo',
          version: '57.0.' + (i + 1) + '-oh.3',
        },
      },
    ])
  );
  const out = entryManifest(base, pkgs);
  assert.equal(out.name, '@expo-rnoh/expo');
  assert.equal(out.version, pkgs.get('expo').pkg.version);
  assert.deepEqual(out.bin, base.bin);
  assert.equal(out.main, base.main);
  assert.deepEqual(out.dependencies, {
    ...base.dependencies,
    '@expo/cli': 'npm:@expo-rnoh/cli@57.0.2-oh.3',
  });
  assert.equal(base.dependencies['@expo/cli'], '~57.0.2');
  assert.throws(() => entryManifest({ ...base, version: '57.0.0' }, pkgs), /Wrong upstream/);
});
test('packing preserves each declared Harmony version, including the revision number', () => {
  const { npmVersion, upstreamVersion } = require('./companion/release-version.cjs');
  for (const version of ['57.0.35-oh.8', '57.0.3-oh.3', '0.20.17-oh.12']) {
    assert.equal(npmVersion(version), version);
    assert.equal(upstreamVersion(version), version.split('-')[0]);
  }
  for (const invalid of ['57.0.35', '57.0.35-oh.0', '57.0.35-companion.8', undefined]) {
    assert.throws(() => npmVersion(invalid), /Invalid native SDK version/);
  }
});
test('Harmony gesture imports stay with the adapter while Android and iOS keep app resolution', () => {
  const {
    createAutolinkingModuleResolver,
    _dependenciesToRegex,
  } = require('../../packages/@expo/cli/build/src/start/server/metro/createExpoAutolinkingResolver.js');
  const name = 'react-native-gesture-handler';
  const input = {
    moduleTestRe: _dependenciesToRegex([name]),
    resolvedModulePaths: { [name]: '/app/gesture-3/index.js' },
  };
  const resolver = createAutolinkingModuleResolver(
    { harmony: input, ios: input, android: input },
    {
      getStrictResolver:
        ({ originModulePath }) =>
        () => ({ type: 'sourceFile', filePath: originModulePath }),
    }
  );
  for (const request of [
    name,
    name + '/src/utils',
    name + '/src/components/gestureHandlerRootHOC',
  ]) {
    assert.equal(resolver({}, request, 'harmony'), null);
    for (const platform of ['ios', 'android'])
      assert.equal(resolver({}, request, platform).filePath, input.resolvedModulePaths[name]);
  }
});
test('Tabs gets the missing private 2.x gesture peer without editing the app', (t) => {
  const { app, dep } = fixture(t);
  const sdk = entry(app);
  const file = path.join(sdk.dir, 'harmony/catalog.json');
  const catalog = read(file);
  const adapter = '@react-native-ohos/react-native-gesture-handler';
  catalog.runtime[adapter] = '2.30.2';
  catalog.runtime['@react-native-ohos/react-native-screens'] = '4.9.1';
  catalog.gestureHandlerPeer = '2.30.0';
  write(file, catalog);
  const manifest = path.join(app, 'package.json'),
    p = read(manifest);
  p.dependencies['react-native-screens'] = '4.26.0';
  write(manifest, p);
  dep('react-native-screens', { version: '4.26.0' });
  const original = fs.readFileSync(manifest);
  const dependencies = () => plan(app, sdk).selection.dependencies;
  assert.equal(dependencies()[adapter], '2.30.2');
  assert.equal(dependencies()['react-native-gesture-handler'], '2.30.0');
  assert.deepEqual(fs.readFileSync(manifest), original);
  const filePath = path.join(
    sdk.dir,
    '../react-native-gesture-handler/src/components/gestureHandlerRootHOC.tsx'
  );
  dep('react-native-gesture-handler', { version: '2.32.0' });
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, '');
  assert.equal(dependencies()['react-native-gesture-handler'], undefined);
});
test('only the companion edition participates; existing SDK and legacy forks remain untouched', (t) => {
  const { app, dep, options, calls, cache } = fixture(t);
  for (const name of ['expo', '@expo-rnoh/expo']) {
    dep('expo', { name, harmony: { alias: 'expo' } });
    assert.equal(sync(app, options), undefined);
    assert.equal(fs.existsSync(cache), false);
    assert.equal(calls.length, 0);
  }
});
test('isolated install pairs private manifests, native transitive modules and only reachable dependencies', (t) => {
  const { app, manifest, store, options, calls, lock } = fixture(t);
  const files = [manifest, path.join(store, 'expo-image/package.json')];
  const before = files.map((file) => fs.readFileSync(file, 'utf8'));
  const index = sync(app, options);
  assert.deepEqual(Object.keys(index.modules), [
    'expo',
    'expo-image',
    'expo-image-loader',
    'expo-modules-core',
  ]);
  assert.equal(index.sources['expo-image'], path.join(store, 'expo-image'));
  assert.equal(read(lock).selection.dependencies['@expo-rnoh/expo-image'], '57.0.1-oh.1');
  assert.ok(!fs.readFileSync(lock, 'utf8').includes(app));
  assert.deepEqual(
    before,
    files.map((file) => fs.readFileSync(file, 'utf8'))
  );
  assert.equal(sync(app, options).root, index.root);
  assert.equal(calls.length, 2);
});
test('embedded companions select only reachable archives and verify them before install', (t) => {
  const { app, modules, store, options, calls, lock, cache } = fixture(t);
  const dir = path.join(store, 'expo/harmony');
  const config = read(path.join(dir, 'catalog.json'));
  const files = {};
  fs.mkdirSync(path.join(dir, 'companions'));
  for (const [key, spec] of Object.entries(modules)) {
    if (key === 'expo') continue;
    spec.archive = spec.name.slice(1).replace('/', '-') + '-' + spec.revision + '.tgz';
    spec.integrity =
      'sha512-' + require('node:crypto').createHash('sha512').update(key).digest('base64');
    files[key] = path.join(dir, 'companions', spec.archive);
    // The unused module is deliberately unavailable.
    if (key !== 'expo-blur') fs.writeFileSync(files[key], key);
  }
  write(path.join(dir, 'catalog.json'), { ...config, modules });
  sync(app, options);
  const state = read(lock);
  assert.equal(
    state.selection.dependencies['@expo-rnoh/expo-image'],
    'file:companions/' + modules['expo-image'].archive
  );
  assert.ok(!state.selection.dependencies['@expo-rnoh/expo-blur']);
  assert.deepEqual(
    Object.values(state.npm.packages).filter((p) => p.resolved?.startsWith('file:')).length,
    3
  );
  fs.renameSync(cache, cache + '.old');
  fs.writeFileSync(files['expo-image'], 'damaged');
  assert.throws(() => sync(app, { ...options, frozen: true }), /integrity mismatch/);
  assert.equal(calls.length, 2);
  assert.deepEqual(read(lock), state);
});
test('empty-cache frozen recovery needs no new resolution or lockfile mutation', (t) => {
  const { app, cache, options, calls, lock } = fixture(t);
  sync(app, options);
  const original = fs.readFileSync(lock, 'utf8');
  fs.renameSync(cache, cache + '-previous');
  assert.throws(() => sync(app, { ...options, noInstall: true }), /not installed/);
  sync(app, { ...options, frozen: true, offline: true });
  assert.equal(calls.length, 3);
  assert.deepEqual(calls[2], { frozen: true, offline: true });
  assert.equal(fs.readFileSync(lock, 'utf8'), original);
});
test('check is read-only, CI rejects drift, a failed upgrade leaves the last index usable', (t) => {
  const { app, manifest, deps, lock, cache, options, calls, install } = fixture(t);
  assert.throws(() => sync(app, { ...options, check: true }), /lock/);
  assert.equal(fs.existsSync(cache), false);
  const first = sync(app, options);
  const before = fs.readFileSync(lock, 'utf8');
  write(manifest, { dependencies: { ...deps, 'expo-blur': '~57.0.1' } });
  assert.throws(() => sync(app, { ...options, frozen: true }), /lock/);
  assert.equal(calls.length, 2);
  assert.throws(
    () =>
      sync(app, {
        ...options,
        install(stage, frozen, offline) {
          if (frozen) throw new Error('network disconnected');
          install(stage, frozen, offline);
        },
      }),
    /disconnected/
  );
  assert.equal(fs.readFileSync(lock, 'utf8'), before);
  assert.equal(read(path.join(cache, 'resolution.json')).root, first.root);
  assert.ok(sync(app, options).modules['expo-blur']);
  write(manifest, { dependencies: deps });
  assert.equal(sync(app, options).root, first.root);
});
test('fail early for unsupported versions and a mismatched companion integrity', (t) => {
  const { app, dep, lock, options } = fixture(t);
  sync(app, options);
  const bad = read(lock);
  bad.npm.packages['node_modules/@expo-rnoh/expo-image'].integrity = 'sha512-different';
  write(lock, bad);
  assert.throws(() => sync(app, options), /integrity/);
  dep('expo-image', { version: '58.0.1' });
  assert.throws(() => plan(app, entry(app)), /expo-image@58.0.1/);
});
test('Metro switches only Harmony files and preserves explicit iOS delegation', (t) => {
  const { app, store } = fixture(t);
  const source = path.join(store, 'expo-symbols'),
    dir = path.join(app, 'companion');
  const file = path.join(dir, 'overlay/build/materialImageSource.harmony.js');
  const ctx = { originModulePath: path.join(source, 'build/index.js') };
  const seen = [];
  const resolve = withCompanionFiles(
    (context, name, platform) => {
      seen.push([context.originModulePath, name, platform]);
      return {
        type: 'sourceFile',
        filePath: path.join(source, 'build/materialImageSource.ios.js'),
      };
    },
    {
      root: path.join(app, '.expo/harmony/hash'),
      modules: {
        'expo-symbols': {
          source,
          dir,
          files: ['build/materialImageSource.harmony.js', 'build/helper.js'],
        },
      },
    }
  );
  for (const platform of ['ios', 'android', 'web']) {
    assert.notEqual(resolve(ctx, './materialImageSource', platform).filePath, file);
    assert.equal(seen.at(-1)[0], ctx.originModulePath);
  }
  assert.equal(resolve(ctx, './materialImageSource', 'harmony').filePath, file);
  assert.equal(
    resolve({ originModulePath: file }, './helper', 'harmony').filePath,
    path.join(dir, 'overlay/build/helper.js')
  );
  assert.equal(
    resolve({ originModulePath: file }, './materialImageSource.ios', 'harmony').filePath,
    path.join(source, 'build/materialImageSource.ios.js')
  );
  assert.equal(seen.at(-1)[0], path.join(source, 'build/materialImageSource.harmony.js'));
});
test('no mobile sources, fixtures or declarations in JS overlays', (t) => {
  const { root } = fixture(t);
  const files = [
    'android/Native.kt',
    'ios/View.swift',
    'src/Button.android.tsx',
    'src/Button.harmony.tsx',
    'src/Button.web.tsx',
    'src/Button.d.ts',
    'src/__tests__/Test.ts',
    'src/Button.tsx',
  ];
  for (const f of files) write(path.join(root, 'overlay', f), {});
  const def = {
    dir: root,
    pkg: { name: '@expo-rnoh/widget', version: '57.0.1-oh.1' },
    h: { upstream: 'widget', version: '57.0.1', overlay: [] },
  };
  const out = path.join(root, 'out');
  for (const file of [
    ...files,
    '../secret.ts',
    'src/../../secret.ts',
    'src/node_modules/dep/index.ts',
  ]) {
    def.h.overlay = [file];
    if (['src/Button.harmony.tsx', 'src/Button.tsx'].includes(file))
      assert.deepEqual(buildModule(def, out).files, [file]);
    else
      assert.throws(
        () => buildModule(def, out),
        /Unexpected Harmony overlay|Invalid companion file/
      );
  }
});

test('the SDK 57 companion list is explicit, versioned and separate from the CLI and upstream packages', () => {
  const packages = inventory();
  const modules = definitions(packages);
  const business = [...modules].filter(([name]) => name !== 'expo');
  assert.equal(business.length, 93);
  assert.equal(business.filter(([_, v]) => v.h.native).length, 84);
  assert.equal(business.filter(([_, v]) => v.h.plugin).length, 30);
  const sdkDirectories = {
    '@expo/app-integrity': 'expo-app-integrity',
    '@expo/html-elements': 'html-elements',
    '@expo/ui': 'expo-ui',
  };
  for (const [name, mod] of business) {
    assert.equal(mod.pkg.private, undefined, name);
    assert.equal(mod.pkg.publishConfig.access, 'public', name);
    assert.equal(mod.pkg.peerDependencies[name], mod.h.version, name);
    assert.equal(mod.pkg.devDependencies[name], mod.h.version, name);
    for (const cmd of ['prepack', 'harmony:build', 'harmony:clean'])
      assert.ok(fs.existsSync(path.resolve(mod.dir, mod.pkg.scripts[cmd].split(' ')[1])), name);
    if (mod.h.native) {
      for (const dep of Object.keys(
        read(path.join(mod.dir, 'harmony/library/oh-package.json5')).dependencies ?? {}
      )) {
        if (!dep.startsWith('@expo-rnoh/')) continue;
        const peer = business.find(([, d]) => d.pkg.name === dep)[1];
        assert.equal(mod.pkg.peerDependencies[dep], peer.pkg.version, name);
        assert.equal(mod.pkg.devDependencies[dep], peer.pkg.version, name);
      }
    }
    assert.equal(mod.pkg.harmony.upstream, name);
    assert.ok(!packages.has(name));
    assert.equal(mod.h.version, mod.pkg.version.split('-oh.')[0]);
    assert.equal(
      fs.realpathSync(mod.dir),
      path.resolve(__dirname, '../../packages', sdkDirectories[name] ?? name)
    );
    assert.ok(
      !mod.pkg.files.some((f) => /^(?:ios|android|src|build)(?:\/|$)/.test(f)),
      name + ' must not publish ios/android/src/build'
    );
    for (const relative of mod.h.overlay ?? [])
      assert.ok(fs.existsSync(path.join(mod.dir, 'overlay', relative)), name + ' ' + relative);
    if (mod.h.plugin)
      assert.doesNotMatch(
        fs.readFileSync(path.join(mod.dir, 'app.plugin.js'), 'utf8'),
        /withInfoPlist|withGradleProperties|AndroidConfig|IOSConfig|withPodfileProperties/
      );
  }
  assert.deepEqual(modules.get('expo-blur').h.overlay, undefined);
  assert.ok(modules.get('expo-image').h.overlay.includes('src/ExpoImage.harmony.tsx'));
  assert.ok(!modules.has('@expo/cli'));
});

test('Expo autolinks using the SDK root manifest without a nested package.json', async (t) => {
  const { root } = fixture(t);
  const {
    resolveModuleAsync,
  } = require('../../packages/expo-modules-autolinking/build/platforms/harmony');
  const sdk = path.join(root, 'expo');
  const dir = path.join(sdk, 'harmony');
  write(path.join(sdk, 'package.json'), {
    name: '@expo-rnoh/expo',
    harmony: { alias: 'expo', companion: 1 },
  });
  write(path.join(dir, 'harmony/library/oh-package.json5'), {
    name: '@expo-rnoh/expo',
    version: '57.0.34-oh.7',
  });
  const module = await resolveModuleAsync('expo', {
    path: dir,
    config: { rawConfig: { harmony: { modules: [] } } },
  });
  assert.equal(module.packageName, 'expo');
  assert.equal(module.harPath, path.join(dir, 'harmony/library.har'));
  assert.ok(!fs.existsSync(path.join(dir, 'package.json')));
});

test('a standalone build produces identical archives and ignores undeclared files and stale generated JS', (t) => {
  const { root } = fixture(t);
  const { buildWorkspace } = require('./companion/workspace.cjs');
  const out = path.join(root, 'dist');
  const pkg = path.join(root, 'packages', 'demo');
  write(path.join(root, 'modules.json'), { demo: 'demo' });
  write(path.join(pkg, 'package.json'), {
    name: '@expo-rnoh/demo',
    files: ['overlay/src/index.harmony.ts', 'overlay/build/index.harmony.js'],
    peerDependencies: { demo: '57.0.0' },
    publishConfig: { access: 'public' },
    version: '57.0.0-oh.1',
    harmony: {
      upstream: 'demo',
      version: '57.0.0',
      companion: 1,
      overlay: ['src/index.harmony.ts'],
      compile: 'esm',
    },
  });
  const src = path.join(pkg, 'overlay', 'src', 'index.harmony.ts');
  fs.mkdirSync(path.dirname(src), { recursive: true });
  fs.writeFileSync(src, 'export const color: string = "blue";');
  const digest = () => buildWorkspace(root, out)['@expo-rnoh/demo'].integrity;
  const first = digest();
  write(path.join(pkg, 'android/other.json'), {});
  write(path.join(pkg, 'overlay/build/index.harmony.js'), { stale: true });
  write(path.join(pkg, 'overlay/src/extra.ts'), {});
  assert.equal(digest(), first);
  fs.writeFileSync(src, 'export const color: string = "green";');
  assert.notEqual(digest(), first);
  assert.throws(() => buildWorkspace(root, out, ['absent']), /Unknown companion/);
});

test('a moved app cannot reuse plugin links into a previous installation', (t) => {
  const { app, store, options, lock } = fixture(t);
  const first = sync(app, options);
  const previous = fs.readFileSync(lock, 'utf8');
  const image = path.join(store, 'expo-image');
  const target = path.join(store, 'nested', 'expo-image');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.renameSync(image, target);
  fs.symlinkSync(target, image, 'junction');
  const next = sync(app, { ...options, frozen: true });
  assert.equal(next.sources['expo-image'], target);
  assert.equal(first.root, next.root);
  assert.equal(fs.readFileSync(lock, 'utf8'), previous);
});

test('hidden pnpm directories use the same visible rawfile URL in the Harmony transform and copy steps', async (t) => {
  const {
    getUniversalAssetData,
  } = require('../../packages/@expo/metro-config/build/transform-worker/getAssets.js');
  const { root } = fixture(t);
  const file = path.join(root, 'AntDesign.ttf');
  fs.writeFileSync(file, 'asset');
  const resolve = async (base, platform = 'harmony', folder = '.pnpm/icons', hosted = false) =>
    (
      await getUniversalAssetData(
        file,
        '../../node_modules/' + folder + '/AntDesign.ttf',
        [],
        platform,
        base,
        hosted
      )
    ).httpServerLocation;
  const exported = '/assets?export_path=/assets';
  const fromJs = await resolve(exported);
  assert.match(fromJs, /^\/assets\/harmony-[0-9a-f]{64}$/);
  assert.equal(await resolve('/assets'), fromJs);
  assert.notEqual(await resolve(exported, 'harmony', '.pnpm/other'), fromJs);
  assert.equal(await resolve(exported, 'harmony', 'icons'), '/assets/__node_modules/icons');
  for (const platform of ['ios', 'android', 'web'])
    assert.match(await resolve(exported, platform), /\.pnpm/);
  assert.match(await resolve('/assets/?unstable_path=.'), /unstable_path/);
  assert.match(await resolve(exported, 'harmony', '.pnpm/icons', true), /\.pnpm/);
});

test('the workspace reads each SDK implementation under packages/ and keeps application dependencies official', () => {
  const app = path.resolve(__dirname, '../../apps/expo-example');
  const graph = require('./companion/local.cjs')(app);
  const entries = require('./companion/modules.json');
  const manifest = read(path.join(app, 'package.json'));
  for (const [name, key] of Object.entries(entries)) {
    const item = graph.modules[name];
    assert.equal(item.dir, path.resolve(__dirname, '../../packages', key), name);
    const original = read(path.join(item.source, 'package.json'));
    assert.equal(original.name, name);
    assert.equal(original.version, item.version);
    assert.ok(!item.source.startsWith(item.dir + path.sep));
    if (manifest.dependencies[name]) assert.equal(manifest.dependencies[name], item.version);
  }
});

test('adding and removing embedded packages only touches the changed companions, with rollback', (t) => {
  const { app, cache, manifest, deps, options, install, store, modules, lock } = fixture(t);
  const sdk = path.join(store, 'expo/harmony');
  const catalog = read(path.join(sdk, 'catalog.json'));
  fs.mkdirSync(path.join(sdk, 'companions'));
  for (const [key, spec] of Object.entries(modules)) {
    if (key === 'expo') continue;
    spec.archive = spec.name.slice(1).replace('/', '-') + '-' + spec.revision + '.tgz';
    spec.integrity =
      'sha512-' + require('node:crypto').createHash('sha512').update(key).digest('base64');
    fs.writeFileSync(path.join(sdk, 'companions', spec.archive), key);
  }
  write(path.join(sdk, 'catalog.json'), { ...catalog, modules });
  const initial = sync(app, options);
  const root = path.join(app, '.expo/node_modules');
  const runtime = path.join(
    root,
    '@react-native-oh/react-native-harmony/react_native_openharmony.har'
  );
  const image = path.join(root, '@expo-rnoh/expo-image/harmony/library.har');
  const blur = path.join(root, '@expo-rnoh/expo-blur');
  const ids = () => [root, runtime, image].map((f) => fs.statSync(f).ino);
  const first = ids();
  const original = read(lock);
  assert.equal(initial.root, path.dirname(root));
  const installs = [];
  let broken = true;
  const update = () =>
    sync(app, {
      ...options,
      install(stage, frozen, offline) {
        const requested = Object.keys(read(path.join(stage, 'package.json')).dependencies);
        installs.push(requested);
        assert.ok(offline);
        install(stage, frozen, offline);
        if (frozen && broken)
          fs.unlinkSync(path.join(stage, 'node_modules/@expo-rnoh/expo-blur/harmony/library.har'));
      },
    });
  write(manifest, { dependencies: { ...deps, 'expo-blur': '~57.0.1' } });
  assert.throws(update, /library.har/);
  assert.deepEqual(read(lock), original);
  assert.deepEqual(read(path.join(cache, 'resolution.json')), initial);
  assert.ok(!fs.existsSync(blur));
  assert.deepEqual(ids(), first);
  broken = false;
  update();
  assert.ok(fs.existsSync(blur));
  assert.deepEqual(ids(), first);
  const count = installs.length;
  write(manifest, { dependencies: deps });
  update();
  assert.ok(!fs.existsSync(blur));
  assert.deepEqual(read(lock), original);
  assert.equal(installs.length, count);
  assert.ok(count > 0);
  for (const names of installs) assert.deepEqual(names, ['@expo-rnoh/expo-blur']);
  assert.deepEqual(ids(), first);
  assert.deepEqual(fs.readdirSync(cache), ['resolution.json']);
});

test('cache migration protects referenced trees, foreign directories and links', (t) => {
  const { app, cache, options } = fixture(t);
  const { pruneLegacy } = require('../../packages/@expo/cli/src/run/harmony/companion-cache.cjs');
  const active = 'a'.repeat(64),
    unused = 'b'.repeat(64),
    foreign = 'c'.repeat(64);
  const files = ['harmony/entry/oh-package.json5', 'harmony/entry/oh-package-lock.json5'];
  for (const key of [active, unused, foreign]) {
    const dir = path.join(cache, key);
    write(path.join(dir, 'package.json'), {
      name: key === foreign ? 'different' : 'expo-harmony-dependencies',
      private: true,
      dependencies: { '@react-native-oh/react-native-harmony': '0.86.2' },
    });
    write(path.join(dir, 'package-lock.json'), {});
    fs.mkdirSync(path.join(dir, 'node_modules'));
  }
  fs.symlinkSync(path.join(cache, foreign), path.join(cache, 'd'.repeat(64)), 'junction');
  for (const file of files) write(path.join(app, file), { har: active + '/node_modules' });
  sync(app, options);
  assert.ok(!fs.existsSync(path.join(cache, unused)));
  write(path.join(app, files[0]), {});
  pruneLegacy(app);
  assert.ok(fs.existsSync(path.join(cache, active)));
  write(path.join(app, files[1]), {});
  pruneLegacy(app);
  assert.ok(!fs.existsSync(path.join(cache, active)));
  assert.ok(fs.existsSync(path.join(cache, foreign)));
  assert.ok(fs.lstatSync(path.join(cache, 'd'.repeat(64))).isSymbolicLink());
});

test('unmanaged .expo/node_modules is never overwritten', (t) => {
  const { app, options, calls } = fixture(t);
  const file = path.join(app, '.expo/node_modules/keep/package.json');
  write(file, { name: 'keep' });
  assert.throws(() => sync(app, options), /unmanaged/);
  assert.equal(read(file).name, 'keep');
  assert.equal(calls.length, 0);
});

test('npm shared packages must resolve the same complete dependency graph', (t) => {
  const { app, root } = fixture(t);
  const {
    share,
    validLinks,
  } = require('../../packages/@expo/cli/src/run/harmony/companion-cache.cjs');
  const stage = path.join(root, 'stage');
  const packages = {};
  for (const [name, dependencies] of Object.entries({
    same: { leaf: '1' },
    leaf: {},
    different: {},
    parent: { different: '1' },
    nested: {},
    peer: {},
  })) {
    const key = 'node_modules/' + name;
    const pkg = {
      name,
      version: '1.0.0',
      dependencies,
      ...(name === 'peer' ? { peerDependencies: { react: '*' } } : {}),
    };
    for (const base of [stage, app]) write(path.join(base, key, 'package.json'), pkg);
    packages[key] = { ...pkg, integrity: 'sha512-' + name };
  }
  const lock = { selection: { dependencies: {} }, npm: { packages } };
  const appLock = structuredClone(lock.npm);
  appLock.packages['node_modules/different'].integrity = 'sha512-different-archive';
  write(path.join(app, 'package-lock.json'), appLock);
  write(path.join(stage, 'node_modules/nested/node_modules/private/package.json'), {});
  const links = share(app, stage, lock);
  assert.deepEqual(links, ['node_modules/leaf', 'node_modules/same']);
  assert.ok(validLinks(app, stage, lock, links));
  write(path.join(app, 'node_modules/leaf/package.json'), { name: 'leaf', version: '2.0.0' });
  assert.ok(!validLinks(app, stage, lock, links));
});

test('selects @oh-rn/react-native-screens and skips duplicating an outer explicit copy', (t) => {
  const { app, dep } = fixture(t);
  const sdk = entry(app);
  const catalogFile = path.join(sdk.dir, 'harmony/catalog.json');
  const catalog = read(catalogFile);
  catalog.runtime['@oh-rn/react-native-screens'] = '4.26.2-oh.4';
  catalog.runtime['@react-native-ohos/react-native-gesture-handler'] = '2.30.2';
  catalog.gestureHandlerPeer = '2.30.0';
  write(catalogFile, catalog);
  const manifest = path.join(app, 'package.json');
  const p = read(manifest);
  p.dependencies['react-native-screens'] = '4.26.2';
  write(manifest, p);
  dep('react-native-screens', { version: '4.26.2' });
  const deps1 = plan(app, sdk).selection.dependencies;
  assert.equal(deps1['@oh-rn/react-native-screens'], '4.26.2-oh.4');
  assert.equal(deps1['@react-native-ohos/react-native-gesture-handler'], '2.30.2');
  p.dependencies['@oh-rn/react-native-screens'] = '4.26.2-oh.4';
  write(manifest, p);
  dep('@oh-rn/react-native-screens', {
    name: '@oh-rn/react-native-screens',
    version: '4.26.2-oh.4',
    harmony: { alias: 'react-native-screens', autolinking: { cmakeLibraryTargetName: 'screens' } },
  });
  const deps2 = plan(app, sdk).selection.dependencies;
  assert.equal(deps2['@oh-rn/react-native-screens'], undefined);
  assert.equal(deps2['@react-native-ohos/react-native-gesture-handler'], '2.30.2');
});

test('recovers a stale .sync lock left behind by a dead process', (t) => {
  const { app, options, cache } = fixture(t);
  const guard = path.join(cache, '.sync');
  write(path.join(guard, 'owner.json'), { pid: 999999, startedAt: Date.now() - 60000 });
  const index = sync(app, options);
  assert.ok(index?.modules?.expo);
  assert.equal(fs.existsSync(guard), false);
});

test('rnoh-packages auto-discovers @oh-rn adapters from the isolated companion runtime', (t) => {
  const { app, root, store, dep, options } = fixture(t);
  const linkRnoh = require('../../packages/@expo/cli/src/run/harmony/rnoh-packages.cjs');
  const sdkDir = path.join(store, 'expo/harmony');
  fs.copyFileSync(
    path.resolve(__dirname, '../../packages/@expo/cli/src/run/harmony/companion-index.cjs'),
    path.join(sdkDir, 'companion-index.cjs')
  );
  const catalogFile = path.join(sdkDir, 'catalog.json');
  const catalog = read(catalogFile);
  catalog.runtime['@oh-rn/react-native-screens'] = '4.26.2-oh.4';
  write(catalogFile, catalog);
  const manifest = path.join(app, 'package.json');
  const p = read(manifest);
  p.dependencies['react-native-screens'] = '4.26.2';
  write(manifest, p);
  dep('react-native-screens', { version: '4.26.2' });
  sync(app, options);
  const screensDir = path.join(app, '.expo/node_modules/@oh-rn/react-native-screens');
  const har = path.join(screensDir, 'harmony/screens.har');
  fs.mkdirSync(path.dirname(har), { recursive: true });
  fs.writeFileSync(har, '');
  write(path.join(screensDir, 'package.json'), {
    name: '@oh-rn/react-native-screens',
    version: '4.26.2-oh.4',
    harmony: {
      alias: 'react-native-screens',
      autolinking: {
        cmakeLibraryTargetName: 'screens',
        ohPackageName: '@oh-rn/react-native-screens',
        etsPackageClassName: 'ScreensPackage',
        cppPackageClassName: 'ScreensPackage',
      },
    },
  });
  const dest = path.join(root, 'host');
  const cpp = path.join(dest, 'entry/src/main/cpp');
  const ets = path.join(dest, 'entry/src/main/ets');
  fs.mkdirSync(cpp, { recursive: true });
  fs.mkdirSync(ets, { recursive: true });
  fs.writeFileSync(path.join(cpp, 'PackageProvider.cpp'), 'return {std::make_shared<ExpoPackage>(ctx)};\n');
  const modules = linkRnoh(app, dest);
  assert.equal(modules['@oh-rn/react-native-screens'], har);
  assert.match(fs.readFileSync(path.join(ets, 'Extras.ets'), 'utf8'), /ScreensPackage/);
  assert.match(fs.readFileSync(path.join(cpp, 'Extras.cmake'), 'utf8'), /screens/);
});

test('autolinking prefers outer @expo-rnoh companion without duplicating the index entry', async (t) => {
  const { app, store, dep, options } = fixture(t);
  const { findModulesAsync } = require('../../packages/expo-modules-autolinking/build/autolinking/findModules');
  const sdkDir = path.join(store, 'expo/harmony');
  fs.copyFileSync(
    path.resolve(__dirname, '../../packages/@expo/cli/src/run/harmony/companion-index.cjs'),
    path.join(sdkDir, 'companion-index.cjs')
  );
  const manifest = path.join(app, 'package.json');
  const p = read(manifest);
  p.dependencies['expo-blur'] = '~57.0.1';
  p.dependencies['@expo-rnoh/expo-blur'] = '57.0.1-oh.1';
  write(manifest, p);
  const outerBlur = path.join(store, '@expo-rnoh/expo-blur');
  write(path.join(outerBlur, 'package.json'), {
    name: '@expo-rnoh/expo-blur',
    version: '57.0.1-oh.1',
    harmony: { companion: 1, upstream: 'expo-blur', version: '57.0.1', native: true },
  });
  write(path.join(outerBlur, 'expo-module.config.json'), {
    platforms: ['harmony'],
    harmony: { modules: ['BlurModule'] },
  });
  dep('expo-blur', { version: '57.0.1' });
  sync(app, options);
  for (const dir of [
    sdkDir,
    path.join(app, '.expo/node_modules/@expo-rnoh/expo-modules-core'),
    path.join(app, '.expo/node_modules/@expo-rnoh/expo-image'),
    path.join(app, '.expo/node_modules/@expo-rnoh/expo-image-loader'),
  ]) {
    write(path.join(dir, 'expo-module.config.json'), {
      platforms: ['harmony'],
      harmony: { modules: [] },
    });
  }
  const found = await findModulesAsync({
    appRoot: app,
    autolinkingOptions: {
      platform: 'harmony',
      searchPaths: [],
      exclude: [],
      nativeModulesDir: null,
      legacy_shallowReactNativeLinking: false,
      flags: {},
    },
  });
  assert.equal(found['expo-blur']?.path, outerBlur);
  assert.equal(found['@expo-rnoh/expo-blur'], undefined);
  assert.equal(Object.keys(found).filter((k) => k.includes('blur')).length, 1);
});

test('harmony.exports resolves Harmony-only subpaths without affecting iOS or Android', (t) => {
  const { root } = fixture(t);
  const upstream = path.join(root, 'upstream-ui');
  const companion = path.join(root, 'companion-ui');
  const arkIndex = path.join(companion, 'overlay/src/ark-ui/index.tsx');
  const arkMods = path.join(companion, 'overlay/src/ark-ui/modifiers/index.ts');
  const arkBtn = path.join(companion, 'overlay/src/ark-ui/components/Button/index.tsx');
  for (const file of [arkIndex, arkMods, arkBtn]) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, 'export {};\n');
  }
  fs.mkdirSync(upstream, { recursive: true });
  const fallbackCalls = [];
  const baseResolve = (context, name, platform) => {
    fallbackCalls.push({ name, platform });
    return { type: 'sourceFile', filePath: '/upstream/' + name + '.' + platform };
  };
  const resolver = withCompanionFiles(baseResolve, {
    root,
    modules: {
      '@expo/ui': {
        source: upstream,
        dir: companion,
        files: [
          'src/ark-ui/index.tsx',
          'src/ark-ui/modifiers/index.ts',
          'src/ark-ui/components/Button/index.tsx',
        ],
        exports: {
          './ark-ui': 'src/ark-ui/index.tsx',
          './ark-ui/modifiers': 'src/ark-ui/modifiers/index.ts',
        },
      },
    },
  });
  assert.equal(
    resolver({ originModulePath: path.join(root, 'App.tsx') }, '@expo/ui/ark-ui', 'harmony').filePath,
    arkIndex
  );
  assert.equal(
    resolver({ originModulePath: path.join(root, 'App.tsx') }, '@expo/ui/ark-ui/modifiers', 'harmony')
      .filePath,
    arkMods
  );
  assert.equal(
    resolver({ originModulePath: arkIndex }, './components/Button', 'harmony').filePath,
    arkBtn
  );
  for (const platform of ['ios', 'android', 'web']) {
    assert.equal(
      resolver({ originModulePath: path.join(root, 'App.tsx') }, '@expo/ui/ark-ui', platform).filePath,
      '/upstream/@expo/ui/ark-ui.' + platform
    );
  }
  assert.equal(fallbackCalls.length, 3);
});

test('writeTypes emits both augmentation and ambient module declarations for one companion', (t) => {
  const { root, app } = fixture(t);
  const { writeTypes } = require('../../packages/@expo/cli/src/run/harmony/companion.cjs');
  const { validatePackage } = require('./companion/modules.cjs');
  const pkgDir = path.join(root, 'ui-companion');
  const overlayFile = path.join(pkgDir, 'overlay/src/ark-ui/index.tsx');
  fs.mkdirSync(path.dirname(overlayFile), { recursive: true });
  fs.writeFileSync(overlayFile, 'export const Host = () => null;\n');
  fs.writeFileSync(
    path.join(pkgDir, 'harmony.d.ts'),
    "import '@expo/ui';\ndeclare module '@expo/ui' { interface Extra { harmony?: string; } }\n"
  );
  fs.writeFileSync(
    path.join(pkgDir, 'harmony-modules.d.ts'),
    "declare module '@expo/ui/ark-ui' { export const Host: () => null; }\n"
  );
  const pkg = {
    name: '@expo-rnoh/ui',
    version: '57.0.26-oh.8',
    publishConfig: { access: 'public' },
    files: ['harmony.d.ts', 'harmony-modules.d.ts', 'overlay/src/ark-ui/index.tsx'],
    peerDependencies: { '@expo/ui': '57.0.26' },
    harmony: {
      companion: 1,
      upstream: '@expo/ui',
      version: '57.0.26',
      overlay: ['src/ark-ui/index.tsx'],
      exports: { './ark-ui': 'src/ark-ui/index.tsx' },
      types: true,
      moduleTypes: true,
    },
  };
  validatePackage({ dir: pkgDir, pkg, h: pkg.harmony }, '@expo/ui', '@expo-rnoh');
  assert.throws(
    () =>
      validatePackage(
        {
          dir: pkgDir,
          pkg,
          h: { ...pkg.harmony, exports: { './ark-ui': 'src/missing.tsx' } },
        },
        '@expo/ui',
        '@expo-rnoh'
      ),
    /Invalid companion export/
  );
  writeTypes(
    app,
    null,
    { '@expo/ui': { types: 'harmony.d.ts', moduleTypes: 'harmony-modules.d.ts', dir: pkgDir } },
    (item) => item.dir
  );
  assert.match(
    fs.readFileSync(path.join(app, '.expo/types/expo-harmony.d.ts'), 'utf8'),
    /interface Extra/
  );
  assert.match(
    fs.readFileSync(path.join(app, '.expo/types/expo-harmony-modules.d.ts'), 'utf8'),
    /declare module '@expo\/ui\/ark-ui'/
  );
});

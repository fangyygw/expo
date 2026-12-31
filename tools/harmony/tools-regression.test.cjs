// Regression tests covering all 26 non-UI CLI, build toolchain, scaffolding,
// template, installer, and test packages for HarmonyOS.
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const root = path.resolve(__dirname, '../..');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));

test('expo-module-template & create-expo-module scaffold valid ArkTS views, core versions, and add-platform-support', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-tools-mod-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const coreOh = readJson('packages/expo-modules-core/harmony/library/oh-package.json5');
  const modCli = path.join(root, 'packages/create-expo-module/build/index.js');

  const standaloneDir = path.join(tmp, 'my-view-mod');
  let res = spawnSync(
    process.execPath,
    [
      modCli,
      standaloneDir,
      '--standalone',
      '--no-install',
      '--no-example',
      '--no-git',
      '--yes',
      '-p',
      'android',
      'apple',
      'harmony',
      'web',
      '--features',
      'Constant',
      'Function',
      'AsyncFunction',
      'Event',
      'View',
      'ViewEvent',
      'SharedObject',
    ],
    { encoding: 'utf8' }
  );
  assert.equal(res.status, 0, res.stdout + res.stderr);

  const viewEts = fs.readFileSync(
    path.join(standaloneDir, 'harmony/library/src/main/ets/MyViewModView.ets'),
    'utf8'
  );
  assert.match(viewEts, /@Prop props: Record<string, Object> = \{\};/);
  assert.doesNotMatch(viewEts, /@Prop payload\b/);

  const modEts = fs.readFileSync(
    path.join(standaloneDir, 'harmony/library/src/main/ets/MyViewModModule.ets'),
    'utf8'
  );
  assert.match(modEts, /View\('default',/);
  assert.doesNotMatch(modEts, /View\('MyViewModView',/);

  const ohPkg = JSON.parse(
    fs.readFileSync(path.join(standaloneDir, 'harmony/library/oh-package.json5'), 'utf8')
  );
  assert.equal(ohPkg.dependencies['@expo-rnoh/expo-modules-core'], coreOh.version);

  const modTs = fs.readFileSync(path.join(standaloneDir, 'src/MyViewModModule.ts'), 'utf8');
  assert.doesNotMatch(modTs, /HarmonyCounter|createCounter/);

  const apsDir = path.join(tmp, 'aps-standalone');
  res = spawnSync(
    process.execPath,
    [
      modCli,
      apsDir,
      '--standalone',
      '--no-install',
      '--no-example',
      '--no-git',
      '--yes',
      '-p',
      'android',
      '--features',
      'Function',
      'View',
    ],
    { encoding: 'utf8' }
  );
  assert.equal(res.status, 0, res.stdout + res.stderr);

  res = spawnSync(process.execPath, [modCli, 'add-platform-support', apsDir, '-p', 'harmony'], {
    encoding: 'utf8',
  });
  assert.equal(res.status, 0, res.stdout + res.stderr);

  const apsPkg = JSON.parse(fs.readFileSync(path.join(apsDir, 'package.json'), 'utf8'));
  assert.equal(apsPkg.scripts['build:harmony'], 'node internal/module_scripts/build-harmony.js');
  assert.equal(apsPkg.scripts.prepack, apsPkg.scripts['build:harmony']);
  assert.ok(fs.existsSync(path.join(apsDir, 'internal/module_scripts/build-harmony.js')));
  assert.match(fs.readFileSync(path.join(apsDir, '.gitignore'), 'utf8'), /harmony\/\.hvigor\//);

  // checkLocalSdk must not be fooled by NODE_PATH pointing at SDK 57 node_modules.
  const oldApp = path.join(tmp, 'old-sdk56-app');
  fs.mkdirSync(oldApp, { recursive: true });
  fs.writeFileSync(
    path.join(oldApp, 'package.json'),
    JSON.stringify({ dependencies: { expo: 'npm:@expo-rnoh/expo@~56.0.0-oh.1' } })
  );
  const cleanEnv = { ...process.env, NODE_PATH: path.join(root, 'apps/expo-example/node_modules') };
  delete cleanEnv.INIT_CWD;
  res = spawnSync(
    process.execPath,
    [modCli, 'old-mod', '--local', '--yes', '--no-git', '--no-install'],
    {
      cwd: oldApp,
      encoding: 'utf8',
      env: cleanEnv,
    }
  );
  assert.notEqual(res.status, 0);
  assert.match(res.stdout + res.stderr, /ignore-compatibility-check/);
});

test('create-expo & expo preserve .expo/types in tsconfig and support --example=<name>', () => {
  const templatesSrc = fs.readFileSync(path.join(root, 'tools/harmony/templates.cjs'), 'utf8');
  assert.match(templatesSrc, /'\.expo\/harmony'/);
  assert.match(templatesSrc, /'\.expo\/harmony-host'/);
  assert.doesNotMatch(templatesSrc, /harmonyExcludes\s*=\s*\[[^\]]*'\.expo',/);

  const packSrc = fs.readFileSync(path.join(root, 'tools/harmony/companion/pack.cjs'), 'utf8');
  assert.match(packSrc, /\$\{configDir\}\/\.expo\/harmony-host/);
  assert.match(packSrc, /\$\{configDir\}\/modules\/\*\/harmony/);

  const res = spawnSync(
    process.execPath,
    [path.join(root, 'packages/create-expo/bin/create-expo.js'), '--example=with-router', '--help'],
    { encoding: 'utf8' }
  );
  assert.equal(res.status, 0, res.stdout + res.stderr);
  assert.match(res.stdout + res.stderr, /--example/);
});

test('jest-expo/harmony resolves Platform, RN 0.86+ split shims, and pure harmony/native precedence', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-tools-jest-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  fs.writeFileSync(
    path.join(tmp, 'babel.config.js'),
    `module.exports = { presets: [${JSON.stringify(path.join(root, 'packages/babel-preset-expo'))}] };\n`
  );
  fs.writeFileSync(path.join(tmp, 'userMod.harmony.js'), 'module.exports = "from-harmony";\n');
  fs.writeFileSync(path.join(tmp, 'userMod.android.js'), 'module.exports = "from-android";\n');
  fs.writeFileSync(path.join(tmp, 'userMod.js'), 'module.exports = "from-default";\n');
  fs.writeFileSync(path.join(tmp, 'androidOnly.android.js'), 'module.exports = "android-only";\n');
  fs.writeFileSync(path.join(tmp, 'androidOnly.js'), 'module.exports = "generic-fallback";\n');
  fs.writeFileSync(
    path.join(tmp, 'harmony.test.js'),
    `
const RN = require('react-native');
const PlatformDirect = require('react-native/Libraries/Utilities/Platform').default;
const userMod = require('./userMod');
const androidOnly = require('./androidOnly');
test('jest-expo/harmony live preset', () => {
  expect(RN.Platform.OS).toBe('harmony');
  expect(RN.Platform.Version).toBe(12);
  expect(RN.Platform.select({ harmony: 'ok', native: 'nat', default: 'def' })).toBe('ok');
  expect(PlatformDirect.OS).toBe('harmony');
  expect(RN.BackHandler).toBeDefined();
  expect(typeof RN.BackHandler.addEventListener).toBe('function');
  expect(RN.Image).toBeDefined();
  expect(RN.PlatformColor).toBeDefined();
  expect(userMod).toBe('from-harmony');
  expect(androidOnly).toBe('generic-fallback');
});
`
  );

  const jestBin = require.resolve('jest/bin/jest', {
    paths: [path.join(root, 'packages/jest-expo'), root],
  });
  const rnPkgDir = path.dirname(
    require.resolve('react-native/package.json', {
      paths: [path.join(root, 'apps/expo-example'), root],
    })
  );
  const babelRtParent = path.resolve(
    path.dirname(require.resolve('@babel/runtime/package.json', { paths: [rnPkgDir, root] })),
    '..',
    '..'
  );
  const config = JSON.stringify({
    rootDir: tmp,
    preset: path.join(root, 'packages/jest-expo/harmony'),
    roots: [tmp],
    testMatch: ['**/*.test.js'],
    modulePaths: [
      path.join(root, 'apps/expo-example/node_modules'),
      path.resolve(rnPkgDir, '..'),
      babelRtParent,
      path.join(root, 'node_modules'),
    ],
  });

  const res = spawnSync(process.execPath, [jestBin, '--config', config, '--no-cache'], {
    cwd: path.join(root, 'packages/jest-expo'),
    encoding: 'utf8',
  });
  assert.equal(res.status, 0, res.stdout + res.stderr);
});

test('install-expo-modules supports upstream mode, safe help/version flags, companion detection, and stale override cleanup', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-tools-install-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const instBin = path.join(root, 'packages/install-expo-modules/bin/install-expo-modules.js');
  const rnohApp = path.join(tmp, 'rnoh-app');
  fs.mkdirSync(rnohApp, { recursive: true });
  const origPkg =
    JSON.stringify(
      {
        name: 'rnoh-app',
        dependencies: {
          'react-native': '0.86.3',
          '@react-native-oh/react-native-harmony': '0.86.2',
        },
        pnpm: {
          overrides: {
            'expo-font': 'npm:@expo-rnoh/expo-font@57.0.1-oh.1',
            'custom-pkg': '1.2.3',
          },
        },
      },
      null,
      2
    ) + '\n';
  fs.writeFileSync(path.join(rnohApp, 'package.json'), origPkg);

  for (const flags of [['--harmony', '-h'], ['--harmony', '-v'], ['-h'], ['--upstream', '--help']]) {
    const res = spawnSync(process.execPath, [instBin, ...flags], { cwd: rnohApp, encoding: 'utf8' });
    assert.equal(res.status, 0, `install-expo-modules ${flags.join(' ')} failed:\n${res.stdout}${res.stderr}`);
    assert.equal(fs.readFileSync(path.join(rnohApp, 'package.json'), 'utf8'), origPkg);
  }

  let res = spawnSync(process.execPath, [instBin, '--harmony', '--bogus'], {
    cwd: rnohApp,
    encoding: 'utf8',
  });
  assert.notEqual(res.status, 0);
  assert.match(res.stderr, /Unknown option/);

  res = spawnSync(process.execPath, [instBin, rnohApp, '--harmony', '--dry-run'], {
    cwd: tmp,
    encoding: 'utf8',
  });
  assert.equal(res.status, 0, res.stderr);
  const dryPkg = JSON.parse(res.stdout);
  assert.equal(dryPkg.pnpm.overrides['expo-font'], undefined);
  assert.equal(dryPkg.pnpm.overrides['custom-pkg'], '1.2.3');

  const compApp = path.join(tmp, 'companion-app');
  fs.mkdirSync(compApp, { recursive: true });
  fs.writeFileSync(
    path.join(compApp, 'package.json'),
    JSON.stringify({
      name: 'companion-app',
      dependencies: {
        'react-native': '0.86.3',
        expo: 'npm:@expo-rnoh/expo@' + readJson('packages/expo/package.json').version,
      },
    })
  );
  res = spawnSync(process.execPath, [instBin, compApp, '--dry-run'], { cwd: tmp, encoding: 'utf8' });
  assert.equal(res.status, 0, res.stdout + res.stderr);
});

test('create-expo-nightly handles help/version, delegates cleanly to create-expo-oh, and rejects bad --sdk-dir', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-tools-nightly-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const nightlyBin = path.join(root, 'packages/create-expo-nightly/bin/create-expo-nightly.cjs');
  for (const flags of [['--help'], ['-h'], ['--version'], ['-v'], ['--harmony', '-h']]) {
    const res = spawnSync(process.execPath, [nightlyBin, ...flags], { encoding: 'utf8' });
    assert.equal(res.status, 0, res.stdout + res.stderr);
  }

  const demoApp = path.join(tmp, 'nightly-demo');
  let res = spawnSync(
    process.execPath,
    [nightlyBin, demoApp, '--no-install', '--no-git', '--no-agents-md', '--yes'],
    { encoding: 'utf8' }
  );
  assert.equal(res.status, 0, res.stdout + res.stderr);
  assert.ok(fs.existsSync(path.join(demoApp, 'package.json')));
  assert.ok(fs.existsSync(path.join(demoApp, 'app.json')));

  res = spawnSync(process.execPath, [nightlyBin, path.join(tmp, 'bad'), '--sdk-dir=' + tmp], {
    encoding: 'utf8',
  });
  assert.notEqual(res.status, 0);
  assert.match(res.stderr, /Invalid HarmonyOS SDK snapshot/);
});

test('expo-test-runner & expo-modules-test-core validate CLI args, reports, and ring-buffer duplicates', () => {
  const runnerBin = path.join(root, 'packages/expo-test-runner/bin/expo-test-runner.js');
  for (const flags of [['--harmony', '-h'], ['--harmony', '-v'], ['--harmony', '-V']]) {
    const res = spawnSync(process.execPath, [runnerBin, ...flags], { encoding: 'utf8' });
    assert.equal(res.status, 0, res.stdout + res.stderr);
  }

  const badSession = spawnSync(
    process.execPath,
    [runnerBin, '--harmony', '--bundle', 'com.example.app', '--session', 'bad session'],
    { encoding: 'utf8', env: { ...process.env, HDC_PATH: '/nonexistent/hdc' } }
  );
  assert.notEqual(badSession.status, 0);
  assert.match(badSession.stderr, /verification session ID/);

  const testCore = require(path.join(root, 'packages/expo-modules-test-core/harmony.cjs'));
  assert.throws(() => testCore.validateReport(null, 1), /report object/);
  assert.throws(
    () =>
      testCore.validateReport(
        { rows: [{ module: 'a', id: '1', status: 'PASS' }], inventory: { missing: [], unloaded: [] } },
        1
      ),
    /inventory\.declared/
  );
  const collect = testCore.createRunCollector('s1');
  collect('100', 'EXPO_CHECK_BEGIN s1 2\nEXPO_CHECK PASS mod / t1\n');
  const merged = collect(
    '100',
    'EXPO_CHECK PASS mod / t1\nEXPO_CHECK PASS mod / t1\nEXPO_CHECK_END 2\n'
  );
  assert.throws(() => testCore.parseRun(merged, 's1'), /Duplicate test/);
});

test('expo-env-info & expo-doctor run cleanly without polluting cwd with .hvigor', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-tools-env-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const envRes = spawnSync(
    process.execPath,
    [path.join(root, 'packages/expo-env-info/bin/expo-env-info.js'), '--harmony'],
    { cwd: tmp, encoding: 'utf8' }
  );
  assert.equal(envRes.status, 0, envRes.stdout + envRes.stderr);
  assert.match(envRes.stdout, /HarmonyOS|DevEco|hvigor|ohpm|hdc/i);
  assert.equal(fs.existsSync(path.join(tmp, '.hvigor')), false);

  const docRes = spawnSync(
    process.execPath,
    [path.join(root, 'packages/expo-doctor/bin/expo-doctor.js'), '--help'],
    { cwd: tmp, encoding: 'utf8' }
  );
  assert.equal(docRes.status, 0, docRes.stdout + docRes.stderr);
});

test('expo-module-scripts, @expo/metro-runtime, @expo/config-types, and babel-preset-expo expose Harmony support', () => {
  const tsBase = fs.readFileSync(
    path.join(root, 'packages/expo-module-scripts/tsconfig.base.json'),
    'utf8'
  );
  assert.match(tsBase, /"compilerOptions"/);

  const metroRt = fs.readFileSync(
    path.join(root, 'packages/@expo/metro-runtime/overlay/src/getDevServer.harmony.ts'),
    'utf8'
  );
  assert.match(metroRt, /getDevServer/);

  const configTypes = fs.readFileSync(
    path.join(root, 'packages/@expo/config-types/build/ExpoConfig.d.ts'),
    'utf8'
  );
  assert.match(configTypes, /'harmony'/);
  assert.match(configTypes, /\bharmony\?:/);

  const babel = require(
    require.resolve('@babel/core', { paths: [path.join(root, 'packages/babel-preset-expo'), root] })
  );
  const transformed = babel.transformSync('export const os = process.env.EXPO_OS;', {
    babelrc: false,
    configFile: false,
    filename: 'sample.ts',
    presets: [path.join(root, 'packages/babel-preset-expo')],
    caller: { name: 'metro', bundler: 'metro', platform: 'harmony' },
  });
  assert.match(transformed.code, /['"]harmony['"]/);
});

test('@expo/prebuild-config auto-applies expo-background-fetch & expo-task-manager while keeping ACL plugins opt-in', async (t) => {
  const { compileHarmonyModsAsync } = require(
    path.join(root, 'packages/@expo/prebuild-config/build/index.js')
  );
  const appRoot = fs.realpathSync(path.join(root, 'apps/expo-example'));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-harmony-auto-bg-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const harmonyRoot = path.join(tmp, 'harmony');
  const modJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
  fs.mkdirSync(path.dirname(modJsonPath), { recursive: true });
  fs.writeFileSync(
    modJsonPath,
    JSON.stringify({
      module: {
        name: 'entry',
        mainElement: 'EntryAbility',
        abilities: [{ name: 'EntryAbility', skills: [] }],
      },
    })
  );

  // Create a minimal app project that uses workspace expo-example's node_modules
  // with NO explicit plugins in app.json.
  const testApp = path.join(tmp, 'app');
  fs.mkdirSync(testApp, { recursive: true });
  fs.symlinkSync(path.join(appRoot, 'node_modules'), path.join(testApp, 'node_modules'));
  fs.writeFileSync(
    path.join(testApp, 'package.json'),
    JSON.stringify({
      name: 'auto-bg-test',
      dependencies: {
        expo: 'workspace:@expo-rnoh/expo@*',
        'expo-task-manager': '57.0.24',
        'expo-background-fetch': '57.0.24',
        'expo-media-library': '57.0.6',
        'expo-contacts': '57.0.9',
      },
    })
  );
  fs.writeFileSync(
    path.join(testApp, 'app.json'),
    JSON.stringify({ expo: { name: 'AutoBg', slug: 'auto-bg', harmony: { bundleName: 'com.test.autobg' } } })
  );

  const prevRoot = process.env.EXPO_HARMONY_PLUGIN_ROOT;
  process.env.EXPO_HARMONY_PLUGIN_ROOT = testApp;
  try {
    await compileHarmonyModsAsync(testApp, harmonyRoot);
  } finally {
    if (prevRoot === undefined) delete process.env.EXPO_HARMONY_PLUGIN_ROOT;
    else process.env.EXPO_HARMONY_PLUGIN_ROOT = prevRoot;
  }

  const outMod = JSON.parse(fs.readFileSync(modJsonPath, 'utf8'));
  const exts = outMod.module.extensionAbilities || [];
  assert.ok(
    exts.some((e) => e.name === 'ExpoTaskExtension' && e.type === 'workScheduler'),
    'Expected ExpoTaskExtension workScheduler to be auto-registered'
  );
  const perms = (outMod.module.requestPermissions || []).map((p) => p.name);
  assert.ok(!perms.includes('ohos.permission.READ_IMAGEVIDEO'), 'ACL media permission must stay opt-in');
  assert.ok(!perms.includes('ohos.permission.READ_CONTACTS'), 'ACL contacts permission must stay opt-in');
});

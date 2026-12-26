// Run with an official SDK 57 template archive. Use an isolated registry for
// the SDK scope only, and keep the example app outside the SDK workspace.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { once } = require('node:events');
const run = require('node:util').promisify(require('node:child_process').execFile);
const { registry,registryEntry } = require('./registry.cjs');
const { upstreamVersion } = require('./release-version.cjs');
const { verifyConsumer } = require('./verify.cjs');
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');

async function smoke(artifacts, template, pm, all) {
  assert.ok(pm === 'npm' || pm === 'pnpm', 'Expected npm or pnpm');
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'sdk57-consumer-'));
  const app = path.join(folder, 'app');
  fs.mkdirSync(app);
  // Local ports are reused across builds. Isolate cached registry metadata.
  const prefix = '/' + path.basename(folder) + '/';
  const sdk = registryEntry(artifacts);
  const scope=require('./modules.cjs').sdkScope(sdk.manifest.name);
  const server = registry(artifacts, prefix);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  console.log('Consumer fixture:', folder);
  try {
    const npmrc = path.join(folder, 'npmrc');
    fs.writeFileSync(
      npmrc,
      scope+':registry=http://127.0.0.1:' + server.address().port + prefix + '\n'
    );
    const env = {
      ...process.env,
      npm_config_userconfig: npmrc,
      npm_config_audit: 'false',
      npm_config_fund: 'false',
      npm_config_ignore_scripts: 'true',
      EXPO_NO_TELEMETRY: '1',
      EXPO_NO_NEW_ARCH_COMPAT_CHECK: '1',
    };
    delete env.CI;
    const exec = async (cwd, cmd, args, extra = {}) => {
      const r = await run(cmd, args, {
        cwd,
        env: { ...env, ...extra },
        maxBuffer: 8 * 1024 * 1024,
      });
      return r.stdout;
    };
    const cli = (cwd, args, extra) =>
      exec(cwd, process.execPath, ['node_modules/expo/bin/cli', ...args], extra);
    await exec(app, 'tar', ['-xzf', template, '--strip-components=1']);
    const file = path.join(app, 'package.json');
    const pkg = read(file);
    const router = pkg.main === 'expo-router/entry';
    assert.match(pkg.dependencies.expo, /^~57\./);
    if (all) {
      assert.ok(router, 'Use the official default template for the full SDK smoke test');
      const entry = sdk;
      const catalog = JSON.parse(
        await exec(app, 'tar', [
          '-xOf',
          path.join(artifacts, entry.file),
          'package/harmony/catalog.json',
        ])
      );
      for (const [name, spec] of Object.entries(catalog.modules)) {
        if (name !== 'expo') pkg.dependencies[name] = spec.version;
      }
      fs.copyFileSync(
        path.join(__dirname, 'fixtures/index.tsx'),
        path.join(app, 'src/app/index.tsx')
      );
    }
    pkg.name = 'sdk57-consumer';
    pkg.private = true;
    if (pm === 'pnpm') pkg.packageManager = 'pnpm@10.28.2';
    // Both control and candidate start with a known Android application ID.
    const appConfig = path.join(app, 'app.json');
    const cfg = read(appConfig);
    cfg.expo.android ??= {};
    cfg.expo.android.package ??= 'com.example.exposdk57test';
    if (all)
      cfg.expo.plugins.push(
        ['expo-sqlite', { harmony: { enableFTS: true } }],
        ['expo-build-properties', { harmony: { compatibleSdkVersion: '6.0.1(21)' } }]
      );
    write(appConfig, cfg);
    write(file, pkg);
    await exec(app, pm, ['install', '--ignore-scripts', '--prefer-offline']);
    const control = read(file);
    const actual = read(path.join(app, 'node_modules/expo/package.json'));
    const entry = sdk.manifest;
    assert.equal(actual.name, 'expo');
    assert.equal(actual.version, upstreamVersion(entry.version));
    const original = control.dependencies.expo;
    const expected = 'npm:' + entry.name + '@' + entry.version;
    control.dependencies.expo = expected;
    write(file, control);
    await exec(app, pm, ['install', '--ignore-scripts', '--prefer-offline']);
    assert.deepEqual(read(file), control);
    assert.match(await cli(app, ['--help']), /run:harmony/);
    // An existing SDK app can go straight from a plain package-manager install
    // to the same host preparation that run:harmony uses, even with scripts disabled.
    const lock = path.join(app, 'harmony-lock.json');
    assert.ok(!fs.existsSync(lock));
    await cli(app, ['build:harmony', '--prepare-only']);
    assert.deepEqual(read(file), control);
    const before = read(lock).selection.modules;
    assert.ok(before['expo-modules-core']);
    if (!all) {
      const runtime = path.join(
        app,
        '.expo/node_modules/@react-native-oh/react-native-harmony/react_native_openharmony.har'
      );
      const runtimeId = fs.statSync(runtime).ino;
      const additions = router ? ['expo-camera', 'expo-blur'] : ['expo-image', 'expo-sqlite'];
      for (const name of additions) assert.ok(!before[name], 'Unexpected unused companion ' + name);
      await cli(app, ['install', ...additions, '--' + pm]);
      const after = read(lock).selection.modules;
      assert.equal(fs.statSync(runtime).ino, runtimeId, 'Adding companions reinstalled RNOH');
      for (const name of additions) {
        assert.ok(after[name], 'Missing companion ' + name);
        assert.equal(read(file).dependencies[name], after[name].version, name);
        const installed = read(path.join(app, 'node_modules', name, 'package.json'));
        assert.equal(installed.name, name);
        assert.equal(installed.version, after[name].version, name);
      }
    }
    assert.match(await cli(app, ['install', '--check', '--json']), /"upToDate":\s*true/);
    const immutable = { CI: '1', EXPO_OFFLINE: '1' };
    await cli(app, ['prebuild', '-p', 'harmony', '--no-install'], immutable);
    if (router && !all) {
      const probe = path.join(app, 'src/app/companion-probe.tsx');
      fs.writeFileSync(
        probe,
        "import { BlurView } from 'expo-blur';\nimport { CameraView } from 'expo-camera';\nexport default function Probe() { return <BlurView testID={String(!!CameraView)} />; }\n",
        { flag: 'wx' }
      );
      const permissions = () =>
        read(path.join(app, 'harmony/entry/src/main/module.json5')).module.requestPermissions;
      for (const permission of ['CAMERA', 'MICROPHONE']) {
        const declared = permissions().filter((p) => p.name === 'ohos.permission.' + permission);
        assert.equal(declared.length, 1);
        assert.ok(declared[0].usedScene && declared[0].reason);
      }
      const config = read(appConfig);
      try {
        const opts = structuredClone(config);
        opts.expo.plugins.push(['expo-camera', { microphonePermission: false }]);
        write(appConfig, opts);
        await cli(app, ['prebuild', '-p', 'harmony', '--no-install'], immutable);
        assert.ok(!permissions().some((p) => p.name === 'ohos.permission.MICROPHONE'));
      } finally {
        write(appConfig, config);
      }
      await cli(app, ['prebuild', '-p', 'harmony', '--no-install'], immutable);
    }
    await cli(
      app,
      [
        'export:embed',
        '--platform',
        'harmony',
        '--dev',
        'false',
        '--max-workers',
        '2',
        '--bundle-output',
        path.join(app, 'harmony/index.js'),
        '--sourcemap-output',
        path.join(app, 'harmony/index.map'),
        '--assets-dest',
        path.join(app, 'harmony/assets'),
      ],
      { ...immutable, EXPO_METRO_TARGET: 'harmony' }
    );
    const result = verifyConsumer(app, { all });
    const copy = path.join(folder, 'restored');
    fs.mkdirSync(copy);
    const locks = [
      'package.json',
      pm === 'npm' ? 'package-lock.json' : 'pnpm-lock.yaml',
      'harmony-lock.json',
    ];
    for (const f of fs.readdirSync(app)) {
      if (['node_modules', '.expo', 'harmony', 'ios', 'android', '.pnpm-store'].includes(f))
        continue;
      fs.cpSync(path.join(app, f), path.join(copy, f), { recursive: true });
    }
    await exec(
      copy,
      pm,
      pm === 'npm'
        ? ['ci', '--offline', '--ignore-scripts']
        : ['install', '--offline', '--frozen-lockfile', '--ignore-scripts'],
      immutable
    );
    await cli(copy, ['build:harmony', '--prepare-only'], immutable);
    for (const f of locks)
      assert.ok(fs.readFileSync(path.join(app, f)).equals(fs.readFileSync(path.join(copy, f))), f);
    assert.equal(read(file).dependencies.expo, expected);
    // Roll back in a disposable copy, keeping the verified candidate available for inspection.
    control.dependencies.expo = original;
    write(path.join(copy, 'package.json'), control);
    await exec(copy, pm, ['install', '--ignore-scripts', '--prefer-offline']);
    assert.equal(read(path.join(copy, 'node_modules/expo/package.json')).name, 'expo');
    assert.doesNotMatch(await cli(copy, ['--help']), /run:harmony/);
    console.log({ pm, router, ...result, restored: true, rolledBack: true });
    if (!process.env.KEEP_EXPO_COMPANION_TEST) fs.rmSync(folder, { recursive: true, force: true });
  } finally {
    server.close();
  }
}

if (require.main === module) {
  const [artifacts, template, pm, scope] = process.argv.slice(2);
  if (!pm || (scope && scope !== '--all'))
    throw Error(
      'Usage: node consumer.cjs <registry folder> <official template.tgz> <npm|pnpm> [--all]'
    );
  smoke(path.resolve(artifacts), path.resolve(template), pm, scope === '--all').catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
}

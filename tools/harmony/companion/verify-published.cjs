// Run after publishing. Exercise the default npx path with the user's existing
// npm cache, without a local registry, a version flag or a locally built CLI.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

test('published default scaffold installs the current SDK and reuses one Harmony runtime', (t) => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'expo-oh-published-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const app = path.join(root, 'expo-oh');
  const read = (file) => JSON.parse(fs.readFileSync(path.join(app, file), 'utf8'));
  const env = { ...process.env, EXPO_NO_TELEMETRY: '1', npm_config_yes: 'true' };
  delete env.CI;
  delete env.EXPO_HARMONY_SDK_DIR;
  const npx = (cwd, ...args) =>
    execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', args, {
      cwd,
      env,
      timeout: 240000,
      stdio: 'inherit',
    });
  npx(root, 'create-expo-oh', 'expo-oh');
  const sdk = require('../../../packages/expo/package.json');
  const cli = require('../../../packages/@expo/cli/package.json');
  assert.equal(read('package.json').dependencies.expo, 'npm:' + sdk.name + '@' + sdk.version);
  for (const [key, expected] of [
    ['expo', sdk],
    ['@expo/cli', cli],
  ]) {
    const installed = read('node_modules/' + key + '/package.json');
    assert.equal(installed.name, expected.name);
    assert.equal(installed.version, expected.version);
  }
  const packages = ['expo-sms', 'expo-video', 'expo-sqlite'];
  const folder = path.join(app, '.expo/node_modules');
  const runtime = path.join(
    folder,
    '@react-native-oh/react-native-harmony/react_native_openharmony.har'
  );
  let first;
  for (const name of packages) {
    npx(app, 'expo', 'install', name);
    const index = read('.expo/harmony/resolution.json');
    assert.equal(index.root, path.join(app, '.expo'));
    assert.equal(
      index.modules[name].version,
      read('node_modules/' + name + '/package.json').version
    );
    assert.ok(fs.existsSync(path.join(folder, index.modules[name].name, 'harmony/library.har')));
    assert.ok(
      !fs
        .readdirSync(path.join(app, '.expo/harmony'))
        .some((f) => /^[a-f0-9]{64}$/.test(f) || f.startsWith('.stage-'))
    );
    const { dev, ino, birthtimeMs } = fs.statSync(runtime);
    first ??= { dev, ino, birthtimeMs };
    assert.deepEqual({ dev, ino, birthtimeMs }, first, 'Runtime replaced after installing ' + name);
  }
  npx(app, 'expo', 'prebuild', '-p', 'harmony');
  const provider = fs.readFileSync(
    path.join(app, 'harmony/entry/src/main/ets/ExpoModulesProvider.ets'),
    'utf8'
  );
  for (const type of ['SMSModule', 'VideoModule', 'SQLiteModule'])
    assert.ok(provider.includes('new ' + type + '('), type);
  npx(app, 'expo', 'install', '--check', '--json');
});

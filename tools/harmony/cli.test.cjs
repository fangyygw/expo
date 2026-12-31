const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { test } = require('node:test');
const { main } = require('../../packages/@expo/cli/src/run/harmony/cli.cjs');
const { buildHap, hostDirectory, signedHapPath } = require('./build-hap.cjs');

const app = path.resolve('example with spaces');
const hap = path.join(app, 'harmony/entry/build/default/outputs/default/entry-default-signed.hap');
const list = ['hdc', 'list', 'targets'];
const install = ['hdc', '-t', 'test-device', 'install', '-r', hap];
const start = (bundle) => [
  'hdc',
  '-t',
  'test-device',
  'shell',
  'aa',
  'start',
  '-b',
  bundle,
  '-a',
  'EntryAbility',
];
const build = (...flags) => [
  process.execPath,
  require.resolve('../../packages/@expo/cli/src/run/harmony/build-hap.cjs'),
  app,
  ...flags,
];

function fixture({
  project = app,
  exp = {
    harmony: { bundleName: 'org.example.harmony' },
    android: { package: 'org.example.android' },
  },
  targets = ['test-device\r\n', 'test-device\n'],
  installed = 'install bundle successfully\n',
  started = 'start ability successfully.\n',
  forwarded = '[Empty]',
  reverseResult = 'Forwardport result:OK',
  pids = [],
  buildError,
} = {}) {
  const calls = [];
  const configs = [];
  function exec(tool, params, options) {
    calls.push([tool, ...params]);
    if (tool === process.execPath) {
      assert.equal(options.stdio, 'inherit');
      if (buildError) throw buildError;
      return null;
    }
    assert.equal(tool, 'hdc');
    assert.equal(options.encoding, 'utf8');
    if (params[0] === 'list') return targets.shift();
    if (params[2] === 'fport') return forwarded;
    if (params[2] === 'rport') return reverseResult;
    if (params[2] === 'install') return installed;
    if (params[2] === 'shell' && params[3] === 'pidof') return pids.shift() ?? '';
    if (params[2] === 'shell') return started;
    assert.fail('Unexpected device command');
  }
  function getConfig(...args) {
    configs.push(args);
    return { exp };
  }
  return { calls, configs, run: (...args) => main(args, { app: project, exec, getConfig }) };
}

test('run signs, rechecks the target, installs and starts the configured HarmonyOS bundle', () => {
  const cli = fixture();
  assert.match(cli.run('run', '--dev-client', '--reset-cache'), /org\.example\.harmony/);
  assert.deepEqual(cli.configs, [[app, { isPublicConfig: true, skipPlugins: true }]]);
  assert.deepEqual(cli.calls, [
    list,
    build('--sign', '--dev-client', '--reset-cache'),
    list,
    install,
    start('org.example.harmony'),
  ]);
});

test('run uses the same Android package fallback as build-hap', () => {
  const cli = fixture({ exp: { android: { package: 'org.example.android' } } });
  cli.run('run');
  assert.deepEqual(cli.calls, [list, build('--sign'), list, install, start('org.example.android')]);
});

test('an emulator receives the unsigned HAP, even when a signed output already exists', () => {
  const id = '127.0.0.1:10117';
  const cli = fixture({ targets: ['usb\n' + id, 'usb\n' + id] });
  cli.run('run', '--device=' + id, '--emulator', '--metro-port=8090');
  assert.deepEqual(cli.calls[1], build('--emulator', '--metro-port=8090'));
  assert.deepEqual(
    cli.calls.find((c) => c.includes('install')),
    ['hdc', '-t', id, 'install', '-r', hap.replace('-signed.hap', '-unsigned.hap')]
  );
  assert.equal(cli.calls.at(-1)[2], id);
});

test('emulator reinstall waits for the previous app to stop before installing', () => {
  const cli = fixture({ pids: ['1246', ''] });
  cli.run('run', '--emulator');
  assert.deepEqual(cli.calls.slice(3, 6), [
    ['hdc', '-t', 'test-device', 'shell', 'pidof', 'org.example.harmony'],
    ['hdc', '-t', 'test-device', 'shell', 'aa', 'force-stop', 'org.example.harmony'],
    ['hdc', '-t', 'test-device', 'shell', 'pidof', 'org.example.harmony'],
  ]);
  assert.equal(cli.calls[6][3], 'install');
});
test('run can target one of several devices and install a signed HAP without rebuilding', (t) => {
  const root = tempProject(t);
  const binary = path.join(root, 'my release.hap');
  write(binary, 'fixture');
  const cli = fixture({ targets: ['other\ntest-device', 'test-device\nother'] });
  cli.run(
    'run',
    '--variant=release',
    '--device=test-device',
    '--binary=' + binary,
    '--app-id=com.example.app'
  );
  assert.deepEqual(cli.calls, [
    list,
    list,
    [...install.slice(0, -1), binary],
    start('com.example.app'),
  ]);
  assert.throws(() => fixture().run('run', '--device=gone'), /not connected/);
  assert.throws(() => fixture().run('run', '--binary=' + binary + '.js'), /signed .hap/);
  assert.throws(() => fixture().run('run', '--app-id=bad;app'), /bundleName/);
});

test('run forwards only the requested Metro port to the selected device', () => {
  const cli = fixture();
  cli.run('run', '--metro-port=8082');
  assert.deepEqual(cli.calls, [
    list,
    build('--sign', '--metro-port=8082'),
    list,
    ['hdc', '-t', 'test-device', 'fport', 'ls'],
    ['hdc', '-t', 'test-device', 'rport', 'tcp:8082', 'tcp:8082'],
    install,
    start('org.example.harmony'),
  ]);
  const repeated = fixture({ forwarded: 'test-device    tcp:8082 tcp:8082    [Reverse]\r\n' });
  repeated.run('run', '--metro-port=8082');
  assert.equal(
    repeated.calls.some((args) => args.includes('rport')),
    false
  );
  const conflict = fixture({ forwarded: 'test-device tcp:8082 tcp:8100 [Reverse]' });
  assert.throws(() => conflict.run('run', '--metro-port=8082'), /in use/);
  const failed = fixture({ reverseResult: '[Fail] port busy' });
  assert.throws(() => failed.run('run', '--metro-port=8082'), /Cannot forward/);
  assert.ok(!failed.calls.some((args) => args.includes('install')));
});

test('standalone Metro restores only its original Harmony target and respects conflicting ports', async (t) => {
  const { EventEmitter } = require('node:events');
  const { watchMetroPort } = require('../../packages/@expo/cli/src/run/harmony/metro.cjs');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const server = new EventEmitter();
  const forwards = [];
  const warnings = [];
  let connected = '[Empty]';
  let rules = '';
  const tick = async () => {
    t.mock.timers.tick(5000);
    await new Promise((resolve) => setImmediate(resolve));
  };
  watchMetroPort(
    { server, location: { port: 8090, protocol: 'http' } },
    {
      warn: (message) => warnings.push(message),
      run: async (...args) => {
        if (args[0] === 'list') return connected;
        if (args[2] === 'fport') return rules;
        forwards.push(args);
        rules = 'phone tcp:8090 tcp:8090 [Reverse]';
        return 'Forwardport result:OK';
      },
    }
  );
  await new Promise((resolve) => setImmediate(resolve));
  connected = 'phone\r\nemulator\r\n';
  await tick();
  assert.equal(forwards.length, 0);
  connected = 'phone';
  await tick();
  await tick();
  const expected = ['-t', 'phone', 'rport', 'tcp:8090', 'tcp:8090'];
  assert.deepEqual(forwards, [expected]);
  connected = 'emulator';
  rules = '';
  await tick();
  connected = 'phone';
  rules = 'phone tcp:8090 tcp:9100 [Reverse]';
  await tick();
  await tick();
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /in use/);
  assert.equal(forwards.length, 1);
  rules = '';
  await tick();
  assert.deepEqual(forwards, [expected, expected]);
  server.emit('close');
  rules = '';
  await tick();
  assert.equal(forwards.length, 2);
});

test('closing Metro during device discovery cancels the pending reverse', async () => {
  const { EventEmitter } = require('node:events');
  const { watchMetroPort } = require('../../packages/@expo/cli/src/run/harmony/metro.cjs');
  const server = new EventEmitter();
  const calls = [];
  watchMetroPort(
    { server, location: { port: 8081, protocol: 'http' } },
    {
      run: async (...args) => {
        calls.push(args);
        return 'phone';
      },
    }
  );
  server.emit('close');
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(calls, [['list', 'targets']]);
});

test('the live bundle URL only accepts a validated port on a signed run', () => {
  for (const value of ['0', '65536', '12.5', '8081/evil', '8081?x']) {
    const cli = fixture();
    assert.throws(() => cli.run('run', '--metro-port=' + value), /Invalid HarmonyOS Metro port/);
    assert.deepEqual(cli.calls, []);
  }
  assert.throws(() => fixture().run('build', '--metro-port=8081'), /Usage/);
});

test('build and module retain their arguments without loading config or touching hdc', () => {
  const cli = fixture();
  cli.run('build');
  cli.run('build', '--reset-cache', '--sign', '--dev-client');
  cli.run('module', 'expo-location');
  assert.deepEqual(cli.configs, []);
  assert.deepEqual(cli.calls, [
    build(),
    build('--reset-cache', '--sign', '--dev-client'),
    [
      process.execPath,
      require.resolve('../../packages/@expo/cli/src/run/harmony/build-library.cjs'),
      app,
      '--module',
      'expo-location',
    ],
  ]);
});

test('bad arguments and invalid bundle names stop before executing any commands', () => {
  const cli = fixture();
  for (const args of [
    [],
    ['run', '--sign'],
    ['prepare', '--sign'],
    ['prepare', '--reset-cache'],
    ['prepare', '--bad-flag'],
    ['build', '--bundle'],
    ['run', '--invalid'],
    ['build', '--invalid'],
    ['module'],
  ]) {
    assert.throws(() => cli.run(...args), /Usage/);
  }
  assert.deepEqual(cli.calls, []);
  for (const exp of [{}, { harmony: { bundleName: 'bad package' } }]) {
    const bad = fixture({ exp });
    assert.throws(() => bad.run('run'), /harmony\.bundleName/);
    assert.deepEqual(bad.calls, []);
  }
});

test('zero or multiple targets stop before building', () => {
  for (const reply of ['', '[Empty]\r\n', 'one\ntwo\n']) {
    const cli = fixture({ targets: [reply] });
    assert.throws(() => cli.run('run'), /exactly one/);
    assert.deepEqual(cli.calls, [list]);
  }
});

test('build failure or device changes never install a previous HAP', () => {
  const failed = fixture({ buildError: new Error('build failed') });
  assert.throws(() => failed.run('run'), /build failed/);
  assert.deepEqual(failed.calls, [list, build('--sign')]);
  for (const reply of ['replacement-device', '[Empty]', 'test-device\nother']) {
    const cli = fixture({ targets: ['test-device', reply] });
    assert.throws(() => cli.run('run'), /device changed|exactly one/);
    assert.deepEqual(cli.calls, [list, build('--sign'), list]);
  }
});

test('hdc error text with status zero is still a failure', () => {
  const failed = fixture({ installed: '[Fail] rejected' });
  assert.throws(() => failed.run('run'), /installation failed.*rejected/);
  assert.deepEqual(failed.calls, [list, build('--sign'), list, install]);
  const stopped = fixture({ started: 'ability not found' });
  assert.throws(() => stopped.run('run'), /launch failed.*ability not found/);
  assert.deepEqual(stopped.calls.at(-1), start('org.example.harmony'));
});

test('prepare forwards only explicitly requested bundle and dev-client flags', () => {
  const cli = fixture();
  cli.run('prepare');
  cli.run('prepare', '--dev-client', '--bundle');
  assert.deepEqual(cli.calls, [
    build('--prepare-only'),
    build('--prepare-only', '--dev-client', '--bundle'),
  ]);
  assert.deepEqual(cli.configs, []);
});

function tempProject(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'expo project '));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}
function write(file, value = '') {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value));
}
function json(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

const marker = '.expo-rnoh-generated';

test('run installs from a create-expo managed harmony directory', (t) => {
  const project = tempProject(t);
  const host = path.join(project, 'harmony');
  write(path.join(host, marker), 'create-expo\n');
  const cli = fixture({ project });
  cli.run('run');
  assert.deepEqual(cli.calls[3], [
    'hdc',
    '-t',
    'test-device',
    'install',
    '-r',
    path.join(host, 'entry/build/default/outputs/default/entry-default-signed.hap'),
  ]);
});

test('unmanaged projects stay untouched, including unsafe redirected destinations', (t) => {
  const project = tempProject(t);
  const host = path.join(project, 'harmony');
  const cached = path.join(project, '.expo/harmony-host');
  assert.equal(hostDirectory(project), host);
  write(path.join(host, 'build-profile.json5'), 'mine');
  assert.equal(hostDirectory(project), cached);
  write(path.join(cached, 'build-profile.json5'), 'mine');
  assert.throws(() => hostDirectory(project), /unmanaged/);
  write(path.join(cached, 'oh-package.json5'), { name: 'expo-host' });
  assert.equal(hostDirectory(project), cached);
  write(path.join(host, marker), 'unknown\n');
  assert.throws(() => hostDirectory(project), /Unrecognized/);
  const external = path.join(project, 'other');
  write(path.join(external, marker), 'create-expo\n');
  fs.unlinkSync(path.join(host, marker));
  fs.symlinkSync(path.join(external, marker), path.join(host, marker));
  assert.throws(() => hostDirectory(project), /link/);
  fs.renameSync(host, path.join(project, 'original'));
  fs.symlinkSync(external, host, 'dir');
  assert.throws(() => hostDirectory(project), /link/);
  assert.equal(fs.readFileSync(path.join(project, 'original/build-profile.json5'), 'utf8'), 'mine');
});
test('refuses nested symbolic links and hard-linked profile files before generating or signing', (t) => {
  const project = tempProject(t);
  const host = path.join(project, 'harmony');
  write(path.join(host, marker), 'create-expo\n');
  const other = path.join(project, 'other');
  write(path.join(other, 'file'), 'original');
  fs.mkdirSync(path.join(host, 'entry'));
  fs.symlinkSync(other, path.join(host, 'entry/src'), 'dir');
  assert.throws(() => buildHap(project, ['--prepare-only']), /link/);
  fs.unlinkSync(path.join(host, 'entry/src'));
  fs.linkSync(path.join(other, 'file'), path.join(host, 'build-profile.json5'));
  assert.throws(() => buildHap(project, ['--sign']), /link/);
  assert.equal(fs.readFileSync(path.join(other, 'file'), 'utf8'), 'original');
});

// Use the actual DevEco templates and generators with isolated local dependencies.
// No Metro, OHPM, Hvigor, signing service or device command runs in this fixture.
function hostFixture(t, { managed = true, dev = false } = {}) {
  const project = tempProject(t);
  const host = path.join(project, managed ? 'harmony' : '.expo/harmony-host');
  if (managed) write(path.join(host, marker), 'create-expo\n');
  else write(path.join(project, 'harmony/build-profile.json5'), 'custom project');
  write(path.join(project, 'package.json'), {});
  const pkg = (name) => path.join(project, 'node_modules', name);
  const rnoh = pkg('@react-native-oh/react-native-harmony');
  write(path.join(rnoh, 'package.json'), { name: '@react-native-oh/react-native-harmony' });
  write(path.join(rnoh, 'react_native_openharmony.har'));
  write(
    path.join(pkg('@expo/config'), 'index.js'),
    "module.exports.getConfig=()=>({exp:{name:'Demo',harmony:{bundleName:'org.test.app',signingConfigs:'private-setting'}}})"
  );
  const names = ['expo', 'expo-modules-core'];
  if (dev) {
    names.push('expo-dev-launcher', 'expo-dev-menu-interface', 'expo-dev-client', '@expo/log-box');
    write(path.join(pkg('@expo/log-box'), 'harmony/entry/ExpoErrors.ets'), '// test');
  }
  const modules = names.map((name, index) => {
    const root = path.join(pkg(name), 'harmony');
    const harPath = path.join(root, 'library.har');
    write(harPath);
    write(path.join(root, 'build-profile.json5'), { modules: [{ name: 'module_' + index }] });
    return {
      packageName: name,
      harPath,
      ohPackageName: '@expo-rnoh/' + name.replace('@expo/', ''),
    };
  });
  write(
    path.join(pkg('expo'), 'harmony/library/src/main/cpp/PackageProvider.cpp'),
    'return {std::make_shared<ExpoPackage>(ctx)};'
  );
  for (const name of [
    'ExpoPackage.h',
    'ExpoCppRegistry.h',
    'ExpoSurface.h',
    'ExpoJSIValue.h',
    'ExpoJSIValue.cpp',
    'ExpoModulesRuntime.h',
    'ExpoModulesRuntime.cpp',
  ])
    write(path.join(pkg('expo-modules-core'), 'harmony/library/src/main/cpp', name));
  for (const rel of [
    'EventEmitter.h',
    'EventEmitter.cpp',
    'NativeModule.h',
    'NativeModule.cpp',
    'SharedObject.h',
    'SharedObject.cpp',
    'SharedRef.h',
    'SharedRef.cpp',
    'LazyObject.h',
    'LazyObject.cpp',
    'JSI/JSIUtils.h',
    'JSI/JSIUtils.cpp',
    'JSI/TypedArray.h',
    'JSI/TypedArray.cpp',
    'JSI/MemoryBuffer.h',
    'JSI/MemoryBuffer.cpp',
    'JSI/ObjectDeallocator.h',
    'JSI/ObjectDeallocator.cpp',
    'fabric/ContentOriginRegistry.h',
    'fabric/ExpoViewProps.h',
    'fabric/ExpoViewProps.cpp',
    'fabric/ExpoViewState.h',
    'fabric/ExpoViewState.cpp',
    'fabric/ExpoViewEventEmitter.h',
    'fabric/ExpoViewEventEmitter.cpp',
    'fabric/ExpoViewShadowNode.h',
    'fabric/ExpoViewShadowNode.cpp',
    'fabric/ExpoViewComponentDescriptor.h',
  ])
    write(path.join(pkg('expo-modules-core'), 'common/cpp', rel));
  const links = [];
  const tooling = {
    packageDir: (_, name) =>
      name === '@expo/prebuild-config'
        ? path.resolve(__dirname, '../../packages/@expo/prebuild-config')
        : pkg(name),
    resolve: () => modules,
    linking: (app, command, flag, target) => {
      assert.equal(app, project);
      assert.equal(command, 'generate-modules-provider');
      assert.equal(flag, '--target');
      links.push(target);
      write(target, 'export class ExpoModulesProvider {}');
    },
  };
  const calls = [];
  const exec = (tool, args, opts) => {
    calls.push([tool, args, opts.cwd]);
    if (tool === process.execPath) {
      assert.equal(args[1], 'export:embed');
      write(args[args.indexOf('--bundle-output') + 1], 'js');
    } else if (tool === 'ohpm') assert.deepEqual(args, ['install']);
    else throw new Error('Unexpected command ' + tool);
  };
  return {
    host,
    project,
    tooling,
    links,
    calls,
    invoke: (...args) => buildHap(project, args, { exec, tooling, applyMods: () => {} }),
  };
}

test('prepare creates a repeatable native project including autolinking without compiling or bundling', (t) => {
  const { host, links, calls, invoke } = hostFixture(t, { dev: true });
  assert.equal(invoke('--prepare-only', '--dev-client'), host);
  const page = path.join(host, 'entry/src/main/ets/pages/Index.ets');
  assert.match(fs.readFileSync(page, 'utf8'), /LauncherView/);
  const provider = path.join(host, 'entry/src/main/ets/ExpoModulesProvider.ets');
  assert.deepEqual(links, [provider]);
  assert.ok(fs.existsSync(provider));
  assert.equal(json(path.join(host, 'AppScope/app.json5')).app.bundleName, 'org.test.app');
  assert.equal(
    json(path.join(host, 'entry/src/main/module.json5')).module.mainElement,
    'EntryAbility'
  );
  const raw = path.join(host, 'entry/src/main/resources/rawfile');
  assert.equal(json(path.join(raw, 'app.config')).harmony, undefined);
  assert.ok(!fs.existsSync(path.join(raw, 'index.js')));
  assert.equal(fs.readFileSync(path.join(host, marker), 'utf8'), 'create-expo\n');
  const dependencies = json(path.join(host, 'entry/oh-package.json5')).dependencies;
  for (const file of Object.values(dependencies)) {
    assert.ok(!path.isAbsolute(file));
    assert.ok(fs.existsSync(path.resolve(host, 'entry', file)));
  }
  for (const file of [
    'hvigorfile.ts',
    'hvigor/hvigor-config.json5',
    'entry/src/main/cpp/CMakeLists.txt',
    'entry/src/main/cpp/Extras.cmake',
  ]) {
    assert.ok(fs.existsSync(path.join(host, file)), file);
  }
  invoke('--prepare-only');
  assert.doesNotMatch(fs.readFileSync(page, 'utf8'), /LauncherView/);
  const profile = json(path.join(host, 'build-profile.json5'));
  assert.equal(profile.modules[0].srcPath, './entry');
  assert.equal(profile.app.signingConfigs, undefined);
  assert.deepEqual(calls, []);
  assert.throws(() => invoke('--prepare-only', '--sign'), /cannot use --sign/);
});

test('prepare mounts ExpoErrors and copies ExpoLogBox.bundle in debug, removes them in release', (t) => {
  const { project, host, invoke } = hostFixture(t, { dev: true });
  const bundleIndex = path.join(project, 'node_modules/@expo/log-box/dist/ExpoLogBox.bundle/index.html');
  write(bundleIndex, '<!doctype html><div id="root"></div>');
  const page = path.join(host, 'entry/src/main/ets/pages/Index.ets');
  const copiedErrors = path.join(host, 'entry/src/main/ets/ExpoErrors.ets');
  const copiedBundle = path.join(host, 'entry/src/main/resources/rawfile/ExpoLogBox.bundle/index.html');

  invoke('--prepare-only');
  const debugPage = fs.readFileSync(page, 'utf8');
  assert.match(debugPage, /import \{ ExpoErrors \} from '\.\.\/ExpoErrors';/);
  assert.match(debugPage, /ExpoErrors\(\{ devServerOrigin: '' \}\)/);
  assert.doesNotMatch(debugPage, /LauncherView/);
  assert.ok(fs.existsSync(copiedErrors));
  assert.ok(fs.existsSync(copiedBundle));

  invoke('--prepare-only', '--variant=release');
  const releasePage = fs.readFileSync(page, 'utf8');
  assert.doesNotMatch(releasePage, /ExpoErrors/);
  assert.ok(!fs.existsSync(copiedErrors));
  assert.ok(!fs.existsSync(copiedBundle));
});

test('prepare --bundle exports JS and installs OHPM dependencies in the selected host only', (t) => {
  for (const managed of [true, false]) {
    const { project, host, calls, invoke } = hostFixture(t, { managed });
    assert.equal(invoke('--prepare-only', '--bundle'), host);
    assert.deepEqual(
      calls.map(([tool, , cwd]) => [tool, cwd]),
      [
        [process.execPath, project],
        ['ohpm', host],
      ]
    );
    assert.equal(
      fs.readFileSync(path.join(host, 'entry/src/main/resources/rawfile/index.js'), 'utf8'),
      'js'
    );
    if (!managed)
      assert.equal(
        fs.readFileSync(path.join(project, 'harmony/build-profile.json5'), 'utf8'),
        'custom project'
      );
  }
});

test('local and workspace libraries compile from source with no HAR, even if a stale HAR appears', (t) => {
  const { project, host, tooling, invoke } = hostFixture(t);
  const linked = tooling.resolve();
  const source = path.join(project, 'packages/sensor/harmony');
  const flat = path.join(project, 'custom/clock/harmony');
  write(path.join(flat, 'build-profile.json5'), { apiType: 'stageMode' });
  write(path.join(flat, 'src/main/resources/rawfile/clock.json'), { value: 'clock' });
  write(path.join(source, 'build-profile.json5'), {
    modules: [{ name: 'sensor', srcPath: './library' }],
  });
  write(path.join(source, 'library/src/main/ets/Sensor.ets'), 'v1');
  linked.push({
    packageName: 'sensor',
    ohPackageName: '@local/sensor',
    harPath: path.join(source, 'library.har'),
  });
  linked.push({
    packageName: 'clock',
    ohPackageName: '@local/clock',
    harPath: path.join(flat, 'build/default/outputs/default/clock.har'),
    sourceModule: { root: flat, name: 'clock' },
  });
  for (const stale of [false, true]) {
    if (stale) write(path.join(source, 'library.har'), 'stale');
    invoke('--prepare-only');
    const entry = json(path.join(host, 'entry/oh-package.json5')).dependencies;
    const profile = json(path.join(host, 'build-profile.json5'));
    assert.equal(path.resolve(host, 'entry', entry['@local/sensor']), path.join(source, 'library'));
    assert.equal(profile.modules.length, 3);
    assert.equal(path.resolve(host, profile.modules[1].srcPath), path.join(source, 'library'));
    assert.equal(path.resolve(host, profile.modules[2].srcPath), flat);
    assert.equal(path.resolve(host, 'entry', entry['@local/clock']), flat);
    assert.equal(
      json(path.join(host, 'entry/src/main/resources/rawfile/clock.json')).value,
      'clock'
    );
    assert.match(entry['@expo-rnoh/expo'], /library\.har$/);
  }
  linked.pop();
  linked.pop();
  invoke('--prepare-only');
  assert.equal(json(path.join(host, 'build-profile.json5')).modules.length, 1);
});

test('run keeps local module outputs in .expo and syncs native edits and deletions', (t) => {
  const { project, host, tooling, invoke } = hostFixture(t);
  const root = path.join(project, 'custom/clock/harmony');
  const target = path.join(project, '.expo/harmony-local/clock');
  const file = 'src/main/ets/ClockModule.ets';
  write(path.join(root, file), 'v1');
  write(path.join(root, 'src/main/ets/Old.ets'), 'unused');
  write(path.join(root, 'build/default/outputs/default/clock.har'), 'old export');
  tooling.resolve().push({
    packageName: 'clock',
    ohPackageName: '@local/clock',
    harPath: path.join(root, 'build/default/outputs/default/clock.har'),
    sourceModule: { root, name: 'clock' },
  });
  const run = () =>
    buildHap(project, ['--emulator', '--metro-port=8081'], {
      tooling,
      applyMods: () => {},
      exec(tool) {
        const profile = json(path.join(host, 'build-profile.json5'));
        const entry = json(path.join(host, 'entry/oh-package.json5')).dependencies;
        assert.equal(path.resolve(host, profile.modules[1].srcPath), target);
        assert.equal(path.resolve(host, 'entry', entry['@local/clock']), target);
        if (tool === 'ohpm') write(path.join(target, 'oh-package-lock.json5'), {});
        if (tool === 'hvigorw') write(path.join(target, 'BuildProfile.ets'), 'generated');
      },
    });
  run();
  assert.equal(fs.readFileSync(path.join(target, file), 'utf8'), 'v1');
  assert.equal(fs.existsSync(path.join(target, 'build')), false);
  assert.equal(fs.existsSync(path.join(root, 'BuildProfile.ets')), false);
  assert.equal(fs.existsSync(path.join(root, 'oh-package-lock.json5')), false);
  write(path.join(root, file), 'v2');
  fs.unlinkSync(path.join(root, 'src/main/ets/Old.ets'));
  run();
  assert.equal(fs.readFileSync(path.join(target, file), 'utf8'), 'v2');
  assert.equal(fs.existsSync(path.join(target, 'src/main/ets/Old.ets')), false);
  invoke('--prepare-only');
  assert.equal(
    path.resolve(host, json(path.join(host, 'build-profile.json5')).modules[1].srcPath),
    root
  );
  fs.unlinkSync(path.join(target, file));
  fs.symlinkSync(path.join(root, file), path.join(target, file));
  assert.throws(run, /link/);
  assert.equal(fs.readFileSync(path.join(root, file), 'utf8'), 'v2');
});

test('release embeds production JS, passes the release build mode and skips OHPM only when requested', (t) => {
  const { project, host, tooling } = hostFixture(t);
  const calls = [];
  const run = (...args) =>
    buildHap(project, args, {
      tooling,
      applyMods: () => {},
      exec: (tool, args, opts) => {
        assert.equal(opts.env.NODE_ENV, 'production');
        calls.push([tool, ...args]);
      },
    });
  run('--variant=release', '--no-install', '--no-build-cache');
  assert.equal(calls.length, 2);
  assert.ok(calls[0].includes('export:embed'));
  assert.equal(calls[0][calls[0].indexOf('--dev') + 1], 'false');
  assert.ok(calls[1].includes('buildMode=release'));
  assert.ok(calls[1].includes('--no-incremental'));
  const page = fs.readFileSync(path.join(host, 'entry/src/main/ets/pages/Index.ets'), 'utf8');
  assert.doesNotMatch(page, /MetroJSBundleProvider|enableDebugger: true/);
  assert.throws(() => run('--variant=release', '--metro-port=8081'), /Release/);
  assert.throws(() => run('--variant=release', '--dev-client'), /Release/);
  assert.throws(() => run('--variant=unknown'), /variant/);
  run('--variant=debugOptimized');
  const cmake = () => fs.readFileSync(path.join(host, 'entry/src/main/cpp/CMakeLists.txt'), 'utf8');
  assert.match(cmake(), /add_compile_options\(-O2\)/);
  run('--variant=debug');
  assert.doesNotMatch(cmake(), /add_compile_options\(-O2\)/);
  assert.ok(calls.at(-1).includes('buildMode=debug'));
});

test('Fast Refresh starts without expo-dev-client and does not leak into embedded builds', (t) => {
  const { project, host, tooling, invoke } = hostFixture(t);
  const config = path.join(project, 'signing/signing-config.json5');
  const old = process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE;
  process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE = config;
  t.after(() => {
    if (old === undefined) delete process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE;
    else process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE = old;
  });
  assert.throws(() => invoke('--sign', '--metro-port=8082'), /Missing HarmonyOS signing config/);
  write(path.join(project, 'node_modules/json5/index.js'), 'module.exports=JSON');
  write(path.join(project, 'signing/material'));
  write(config, {
    app: {
      signingConfigs: [
        {
          name: 'default',
          material: { storeFile: 'material', certpath: 'material', profile: 'material' },
        },
      ],
    },
  });
  const commands = [];
  buildHap(project, ['--sign', '--metro-port=8082'], {
    tooling,
    applyMods: () => {},
    exec: (tool, args, opts) => {
      commands.push(tool);
      assert.equal(opts.env.NODE_ENV, 'development');
      if (tool === 'hvigorw') write(signedHapPath(host));
    },
  });
  assert.deepEqual(commands, ['ohpm', 'hvigorw']);
  const page = () => fs.readFileSync(path.join(host, 'entry/src/main/ets/pages/Index.ets'), 'utf8');
  const permissions = () =>
    json(path.join(host, 'entry/src/main/module.json5')).module.requestPermissions ?? [];
  assert.ok(
    page().includes(
      'http://127.0.0.1:8082/.expo/.virtual-metro-entry.bundle?platform=harmony&dev=true&minify=false&hot=true'
    )
  );
  assert.match(page(), /bundle: this.metro, enableDebugger: true/);
  assert.ok(permissions().some((p) => p.name === 'ohos.permission.INTERNET'));
  invoke('--prepare-only', '--bundle');
  assert.doesNotMatch(page(), /MetroJSBundleProvider|enableDebugger: true/);
  assert.ok(!permissions().some((p) => p.name === 'ohos.permission.INTERNET'));
});

test('Metro debug build auto-enables Dev Client overlay when dev-client packages are installed', (t) => {
  const { project, host, tooling } = hostFixture(t, { dev: true });
  const config = path.join(project, 'signing/signing-config.json5');
  const old = process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE;
  process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE = config;
  t.after(() => {
    if (old === undefined) delete process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE;
    else process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE = old;
  });
  write(path.join(project, 'node_modules/json5/index.js'), 'module.exports=JSON');
  write(path.join(project, 'signing/material'));
  write(config, {
    app: {
      signingConfigs: [
        {
          name: 'default',
          material: { storeFile: 'material', certpath: 'material', profile: 'material' },
        },
      ],
    },
  });
  buildHap(project, ['--sign', '--metro-port=8082'], {
    tooling,
    applyMods: () => {},
    exec: (tool) => {
      if (tool === 'hvigorw') write(signedHapPath(host));
    },
  });
  const page = fs.readFileSync(path.join(host, 'entry/src/main/ets/pages/Index.ets'), 'utf8');
  assert.match(page, /LauncherView\(\{ open:[\s\S]*defaultUrl: 'http:\/\/127\.0\.0\.1:8082/);
  assert.match(page, /onGoHome:/);
  assert.doesNotMatch(page, /Button\('开发首页'\)/);
});

test('signed build always restores the unsigned DevEco profile, even on a failed Hvigor execution', (t) => {
  const { project, host, tooling } = hostFixture(t);
  const original = process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE;
  const config = path.join(project, 'fake/profile.json5');
  process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE = config;
  t.after(() => {
    if (original === undefined) delete process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE;
    else process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE = original;
  });
  write(path.join(project, 'node_modules/json5/index.js'), 'module.exports=JSON');
  write(path.join(project, 'fake/material'));
  write(config, {
    app: {
      signingConfigs: [
        {
          name: 'default',
          material: {
            storeFile: 'material',
            certpath: 'material',
            profile: 'material',
            storePassword: 'test-value',
          },
        },
      ],
    },
  });
  const profile = path.join(host, 'build-profile.json5');
  let fail = true;
  function exec(tool, args, opts) {
    if (tool === process.execPath || tool === 'ohpm') return;
    assert.equal(tool, 'hvigorw');
    assert.equal(opts.cwd, host);
    assert.equal(json(profile).app.signingConfigs[0].material.storePassword, 'test-value');
    if (fail) throw new Error('mock failure');
    write(signedHapPath(host));
  }
  const run = () => buildHap(project, ['--sign'], { tooling, exec, applyMods: () => {} });
  assert.throws(run, /mock failure/);
  assert.doesNotMatch(fs.readFileSync(profile, 'utf8'), /signingConfig|test-value/);
  fail = false;
  assert.equal(run(), host);
  assert.doesNotMatch(fs.readFileSync(profile, 'utf8'), /signingConfig|test-value/);
});

test('DevEco JSON5 signing survives prebuild, unsigned emulator builds, failures and --clean', (t) => {
  const { project, host, tooling, invoke } = hostFixture(t);
  const { prebuild } = require('../../packages/@expo/cli/src/run/harmony/prebuild.cjs');
  const env = process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE;
  delete process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE;
  t.after(() => {
    if (env !== undefined) process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE = env;
  });
  invoke('--prepare-only');
  const filename = path.join(host, 'build-profile.json5');
  const config = json(filename);
  config.app.products[0].signingConfig = 'phone';
  config.app.signingConfigs = [
    { name: 'default' },
    {
      name: 'phone',
      material: {
        storeFile: 'signing/file',
        certpath: 'signing/file',
        profile: 'signing/file',
        storePassword: 'test-only',
      },
    },
  ];
  const original = '// user-managed profile\n' + JSON.stringify(config, null, 2) + '\n';
  write(filename, original);
  write(path.join(host, 'signing/file'), 'sample');
  invoke('--prepare-only');
  assert.equal(fs.readFileSync(filename, 'utf8'), original);
  let signed = false;
  const exec = (tool) => {
    if (tool !== 'hvigorw') return;
    const actual = json(filename).app;
    if (!signed) {
      assert.equal(actual.signingConfigs, undefined);
      return;
    }
    assert.equal(actual.products[0].signingConfig, 'phone');
    assert.equal(actual.signingConfigs[0].material.storeFile, path.join(host, 'signing/file'));
    throw new Error('mock signing failure');
  };
  const opts = { tooling, exec, applyMods: () => {} };
  buildHap(project, ['--emulator', '--metro-port=8081'], opts);
  assert.equal(fs.readFileSync(filename, 'utf8'), original);
  signed = true;
  assert.throws(() => buildHap(project, ['--sign'], opts), /mock signing failure/);
  assert.equal(fs.readFileSync(filename, 'utf8'), original);
  prebuild(project, ['--clean', '--no-install'], (app, args, settings) =>
    buildHap(app, args, { ...settings, ...opts })
  );
  assert.equal(fs.readFileSync(filename, 'utf8'), original);
  assert.equal(fs.readFileSync(path.join(host, 'signing/file'), 'utf8'), 'sample');
});

test('automatic credentials are app-specific, debug-only and never override explicit settings', (t) => {
  const { project, host } = hostFixture(t);
  const {
    autoProfile,
    findSigning,
  } = require('../../packages/@expo/cli/src/run/harmony/signing.cjs');
  const env = process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE;
  delete process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE;
  t.after(() => {
    if (env === undefined) delete process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE;
    else process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE = env;
  });
  const bundleName = 'com.example.test';
  const file = autoProfile(project, bundleName);
  write(file, { app: { products: [] } });
  assert.equal(findSigning(project, host, { bundleName }), undefined);
  write(path.join(path.dirname(file), 'material'));
  write(file, {
    app: {
      signingConfigs: [
        {
          name: 'debug',
          material: { profile: 'material', certpath: 'material', storeFile: 'material' },
        },
      ],
    },
  });
  assert.equal(findSigning(project, host, { bundleName }).name, 'debug');
  assert.equal(findSigning(project, host, { bundleName, release: true }), undefined);
  assert.equal(findSigning(project, host, { bundleName: 'org.example.other' }), undefined);
  process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE = 'missing.json5';
  assert.throws(
    () => findSigning(project, host, { bundleName }),
    /EXPO_HARMONY_SIGNING_CONFIG_FILE/
  );
});

const {
  getHostTemplate,
  copyHostTemplates,
  prepareHostSkeleton,
} = require('../../packages/@expo/cli/src/run/harmony/host-template.cjs');

test('offline creator and packaged builder generate the same host from the bare template', (t) => {
  const project = tempProject(t);
  const assets = path.join(project, 'assets');
  const exp = {
    name: 'App',
    version: '1.2.3',
    harmony: {
      bundleName: 'org.test.hello',
      versionCode: 32,
      label: '示例 "SDK" {{bundleName}}',
      backgroundColor: '#FAB123',
      signingConfigs: [{ material: { storePassword: 'must-not-be-copied' } }],
    },
  };
  assert.equal(getHostTemplate(), path.resolve(__dirname, '../../template-files/harmony-host'));
  assert(!fs.existsSync(path.join(__dirname, 'entry')));
  const packed = copyHostTemplates(assets);
  assert.ok(
    !packed.files.some((name) => /signing|\.p12|\.cer|\.pem|\.p7b|key[s]?\.json/.test(name))
  );
  assert.deepEqual(copyHostTemplates(assets).changed, []);
  const installed = require(path.join(assets, 'host-template.cjs'));
  assert.equal(installed.getHostTemplate(), fs.realpathSync(path.join(assets, 'host')));
  const first = prepareHostSkeleton(path.join(project, 'harmony'), exp);
  const second = installed.prepareHostSkeleton(path.join(project, 'staging'), exp);
  assert.deepEqual(first.files, second.files);
  for (const file of first.files) {
    const src = fs.readFileSync(path.join(first.destination, file));
    assert(src.equals(fs.readFileSync(path.join(second.destination, file))), file);
    assert(!src.includes('must-not-be-copied'), file);
  }
  const read = (file) => json(path.join(first.destination, file));
  assert.equal(read('AppScope/app.json5').app.versionCode, 32);
  assert.equal(read('AppScope/app.json5').app.versionName, exp.version);
  assert.equal(
    read('AppScope/resources/base/element/string.json').string[0].value,
    exp.harmony.label
  );
  assert.equal(read('AppScope/resources/base/element/color.json').color[0].value, '#FAB123');
  assert.equal(read('build-profile.json5').modules[0].name, 'entry');
  assert.equal(read('entry/src/main/module.json5').module.extensionAbilities.length, 0);
  assert.deepEqual(installed.prepareHostSkeleton(second.destination, exp).changed, []);
});

test('repeat preparation tracks changes and keeps unrelated resources and custom native files', (t) => {
  const project = tempProject(t);
  const dest = path.join(project, 'harmony');
  const exp = { name: 'First', android: { package: 'org.android.fallback' } };
  const task = 'entry/src/main/ets/ExpoTaskExtension.ets';
  const first = prepareHostSkeleton(dest, exp, { tasks: true });
  assert.ok(first.files.includes(task));
  const strings = 'AppScope/resources/base/element/string.json';
  const business = 'AppScope/resources/base/element/business.json';
  write(path.join(dest, business), { keep: true });
  write(path.join(dest, strings), {
    string: [
      { name: 'app_name', value: 'First' },
      { name: 'custom', value: 'Keep me' },
    ],
  });
  const changed = prepareHostSkeleton(dest, { ...exp, name: 'Second' });
  assert(changed.changed.includes(task));
  assert(!fs.existsSync(path.join(dest, task)));
  assert.deepEqual(json(path.join(dest, business)), { keep: true });
  assert.deepEqual(json(path.join(dest, strings)).string, [
    { name: 'app_name', value: 'Second' },
    { name: 'custom', value: 'Keep me' },
  ]);
  write(path.join(dest, task), '// custom extension');
  assert.deepEqual(prepareHostSkeleton(dest, { ...exp, name: 'Second' }).changed, []);
  assert.equal(fs.readFileSync(path.join(dest, task), 'utf8'), '// custom extension');
});

test('offline preparation validates ownership, mapped paths and links before writing', (t) => {
  const root = tempProject(t);
  const dest = path.join(root, 'harmony');
  const exp = { name: 'Demo', harmony: { bundleName: 'org.demo.app' } };
  write(path.join(dest, 'mine'), 'preserve');
  assert.throws(() => prepareHostSkeleton(dest, exp), /unmanaged/);
  write(path.join(dest, marker), 'create-expo\n');
  fs.symlinkSync(root, path.join(dest, 'AppScope'), 'dir');
  assert.throws(() => prepareHostSkeleton(dest, exp), /link/);
  assert(!fs.existsSync(path.join(dest, 'build-profile.json5')));
  fs.unlinkSync(path.join(dest, 'AppScope'));
  const out = path.join(root, 'assets');
  copyHostTemplates(out);
  write(path.join(out, 'template-files/harmony-paths.json'), {
    paths: { 'app.json5': 'AppScope/../../mine' },
  });
  const installed = require(path.join(out, 'host-template.cjs'));
  assert.throws(() => installed.prepareHostSkeleton(dest, exp), /Unsafe Harmony/);
  assert(!fs.existsSync(path.join(dest, 'build-profile.json5')));
  assert.equal(fs.readFileSync(path.join(dest, 'mine'), 'utf8'), 'preserve');
});

test('prebuild can stage a sibling host without touching the current native project', (t) => {
  const { project, host, tooling } = hostFixture(t);
  const saved = path.join(host, 'entry/src/main/ets/EntryAbility.ets');
  write(saved, '// custom entry');
  const stage = fs.mkdtempSync(path.join(project, '.harmony-stage-'));
  const result = buildHap(project, ['--prepare-only'], { destination: stage, tooling });
  assert.equal(result, stage);
  assert.equal(fs.readFileSync(path.join(stage, marker), 'utf8'), 'create-expo\n');
  assert.equal(fs.readFileSync(saved, 'utf8'), '// custom entry');
  assert(!fs.existsSync(path.join(host, 'AppScope')));
  assert.throws(
    () =>
      buildHap(project, ['--prepare-only'], { destination: path.join(stage, 'nested'), tooling }),
    /directly inside/
  );
  for (const file of Object.values(json(path.join(stage, 'entry/oh-package.json5')).dependencies)) {
    assert.ok(fs.existsSync(path.resolve(host, 'entry', file)));
  }
});

test('prebuild evaluates Expo plugins on the generated Harmony project and preserves existing permissions', (t) => {
  const { project, tooling, host } = hostFixture(t);
  const plugins = path.resolve(__dirname, '../../packages/@expo/config-plugins');
  write(path.join(project, 'app.json'), {
    expo: {
      name: 'Demo',
      slug: 'demo',
      platforms: ['harmony'],
      harmony: {
        bundleName: 'org.test.app',
        permissions: [
          'ohos.permission.INTERNET',
          'ohos.permission.CAMERA',
          'ohos.permission.CAMERA',
        ],
      },
      plugins: ['./plugin.js'],
    },
  });
  write(
    path.join(project, 'plugin.js'),
    `
    const mods = require(${JSON.stringify(plugins)});
    module.exports = config => {
      for(const method of ['withHarmonyModuleJson5','withHarmonyAppJson5','withHarmonyOhPackage','withHarmonyEntryOhPackage','withHarmonyBuildProfile']) {
        config = mods[method](config, async cfg => {
          cfg.modResults.testMod = method;
          return cfg;
        });
      }
      return config;
    };
  `
  );
  buildHap(project, ['--prepare-only'], { tooling });
  const manifest = json(path.join(host, 'entry/src/main/module.json5'));
  assert.equal(manifest.testMod, 'withHarmonyModuleJson5');
  for (const name of ['ohos.permission.CAMERA', 'ohos.permission.INTERNET']) {
    assert.equal(manifest.module.requestPermissions.filter((p) => p.name === name).length, 1);
  }
  assert.equal(json(path.join(host, 'AppScope/app.json5')).testMod, 'withHarmonyAppJson5');
  assert.equal(json(path.join(host, 'oh-package.json5')).testMod, 'withHarmonyOhPackage');
  assert.equal(
    json(path.join(host, 'entry/oh-package.json5')).testMod,
    'withHarmonyEntryOhPackage'
  );
  assert.equal(json(path.join(host, 'build-profile.json5')).testMod, 'withHarmonyBuildProfile');
});

test('rnoh-packages links legacy @react-native-ohos packages and custom harmony.autolinking packages without regression', (t) => {
  const linkRnoh = require('../../packages/@expo/cli/src/run/harmony/rnoh-packages.cjs');

  function createHost(app) {
    const dest = path.join(app, 'harmony');
    write(
      path.join(dest, 'entry/src/main/cpp/PackageProvider.cpp'),
      [
        '#include "RNOH/PackageProvider.h"',
        '#include "ExpoPackage.h"',
        'namespace rnoh {',
        'std::vector<std::shared_ptr<Package>> PackageProvider::getPackages(Package::Context ctx) {',
        '  return {std::make_shared<ExpoPackage>(ctx)};',
        '}',
        '} // namespace rnoh',
        '',
      ].join('\n')
    );
    fs.mkdirSync(path.join(dest, 'entry/src/main/ets'), { recursive: true });
    return dest;
  }

  // Case 1: Legacy packages (including screens 4.9.1 adapter + safe-area with harmony.autolinking)
  {
    const app = tempProject(t);
    const dest = createHost(app);
    write(path.join(app, 'package.json'), {
      dependencies: {
        '@react-native-ohos/react-native-worklets': '1.0.1',
        '@react-native-ohos/react-native-reanimated': '4.0.2',
        '@react-native-ohos/react-native-gesture-handler': '2.30.2',
        '@react-native-ohos/react-native-safe-area-context': '5.6.5',
        '@react-native-ohos/react-native-screens': '4.9.1',
      },
    });
    const addLegacy = (name, harName, extraPkg = {}) => {
      const dir = path.join(app, 'node_modules', name);
      write(path.join(dir, 'package.json'), { name, ...extraPkg });
      write(path.join(dir, 'harmony', harName + '.har'), 'har');
    };
    addLegacy('@react-native-ohos/react-native-worklets', 'worklets');
    addLegacy('@react-native-ohos/react-native-reanimated', 'reanimated');
    addLegacy('@react-native-ohos/react-native-gesture-handler', 'gesture_handler');
    addLegacy('@react-native-ohos/react-native-safe-area-context', 'safe_area', {
      harmony: {
        alias: 'react-native-safe-area-context',
        autolinking: {
          ohPackageName: '@react-native-ohos/react-native-safe-area-context',
          cppPackageClassName: 'SafeAreaViewPackage',
          etsPackageClassName: 'SafeAreaViewPackage',
          cmakeLibraryTargetName: 'rnoh_safe_area',
        },
      },
    });
    addLegacy('@react-native-ohos/react-native-screens', 'screens');

    const modules = linkRnoh(app, dest);
    assert.deepEqual(Object.keys(modules), [
      '@react-native-ohos/react-native-worklets',
      '@react-native-ohos/react-native-reanimated',
      '@react-native-ohos/react-native-gesture-handler',
      '@react-native-ohos/react-native-safe-area-context',
      '@react-native-ohos/react-native-screens',
    ]);
    const ets = fs.readFileSync(path.join(dest, 'entry/src/main/ets/Extras.ets'), 'utf8');
    assert.match(ets, /class ExpoScreensPackage extends ScreensPackage/);
    assert.match(ets, /RNSScreenContentWrapper/);
    assert.match(
      ets,
      /import \{ ReanimatedWorkletPackage \} from '@react-native-ohos\/react-native-worklets';/
    );
    assert.match(ets, /new SafeAreaViewPackage\(ctx\)/);
    // Deduplication: SafeAreaViewPackage appears only once
    assert.equal(ets.match(/SafeAreaViewPackage/g).length, 2); // 1 import + 1 new
    const cmake = fs.readFileSync(path.join(dest, 'entry/src/main/cpp/Extras.cmake'), 'utf8');
    assert.match(cmake, /target_compile_definitions\(rnoh_app PRIVATE EXPO_WITH_WORKLETS=1\)/);
    assert.match(cmake, /target_link_libraries\(rnoh_app PUBLIC rnoh_screens\)/);
    assert.match(cmake, /target_link_libraries\(rnoh_app PUBLIC rnoh_safe_area\)/);
  }

  // Case 2: Custom harmony.autolinking packages (@oh-rn/react-native-screens, default-config package, npm alias, and ignored Expo module)
  {
    const app = tempProject(t);
    const dest = createHost(app);
    write(path.join(app, 'package.json'), {
      dependencies: {
        '@oh-rn/react-native-screens': '4.26.2-oh.1',
        '@custom/my-widget': '1.0.0',
        'aliased-native-lib': 'npm:@acme/harmony-lib@1.0.0',
        'expo-sample': '1.0.0',
        'not-installed-dep': '1.0.0',
      },
    });

    const screensDir = path.join(app, 'node_modules/@oh-rn/react-native-screens');
    write(path.join(screensDir, 'package.json'), {
      name: '@oh-rn/react-native-screens',
      version: '4.26.2-oh.1',
      harmony: {
        alias: 'react-native-screens',
        autolinking: {
          ohPackageName: '@oh-rn/react-native-screens',
          cppPackageClassName: 'ScreensPackage',
          etsPackageClassName: 'ScreensPackage',
          cmakeLibraryTargetName: 'screens',
        },
      },
    });
    write(path.join(screensDir, 'harmony/screens.har'), 'har');

    const customDir = path.join(app, 'node_modules/@custom/my-widget');
    write(path.join(customDir, 'package.json'), {
      name: '@custom/my-widget',
      harmony: { autolinking: true },
    });
    write(path.join(customDir, 'harmony/my_widget.har'), 'har');

    const aliasDir = path.join(app, 'node_modules/aliased-native-lib');
    write(path.join(aliasDir, 'package.json'), {
      name: '@acme/harmony-lib',
      harmony: {
        alias: 'aliased-native-lib',
        autolinking: {
          ohPackageName: '@acme/harmony-lib',
          cppPackageClassName: 'HarmonyLibPackage',
          etsPackageClassName: 'HarmonyLibPackage',
          cmakeLibraryTargetName: 'acme_harmony_lib',
          mainHarPath: 'dist/lib.har',
        },
      },
    });
    write(path.join(aliasDir, 'dist/lib.har'), 'har');

    // Expo module should be skipped even if it has a HAR
    const expoDir = path.join(app, 'node_modules/expo-sample');
    write(path.join(expoDir, 'package.json'), {
      name: 'expo-sample',
      harmony: { autolinking: true },
    });
    write(path.join(expoDir, 'expo-module.config.json'), { platforms: ['harmony'] });
    write(path.join(expoDir, 'harmony/library.har'), 'har');

    const modules = linkRnoh(app, dest);
    assert.deepEqual(Object.keys(modules).sort(), [
      '@acme/harmony-lib',
      '@oh-rn/react-native-screens',
      '@rnoh/custom--my-widget',
    ]);
    assert.equal(
      fs.realpathSync(modules['@oh-rn/react-native-screens']),
      fs.realpathSync(path.join(screensDir, 'harmony/screens.har'))
    );
    assert.equal(
      fs.realpathSync(modules['@acme/harmony-lib']),
      fs.realpathSync(path.join(aliasDir, 'dist/lib.har'))
    );

    const ets = fs.readFileSync(path.join(dest, 'entry/src/main/ets/Extras.ets'), 'utf8');
    assert.doesNotMatch(ets, /ExpoScreensPackage/);
    assert.match(ets, /import ScreensPackage from '@oh-rn\/react-native-screens';/);
    assert.match(ets, /import CustomMyWidgetPackage from '@rnoh\/custom--my-widget';/);
    assert.match(ets, /import HarmonyLibPackage from '@acme\/harmony-lib';/);
    assert.match(ets, /new ScreensPackage\(ctx\)/);

    const cpp = fs.readFileSync(path.join(dest, 'entry/src/main/cpp/PackageProvider.cpp'), 'utf8');
    assert.match(cpp, /#include "ScreensPackage\.h"/);
    assert.match(cpp, /#include "CustomMyWidgetPackage\.h"/);
    assert.match(cpp, /#include "HarmonyLibPackage\.h"/);
    assert.match(cpp, /std::make_shared<ScreensPackage>\(ctx\)/);

    const cmake = fs.readFileSync(path.join(dest, 'entry/src/main/cpp/Extras.cmake'), 'utf8');
    assert.match(cmake, /target_link_libraries\(rnoh_app PUBLIC screens\)/);
    assert.match(cmake, /target_link_libraries\(rnoh_app PUBLIC rnoh__custom__my_widget\)/);
    assert.match(cmake, /target_link_libraries\(rnoh_app PUBLIC acme_harmony_lib\)/);
  }
});

test('host and library build-profile templates omit hardcoded targetSdkVersion so local DevEco SDK is used', () => {
  const repoRoot = path.resolve(__dirname, '../..');
  for (const rel of [
    'template-files/harmony-host/build-profile.json5',
    'packages/@expo/cli/src/run/harmony/library/build-profile.json5',
    'packages/expo-module-template/harmony/build-profile.json5',
  ]) {
    const profile = json(path.join(repoRoot, rel));
    const product = profile.app.products[0];
    assert.equal(product.compatibleSdkVersion, '6.0.1(21)', rel);
    assert.equal(product.targetSdkVersion, undefined, rel);
  }
});

test('resolveDevEcoSdkHome prefers sibling sdk paired with hvigorw on PATH over legacy LOCALAPPDATA sdk', (t) => {
  const { resolveDevEcoSdkHome } = require('../../packages/@expo/cli/src/run/harmony/spawn.cjs');
  const tmp = tempProject(t);
  const devEcoRoot = path.join(tmp, 'DevEco Studio');
  const hvigorBin = path.join(devEcoRoot, 'tools', 'hvigor', 'bin');
  const devEcoSdk = path.join(devEcoRoot, 'sdk');
  const legacyLocalAppData = path.join(tmp, 'LocalAppData');
  const legacySdk = path.join(legacyLocalAppData, 'Huawei', 'Sdk');
  write(path.join(hvigorBin, 'hvigorw.bat'), '@echo off\n');
  fs.mkdirSync(path.join(devEcoSdk, 'default'), { recursive: true });
  fs.mkdirSync(legacySdk, { recursive: true });

  const resolved = resolveDevEcoSdkHome(
    {
      PATH: hvigorBin,
      LOCALAPPDATA: legacyLocalAppData,
    },
    'win32'
  );
  assert.equal(resolved, devEcoSdk);

  // Without PATH match, ProgramFiles DevEco Studio sdk takes priority over legacy LOCALAPPDATA sdk.
  const programFiles = path.join(tmp, 'ProgramFiles');
  const programFilesSdk = path.join(programFiles, 'Huawei', 'DevEco Studio', 'sdk');
  fs.mkdirSync(programFilesSdk, { recursive: true });
  const fallback = resolveDevEcoSdkHome(
    {
      PATH: '',
      ProgramFiles: programFiles,
      LOCALAPPDATA: legacyLocalAppData,
    },
    'win32'
  );
  assert.equal(fallback, programFilesSdk);
});

test('cli and buildHap forward --abi=x86_64 into entry/build-profile.json5 for Windows x86_64 emulators', (t) => {
  const seen = [];
  const exec = (cmd, args) => {
    seen.push([cmd, args]);
    if (cmd === 'hdc' && args[0] === 'list') return '127.0.0.1:12345\n';
    if (cmd === 'hdc' && args.includes('pidof')) return '';
    if (cmd === 'hdc' && args.includes('install')) return 'install bundle successfully';
    if (cmd === 'hdc' && args.includes('start')) return 'start ability successfully';
    return '';
  };
  main(['run', '--emulator', '--device=127.0.0.1:12345', '--abi=x86_64'], {
    app,
    exec,
    getConfig: () => ({ exp: { harmony: { bundleName: 'com.demo.win' } } }),
  });
  const buildCall = seen.find(
    ([cmd, args]) => cmd === process.execPath && args[0].endsWith('build-hap.cjs')
  );
  assert.ok(buildCall, 'expected build-hap.cjs invocation');
  assert.ok(buildCall[1].includes('--abi=x86_64'), 'expected --abi=x86_64 to be forwarded');

  const { project, host, tooling } = hostFixture(t);
  buildHap(project, ['--prepare-only', '--abi=x86_64'], { tooling });
  const entryProfile = json(path.join(host, 'entry/build-profile.json5'));
  assert.deepEqual(entryProfile.buildOption.externalNativeOptions.abiFilters, ['x86_64']);
});

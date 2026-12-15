const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { test } = require('node:test');
const { main } = require('../../packages/@expo/cli/src/run/harmony/cli.cjs');
const { buildHap, hostDirectory, signedHapPath } = require('./build-hap.cjs');

const app = path.resolve('example with spaces');
const hap = path.join(
  app,
  '.expo/harmony-host/entry/build/default/outputs/default/entry-default-signed.hap'
);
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
    if (params[2] === 'install') return installed;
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
  for (const name of ['ExpoPackage.h', 'ExpoSurface.h'])
    write(path.join(pkg('expo-modules-core'), 'harmony/library/src/main/cpp', name));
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
  assert.equal(
    getHostTemplate(),
    path.resolve(__dirname, '../../templates/expo-template-bare-minimum/harmony')
  );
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

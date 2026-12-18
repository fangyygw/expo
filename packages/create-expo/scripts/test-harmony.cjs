// Build create-expo first, then run: node --test scripts/test-harmony.cjs
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { fileURLToPath } = require('node:url');

const cli = path.resolve(__dirname, '../bin/create-expo.js');
const release = path.resolve(__dirname, '../../../.expo/harmony-release');
const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const digest = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

// Preload only in child processes. Record even attempts the CLI catches and ignores.
// No registry, package manager, git, or external service is needed to run these tests.
function offlineGuard() {
  const deny = (operation) => () => {
    require('node:fs').appendFileSync(process.env.OFFLINE_VIOLATIONS, operation + '\n');
    throw Error('Unexpected offline CLI operation: ' + operation);
  };
  globalThis.fetch = deny('fetch');
  require('node:net').Socket.prototype.connect = deny('socket.connect');
  require('node:dgram').Socket.prototype.send = deny('dgram.send');
  for (const protocol of ['http', 'https']) {
    const transport = require('node:' + protocol);
    transport.request = deny(protocol + '.request');
    transport.get = deny(protocol + '.get');
  }
  const processes = require('node:child_process');
  for (const method of [
    'spawn',
    'exec',
    'execFile',
    'spawnSync',
    'execSync',
    'execFileSync',
    'fork',
  ]) {
    processes[method] = deny('child_process.' + method);
  }
  require('node:module').syncBuiltinESMExports();
}

function fixture(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'create-expo-rnoh-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const home = path.join(root, 'home');
  const preload = path.join(root, 'offline.cjs');
  const violations = path.join(root, 'blocked.log');
  fs.mkdirSync(home);
  fs.writeFileSync(preload, '(' + offlineGuard.toString() + ')();\n');
  fs.writeFileSync(violations, '');

  function invoke(args, success = true, { cwd = root, sdkDir, userAgent } = {}) {
    const child = spawnSync(process.execPath, ['--require', preload, cli, ...args], {
      cwd,
      // Do not forward the invoking user's SDK settings, signing or registry environment.
      env: {
        HOME: home,
        USERPROFILE: home,
        XDG_CONFIG_HOME: home,
        TMPDIR: root,
        TEMP: root,
        TMP: root,
        PATH: path.dirname(process.execPath),
        OFFLINE_VIOLATIONS: violations,
        NO_COLOR: '1',
        ...(sdkDir ? { EXPO_HARMONY_SDK_DIR: sdkDir } : {}),
        ...(userAgent ? { npm_config_user_agent: userAgent } : {}),
      },
      stdio: ['ignore', 'pipe', 'pipe'],
      encoding: 'utf8',
      timeout: 20000,
    });
    if (child.error) throw child.error;
    const output = child.stdout + child.stderr;
    assert.equal(fs.readFileSync(violations, 'utf8'), '', output);
    assert.equal(child.signal, null, output);
    if (success) assert.equal(child.status, 0, output);
    else {
      assert.ok(child.status > 0, 'CLI accepted invalid input: ' + output);
      assert.doesNotMatch(output, /MODULE_NOT_FOUND|ERR_MODULE_NOT_FOUND|SyntaxError/);
    }
    return output;
  }

  function create(name, flags = [], success = true, options = {}) {
    const output = invoke(
      [...(name ? [name] : []), '--no-install', '--no-agents-md', '--yes', '--no-git', ...flags],
      success,
      options
    );
    const dir = path.join(options.cwd ?? root, name);
    if (!success) return { dir, output };
    const pkg = json(path.join(dir, 'package.json'));
    const app = json(path.join(dir, 'app.json')).expo;
    assert.deepEqual(app.platforms, ['android', 'ios', 'web', 'harmony']);
    assert.ok(fs.statSync(path.join(dir, '.pnpmfile.cjs')).isFile());
    assert.match(app.android.package, /^com\.[a-z][a-z0-9.]+$/);
    assert.match(app.ios.bundleIdentifier, /^(org\.name|com\.example)\.[a-z][a-z0-9]+$/);
    for (const platform of ['android', 'ios']) {
      assert.equal(pkg.scripts[platform], 'expo run:' + platform);
      assert.equal(pkg.scripts['prebuild:' + platform], 'expo prebuild --platform ' + platform);
    }
    assert.match(app.harmony.bundleName, /^[A-Za-z][A-Za-z0-9_.]*$/);
    if (fs.existsSync(path.join(dir, 'harmony'))) {
      assert.equal(
        json(path.join(dir, 'harmony/AppScope/app.json5')).app.bundleName,
        app.harmony.bundleName
      );
      assert.ok(fs.statSync(path.join(dir, 'harmony/.expo-rnoh-generated')).isFile());
    }
    if (fs.existsSync(path.join(dir, 'tsconfig.json'))) {
      assert.ok(json(path.join(dir, 'tsconfig.json')).exclude.includes('modules/*/harmony'));
    }
    const variant = flags.includes('--dev-client') ? ' --dev-client' : '';
    assert.equal(pkg.scripts.start, 'expo start' + variant);
    assert.ok(pkg.devDependencies['expo-doctor']);
    assert.equal(pkg.scripts.harmony, 'expo run:harmony' + variant);
    assert.equal(pkg.scripts['run:harmony'], 'expo run:harmony' + variant);
    assert.equal(pkg.scripts['build:harmony'], 'expo build:harmony' + variant);
    assert.equal(pkg.scripts['prebuild:harmony'], 'expo prebuild --platform harmony' + variant);
    for (const file of [
      'node_modules',
      'AGENTS.md',
      '.claude/settings.json',
      '.git',
      'harmony/signing',
    ]) {
      assert.equal(fs.existsSync(path.join(dir, file)), false, 'unexpected ' + file);
    }
    const dependencies = { ...pkg.devDependencies, ...pkg.dependencies };
    assert.ok(dependencies.expo);
    assert.ok(!JSON.stringify(pkg).includes('harmony-tools'));
    if (!options.sdkDir && !flags.some((arg) => /^--sdk-dir(?:=|$)/.test(arg))) {
      if (fs.existsSync(path.join(dir, 'tsconfig.json'))) {
        assert.ok(
          json(path.join(dir, 'tsconfig.json')).exclude.includes('**/harmony/**/hvigorfile.ts')
        );
      }
      assert.match(dependencies.expo, /^npm:@expo-rnoh\/expo@.+/);
      assert.doesNotMatch(JSON.stringify(dependencies), /workspace:|file:/);
    }
    return { dir, pkg, app, dependencies };
  }
  return { root, home, invoke, create };
}

test('the published CLI identifies itself and documents the offline Harmony options', (t) => {
  const { invoke } = fixture(t);
  const pkg = json(path.resolve(__dirname, '../package.json'));
  assert.equal(pkg.name, 'create-expo-oh');
  assert.equal(pkg.bin[pkg.name], './bin/create-expo.js');
  const help = invoke(['--help']);
  assert.ok(help.includes(pkg.name), help);
  for (const option of [
    '--harmony',
    '--template',
    '--bundle-name',
    '--sdk-dir',
    '--dev-client',
    '--no-install',
    '--no-agents-md',
    '--no-git',
    '--upstream',
    '--example',
  ]) {
    assert.ok(help.includes(option), 'missing help: ' + option);
  }
  assert.ok(invoke(['--version']).includes(pkg.version));
});

test('the default project uses the Router entry and Harmony npm aliases offline', (t) => {
  const { pkg, dependencies } = fixture(t).create('project');
  assert.equal(pkg.main, 'expo-router/entry');
  assert.match(dependencies['expo-router'], /^npm:@expo-rnoh\/expo-router@.+/);
  assert.equal(dependencies['react-native-reanimated'], '4.5.1');
  assert.equal(dependencies['react-native-worklets'], '0.10.1');
  assert.ok(dependencies['react-native-web']);
  assert.equal(dependencies['expo-dev-client'], undefined);
  assert.doesNotMatch(pkg.scripts.harmony, /--dev-client/);
});

test('--yes without a project path uses the empty working directory itself', (t) => {
  const { root, create } = fixture(t);
  const cwd = path.join(root, 'new-app');
  fs.mkdirSync(cwd);
  const { app, pkg } = create('', [], true, { cwd });
  assert.equal(app.slug, 'new-app');
  assert.equal(pkg.name, app.slug);
  assert.equal(pkg.main, 'expo-router/entry');
  assert.ok(fs.existsSync(path.join(cwd, 'src/app/_layout.tsx')));
  assert.equal(fs.existsSync(path.join(root, 'package.json')), false);
});

test('a pre-existing .gitignore survives with build and signing exclusions appended', (t) => {
  const { root, create } = fixture(t);
  const dir = path.join(root, 'tracked');
  fs.mkdirSync(dir);
  const file = path.join(dir, '.gitignore');
  const before = '# existing project\nprivate-work/';
  fs.writeFileSync(file, before);
  create('tracked');
  const after = fs.readFileSync(file, 'utf8');
  assert.ok(after.startsWith(before + '\n'));
  assert.match(after, /^signing\/$/m);
  assert.match(after, /^harmony\/local\.properties$/m);
});

test('bundled agent instructions are generated by default and Claude settings are conditional', (t) => {
  const { root, home, invoke, create } = fixture(t);
  const expected = fs.readFileSync(path.resolve(__dirname, '../template/agent-files/AGENTS.md'));
  assert.ok(expected.length > 0);
  const flags = ['--no-install', '--no-git', '-y'];
  invoke(['defaults', ...flags]);
  assert.deepEqual(fs.readFileSync(path.join(root, 'defaults/AGENTS.md')), expected);
  assert.equal(fs.existsSync(path.join(root, 'defaults/.claude/settings.json')), false);
  fs.mkdirSync(path.join(home, '.claude'));
  invoke(['configured', ...flags]);
  assert.deepEqual(fs.readFileSync(path.join(root, 'configured/AGENTS.md')), expected);
  const settings = json(path.join(root, 'configured/.claude/settings.json'));
  assert.equal(settings.enabledPlugins['expo@claude-plugins-official'], true);
  // create always passes --no-agents-md, even when this user has Claude configured.
  create('optout');
});

test('--upstream and --example select the original Expo help without running a download', (t) => {
  const { invoke } = fixture(t);
  for (const flags of [
    ['--upstream', '--help'],
    ['-e', 'with-router', '-h'],
  ]) {
    const help = invoke(flags, true, { userAgent: 'pnpm/10.28.2' });
    assert.match(help, /--template/);
    assert.match(help, /--example/);
    assert.match(help, /create-expo-oh\s+--upstream\s+--template/);
    assert.match(help, /github\.com\/expo\/examples/);
    assert.doesNotMatch(help, /--sdk-dir|--bundle-name|--dev-client/);
  }
});

test('Harmony options cannot be mixed with upstream examples or template creation', (t) => {
  const { root, invoke } = fixture(t);
  for (const flags of [
    ['--harmony', '--example', 'with-router'],
    ['-e', 'with-router', '--dev-client'],
    ['--example=with-router', '--bundle-name=com.example.demo'],
    ['--upstream', '--sdk-dir=invalid'],
  ]) {
    const message = invoke(['conflict', '--no-install', '--yes', ...flags], false);
    assert.match(message, /cannot combine.*Harmony.*(?:example|upstream)/i);
    assert.equal(fs.existsSync(path.join(root, 'conflict')), false);
  }
});

test('SDK 57 template requests stay local and a different SDK cannot silently fall back', (t) => {
  const { create } = fixture(t);
  const typed = create('typed', ['--template=expo-template-blank-typescript@sdk-57']);
  assert.equal(typed.pkg.main, 'index.ts');
  assert.ok(fs.existsSync(path.join(typed.dir, typed.pkg.main)));
  assert.equal(typed.dependencies['expo-router'], undefined);
  const router = create('routerapp', ['-t', 'default@57']);
  assert.equal(router.pkg.main, 'expo-router/entry');
  assert.match(router.dependencies.expo, /^npm:@expo-rnoh\/expo@>=(57\.\d+\.\d+)-oh\.\d+ <\1$/);
  assert.equal(router.pkg.pnpm.overrides.expo, router.dependencies.expo);
  assert.match(
    router.pkg.pnpm.overrides['@expo/package-manager'],
    /^npm:@expo-rnoh\/package-manager@>=(\d+\.\d+\.\d+)-oh\.\d+ <\1$/
  );
  const scoped = create('scoped', ['-t', '@expo-rnoh/expo-template-tabs']);
  const shorthand = create('shorthand', ['-t', 'tabs']);
  assert.deepEqual(scoped.dependencies, shorthand.dependencies);
  for (const dir of [scoped.dir, shorthand.dir]) {
    assert.ok(fs.existsSync(path.join(dir, 'app/(tabs)/index.tsx')));
  }
  const foreign = create('foreign', ['-t', '@other/expo-template-tabs'], false);
  assert.match(foreign.output, /Expected a Harmony template/);
  assert.equal(fs.existsSync(foreign.dir), false);
  const old = create('unsupported', ['--template', 'default@sdk-56'], false);
  assert.match(old.output, /sdk-56/i);
  assert.equal(fs.existsSync(old.dir), false);
});

for (const template of [
  'harmony',
  'default',
  'blank',
  'blank-typescript',
  'tabs',
  'bare-minimum',
  'battery',
]) {
  test('generates the ' + template + ' template without downloading it', (t) => {
    const { app, pkg, dir, dependencies } = fixture(t).create('example', [
      '--harmony',
      '--template',
      template,
      '--bundle-name',
      'com.example.app',
    ]);
    assert.equal(app.harmony.bundleName, 'com.example.app');
    if (template === 'bare-minimum') {
      assert.equal(app.android.package, 'com.example');
      assert.equal(app.ios.bundleIdentifier, 'org.name.example');
      assert.ok(fs.statSync(path.join(dir, 'android/gradlew')).mode & 0o111);
      assert.ok(
        fs.existsSync(path.join(dir, 'android/app/src/main/java/com/example/MainActivity.kt'))
      );
      assert.match(
        fs.readFileSync(path.join(dir, 'android/app/build.gradle'), 'utf8'),
        /applicationId "com\.example"/
      );
      assert.match(
        fs.readFileSync(path.join(dir, 'ios/example.xcodeproj/project.pbxproj'), 'utf8'),
        /PRODUCT_BUNDLE_IDENTIFIER = org\.name\.example;/
      );
      for (const platform of ['android', 'ios'])
        assert.ok(fs.existsSync(path.join(dir, platform, '.gitignore')));
      assert.equal(
        json(path.join(dir, 'harmony/AppScope/app.json5')).app.bundleName,
        app.harmony.bundleName
      );
      assert.ok(fs.statSync(path.join(dir, 'harmony/.expo-rnoh-generated')).isFile());
      assert.doesNotMatch(fs.readFileSync(path.join(dir, '.gitignore'), 'utf8'), /^\/harmony$/m);
    } else {
      for (const platform of ['android', 'ios', 'harmony'])
        assert.ok(!fs.existsSync(path.join(dir, platform)));
      const gitignore = fs.readFileSync(path.join(dir, '.gitignore'), 'utf8');
      assert.match(gitignore, /^\/android$/m);
      assert.match(gitignore, /^\/ios$/m);
      assert.match(gitignore, /^\/harmony$/m);
    }
    if (['harmony', 'default', 'tabs'].includes(template)) {
      assert.equal(pkg.main, 'expo-router/entry');
      assert.ok(
        fs.existsSync(path.join(dir, 'app/_layout.tsx')) ||
          fs.existsSync(path.join(dir, 'src/app/_layout.tsx'))
      );
    } else {
      assert.ok(fs.existsSync(path.join(dir, pkg.main)));
      assert.equal(dependencies['expo-router'], undefined);
    }
    if (template === 'battery') {
      assert.match(dependencies['expo-battery'], /^npm:@expo-rnoh\/expo-battery@.+/);
    }
  });
}

test('dev client is an explicit development variant', (t) => {
  const { dependencies, pkg } = fixture(t).create('development', ['--dev-client']);
  assert.match(dependencies['expo-dev-client'], /^npm:@expo-rnoh\/expo-dev-client@.+/);
  assert.match(pkg.scripts.harmony, /--dev-client\b/);
});

test('refuses to change an existing project even with --yes', (t) => {
  const { root, create } = fixture(t);
  const dir = path.join(root, 'existing');
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'package.json'), '{"name":"existing"}\n');
  fs.writeFileSync(path.join(dir, 'keep.txt'), 'untouched');
  create('existing', [], false);
  assert.deepEqual(fs.readdirSync(dir).sort(), ['keep.txt', 'package.json']);
  assert.equal(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'), '{"name":"existing"}\n');
  assert.equal(fs.readFileSync(path.join(dir, 'keep.txt'), 'utf8'), 'untouched');
});

test('invalid bundle name cannot generate a runnable project', (t) => {
  const { dir } = fixture(t).create('invalid', ['--bundle-name', 'bad bundle/name'], false);
  assert.equal(fs.existsSync(path.join(dir, 'harmony/.expo-rnoh-generated')), false);
});

function localFile(dir, spec) {
  assert.match(spec, /^file:/);
  return spec.startsWith('file://')
    ? fileURLToPath(spec)
    : path.resolve(dir, decodeURIComponent(spec.slice(5)));
}

test('local SDK with spaces resolves file aliases, rejects changed content and out-of-root paths', (t) => {
  const source = path.join(release, 'manifest.json');
  if (!fs.existsSync(source)) return t.skip('Build .expo/harmony-release to exercise --sdk-dir');
  const { root, create } = fixture(t);
  const sdk = path.join(root, 'local SDK with spaces');
  const manifest = json(source);
  fs.mkdirSync(sdk);
  // Copy just the distribution metadata and referenced archives. Never mutate or
  // link to real release artifacts, and do not copy any other SDK directories.
  for (const item of Object.values(manifest)) {
    for (const archive of [item, item.native].filter(Boolean)) {
      const from = fs.realpathSync(path.resolve(release, archive.file));
      assert.ok(from.startsWith(fs.realpathSync(release) + path.sep));
      assert.match(from, /\.(tgz|har)$/);
      const to = path.resolve(sdk, archive.file);
      assert.ok(to.startsWith(sdk + path.sep));
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(from, to);
    }
  }
  const save = () => fs.writeFileSync(path.join(sdk, 'manifest.json'), JSON.stringify(manifest));
  save();
  const aliases = path.join(release, 'aliases.json');
  if (fs.existsSync(aliases)) fs.copyFileSync(aliases, path.join(sdk, 'aliases.json'));
  const flags = ['--sdk-dir', sdk];
  const { dir, pkg, dependencies } = create('local', flags);
  for (const name of ['expo', 'expo-router', 'expo-doctor']) {
    const item = manifest[name];
    const expected = path.resolve(sdk, item.file);
    assert.equal(digest(expected), item.sha256);
    assert.equal(localFile(dir, dependencies[name]), expected);
    const overrides = pkg.pnpm.overrides;
    assert.equal(localFile(dir, overrides[name] ?? overrides[item.name]), expected);
  }

  const archive = path.resolve(sdk, manifest.expo.file);
  const viaEnv = create('envsdk', [], true, { sdkDir: sdk });
  assert.equal(localFile(viaEnv.dir, viaEnv.dependencies.expo), archive);
  const viaArg = create('argsdk', ['--sdk-dir=' + sdk], true, {
    sdkDir: path.join(root, 'missing'),
  });
  assert.equal(localFile(viaArg.dir, viaArg.dependencies.expo), archive);
  const version = manifest.expo.version;
  manifest.expo.version = '56.0.0-oh.1';
  save();
  const incompatible = create('wrongversion', flags, false);
  assert.match(incompatible.output, /SDK 57/i);
  assert.equal(fs.existsSync(incompatible.dir), false);
  manifest.expo.version = version;
  save();
  const outside = path.join(root, 'outside.tgz');
  fs.copyFileSync(archive, outside);
  fs.appendFileSync(archive, 'changed');
  const damaged = create('damaged', flags, false);
  assert.match(damaged.output, /sha.?256|checksum|integrity|校验|摘要/i);
  assert.equal(fs.existsSync(path.join(damaged.dir, 'harmony/.expo-rnoh-generated')), false);

  // A valid checksum alone cannot authorize a path outside the SDK.
  fs.copyFileSync(outside, archive);
  manifest.expo.file = '../outside.tgz';
  save();
  assert.equal(digest(outside), manifest.expo.sha256);
  const escaped = create('escaped', flags, false);
  assert.equal(fs.existsSync(path.join(escaped.dir, 'harmony/.expo-rnoh-generated')), false);
  assert.equal(digest(outside), manifest.expo.sha256);
});

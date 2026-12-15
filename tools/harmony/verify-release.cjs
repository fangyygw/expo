// Inspect the distributable in isolation, including transitive OHPM dependencies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const crypto = require('node:crypto');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../../.expo/harmony-release'));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const aliases = JSON.parse(fs.readFileSync(path.join(root, 'aliases.json'), 'utf8'));
const native = new Map();
const index = new Map();
const packages = Object.entries(manifest);
const digest = (file) => crypto.createHash('sha256').update(file).digest('hex');
function inspect(item) {
  const file = path.resolve(root, item.file);
  assert.ok(file.startsWith(root + path.sep), 'Unexpected release path');
  assert.equal(digest(fs.readFileSync(file)), item.sha256, item.name);
  return file;
}
function extract(file, entry) {
  return execFileSync('tar', ['xOf', file, 'package/' + entry], { maxBuffer: 32 * 1024 * 1024 });
}
for (const [key, item] of packages) {
  const file = inspect(item);
  const info = JSON.parse(extract(file, 'package.json'));
  assert.equal(info.name, item.name);
  assert.equal(info.harmony?.alias, key);
  assert.match(info.version, /^\d+\.\d+\.\d+-oh\.[1-9]\d*$/);
  assert.equal(info.publishConfig?.access, 'public');
  assert.equal(info.version, item.version);
  assert.equal(aliases[key], 'npm:' + item.name + '@' + item.version);
  assert.ok(!info.private && !index.has(info.name), info.name);
  index.set(info.name, info);
  const files = execFileSync('tar', ['tf', file], { encoding: 'utf8' });
  assert.doesNotMatch(
    files,
    /^package\/(?:.*\/)?(?:signing|oh_modules|\.deps|\.hvigor|node_modules)\/|\.(?:p12|p7b|cer|jks|hap|keystore)$/m
  );
  assert.doesNotMatch(JSON.stringify(info), /workspace:|file:\/|link:\//);
  if (key === 'uri-scheme') {
    assert.ok(info.bin['uri-scheme'].endsWith('cli.js'));
    assert.ok(files.includes('package/build/index.js'));
    assert.doesNotMatch(files, /^package\/(src|scripts|__tests__)\//m);
  }
  if (key === 'create-expo') {
    assert.equal(info.name, 'create-expo-rnoh');
    assert.ok(info.bin['create-expo'].endsWith('bin/create-expo.js'));
    for (const file of [
      'bin/create-expo.js',
      'build/index.js',
      'build/harmony/host/entry/src/main/ets/EntryAbility.ets',
      'build/harmony/apps/default/app/index.tsx',
      'build/harmony/apps/tabs/app/about.tsx',
      'build/harmony/apps/blank/App.js',
      'build/harmony/apps/bare-minimum/index.js',
      'build/harmony/template-files/harmony-paths.json',
      'build/harmony/host-template.cjs',
      'build/harmony/apps/blank-typescript/App.tsx',
      'build/harmony/apps/battery/index.js',
    ]) {
      assert.ok(files.includes('package/' + file), 'Missing CLI file ' + file);
    }
    const pins = JSON.parse(extract(file, 'build/harmony/aliases.json'));
    for (const [key, spec] of Object.entries(aliases))
      if (key !== 'create-expo' && !key.startsWith('expo-template-'))
        assert.equal(pins[key], spec, 'CLI dependency drift ' + key);
  }
  if (key === '@expo/cli') {
    assert.match(extract(file, 'build/src/prebuild/index.js').toString(), /prebuildHarmonyAsync/);
    assert.ok(files.includes('package/build/src/prebuild/harmony.js'));
  }
  if (key.startsWith('expo-template-')) {
    const id = key.slice('expo-template-'.length);
    const snapshot = 'build/harmony/apps/' + id + '/';
    const cli = inspect(manifest['create-expo']);
    const bundled = JSON.parse(extract(cli, snapshot + 'template.json'));
    assert.deepEqual(info, bundled, 'Embedded and standalone template metadata differ for ' + key);
    assert.match(info.scripts['prebuild:harmony'], /^expo prebuild --platform harmony/);
    assert.deepEqual(JSON.parse(extract(file, 'app.json')).expo.platforms, ['harmony']);
    assert.doesNotMatch(files, /^package\/(android|ios|harmony-app|harmony-examples)\//m);
    for (const name of files.trim().split('\n')) {
      const relative = name.slice('package/'.length);
      if (
        !relative ||
        relative.startsWith('harmony/') ||
        ['LICENSE', 'package.json'].includes(relative)
      )
        continue;
      assert.ok(
        extract(cli, snapshot + relative).equals(extract(file, relative)),
        'Template file drift ' + id + '/' + relative
      );
    }
    if (id === 'bare-minimum') {
      assert.match(
        extract(file, 'harmony/entry/src/main/ets/pages/Index.ets').toString(),
        /dispatchBackPress/
      );
      assert.ok(files.includes('package/harmony/AppScope/app.json5'));
    }
  }
  if (key === 'expo-router') {
    assert.ok(files.includes('package/build/fork/native-stack/createNativeStackNavigator.js'));
    assert.doesNotMatch(
      files,
      /createNativeStackNavigator\.harmony\./,
      'Unexpected native stack override'
    );
  }
  if (key === '@expo/metro-config') {
    assert.ok(files.includes('package/build/harmonyResolver.js'));
    assert.ok(files.includes('package/build/harmonyScreenProps.js'));
  }
  if (key === 'harmony-tools') {
    assert.equal(info.bin['expo-rnoh'], 'cli.cjs');
    assert.ok(files.includes('package/cli.cjs'));
    const cli = inspect(manifest['create-expo']);
    for (const entry of files.trim().split('\n')) {
      const rel = entry.slice('package/'.length);
      if (
        rel.startsWith('host/') ||
        rel.startsWith('template-files/') ||
        rel === 'harmonyManifest.cjs' ||
        rel === 'host-template.cjs'
      ) {
        assert.ok(
          extract(file, rel).equals(extract(cli, 'build/harmony/' + rel)),
          'Native host drift ' + rel
        );
      }
    }
    assert.ok(files.includes('package/prebuild.cjs'));
    assert.ok(files.includes('package/harmonyManifest.cjs'));
    assert.ok(files.includes('package/template-files/harmony-paths.json'));
    assert.match(extract(file, 'rnoh-packages.cjs').toString(), /RNSScreenContentWrapper/);
    assert.match(
      extract(file, 'host/entry/src/main/ets/pages/Index.ets').toString(),
      /dispatchBackPress/
    );
  }
  if (!item.native) continue;
  assert.equal(info.version, item.native.version);
  assert.equal(info.name.split('/')[1], item.native.name.split('/')[1]);
  const har = inspect(item.native);
  assert.equal(digest(extract(file, 'harmony/library.har')), item.native.sha256);
  const nativeMeta = JSON.parse(extract(har, 'oh-package.json5'));
  assert.equal(nativeMeta.name, item.native.name);
  assert.equal(nativeMeta.version, item.native.version);
  assert.equal(nativeMeta.metadata.debug, false);
  assert.ok(!native.has(nativeMeta.name));
  native.set(nativeMeta.name, nativeMeta);
  const config = JSON.parse(extract(file, 'expo-module.config.json'));
  assert.deepEqual(config.platforms, ['harmony']);
  for (const cls of [...config.harmony.modules, ...(config.harmony.sources || [])]) {
    assert.ok(files.includes('package/harmony/library/src/main/ets/' + cls + '.ets'), cls);
  }
}
for (const meta of native.values()) {
  for (const [dep, version] of Object.entries(meta.dependencies)) {
    if (dep === '@rnoh/react-native-openharmony') assert.equal(version, '0.86.2');
    else assert.equal(native.get(dep)?.version, version, meta.name + ' depends on ' + dep);
  }
}
for (const info of index.values()) {
  for (const [key, version] of Object.entries(info.dependencies || {})) {
    if (aliases[key]) assert.equal(version, aliases[key], info.name + ' depends on ' + key);
  }
}
assert.equal(
  fs.readdirSync(path.join(root, 'npm')).filter((name) => name.endsWith('.tgz')).length,
  index.size
);
assert.equal(
  fs.readdirSync(path.join(root, 'ohpm')).filter((name) => name.endsWith('.har')).length,
  native.size
);
assert.ok(manifest['create-expo']);
assert.ok(manifest['uri-scheme']);
assert.ok(manifest['expo-auth-session']);
assert.equal(
  execFileSync(process.execPath, [path.join(root, 'create-expo.cjs'), '--version'], {
    encoding: 'utf8',
  }).trim(),
  manifest['create-expo'].version
);
// Execute the packaged CLI from a path outside the workspace. This catches missing
// ncc chunks, templates and invalid SDK paths without installing any dependencies.
const scratch = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'verify-create-expo-')));
try {
  const schemeCli = path.join(scratch, 'scheme-cli');
  fs.mkdirSync(schemeCli);
  execFileSync('tar', ['xzf', inspect(manifest['uri-scheme']), '-C', schemeCli]);
  function edit(project, ...args) {
    return execFileSync(
      process.execPath,
      [path.join(schemeCli, 'package/cli.js'), ...args, '--harmony'],
      {
        cwd: project,
        encoding: 'utf8',
        env: { ...process.env, EXPO_OFFLINE: '1', EXPO_NO_TELEMETRY: '1' },
      }
    );
  }
  for (const [template, entry] of [
    ['default', 'app/details.tsx'],
    ['tabs', 'app/about.tsx'],
    ['blank', 'App.js'],
    ['blank-typescript', 'App.tsx'],
    ['bare-minimum', 'index.js'],
    ['battery', 'index.js'],
  ]) {
    if (template !== 'battery')
      assert.ok(manifest['expo-template-' + template], 'Missing template ' + template);
    const project = path.join(scratch, 'starter-' + template);
    execFileSync(
      process.execPath,
      [
        path.join(root, 'create-expo.cjs'),
        project,
        ...(template === 'default' ? [] : ['--template', template]),
        '--yes',
        '--no-agents-md',
        '--no-install',
        '--no-git',
      ],
      { cwd: scratch, env: { ...process.env, EXPO_OFFLINE: '1', EXPO_NO_TELEMETRY: '1' } }
    );
    const p = JSON.parse(fs.readFileSync(path.join(project, 'package.json'), 'utf8'));
    assert.ok(fs.existsSync(path.join(project, entry)), template);
    assert.equal(p.scripts['prebuild:harmony'], 'expo prebuild --platform harmony');
    assert.equal(p.scripts.harmony, 'expo-rnoh run');
    assert.equal(p.scripts['build:harmony'], 'expo-rnoh build');
    assert.ok(p.dependencies['uri-scheme']);
    const nativeConfig = JSON.parse(
      fs.readFileSync(path.join(project, 'harmony/entry/src/main/module.json5'), 'utf8')
    );
    const scheme = JSON.parse(fs.readFileSync(path.join(project, 'app.json'), 'utf8')).expo.scheme;
    assert.ok(
      nativeConfig.module.abilities[0].skills.some(
        (skill) =>
          skill.actions?.includes('ohos.want.action.viewData') &&
          skill.entities?.includes('entity.system.browsable') &&
          skill.uris?.some((u) => u.scheme === scheme)
      ),
      'Missing scheme in ' + template
    );

    if (template !== 'battery') {
      const tarball = inspect(manifest['expo-template-' + template]);
      assert.ok(fs.readFileSync(path.join(project, entry)).equals(extract(tarball, entry)));
    }
    assert.ok(fs.existsSync(path.join(project, 'harmony/entry/src/main/ets/EntryAbility.ets')));
    if (template === 'default') {
      assert.ok(edit(project, 'list').includes(scheme + '://'));
      edit(project, 'add', 'verify-roundtrip');
      assert.ok(edit(project, 'list').includes('verify-roundtrip://'));
      edit(project, 'remove', 'verify-roundtrip');
      assert.ok(!edit(project, 'list').includes('verify-roundtrip://'));
      assert.equal(
        JSON.parse(fs.readFileSync(path.join(project, 'app.json'), 'utf8')).expo.scheme,
        scheme
      );
    }
    assert.deepEqual(
      JSON.parse(fs.readFileSync(path.join(project, 'app.json'), 'utf8')).expo.platforms,
      ['harmony']
    );
    for (const [name, spec] of Object.entries(p.dependencies)) {
      if (!manifest[name]) continue;
      assert.ok(spec.startsWith('file:'));
      assert.equal(
        fs.realpathSync(path.resolve(project, spec.slice(5))),
        fs.realpathSync(path.resolve(root, manifest[name].file)),
        name
      );
    }
  }
  console.log('Validated 6 HarmonyOS templates with the packaged create-expo CLI');
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
assert.ok(!manifest['expo-example-image-loader-probe']);
assert.ok(!manifest['expo-example-contract-probe']);
for (const artifact of [
  'README.md',
  'DEVICE.md',
  'ANDROID.md',
  'BACKGROUND.md',
  'UPDATES.md',
  'PUBLIC_API.md',
]) {
  const body = fs.readFileSync(path.join(root, artifact), 'utf8');
  for (const [, url] of body.matchAll(/\]\(([^)]+)\)/g)) {
    if (!/^(https?:|#)/.test(url))
      assert.ok(fs.existsSync(path.resolve(root, url)), artifact + ' missing linked file ' + url);
  }
}
const cases = JSON.parse(fs.readFileSync(path.join(root, 'api-cases.json'), 'utf8'));
let routes = 0;
for (const [id, items] of Object.entries(cases)) {
  const identifiers = new Set();
  for (const item of items) {
    assert.ok(item.entry && item.key && /^F-[23]\d-\d{3}$/.test(item.id), id);
    assert.ok(!identifiers.has(item.id), id + ' duplicate ' + item.id);
    identifiers.add(item.id);
    routes++;
  }
}
assert.ok(routes > 0);
console.log('Validated', Object.keys(cases).length, 'API catalogs and', routes, 'routes');
console.log('Validated', index.size, 'npm tarballs and', native.size, 'release HARs');

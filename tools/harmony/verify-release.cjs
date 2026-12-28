// Inspect the distributable in isolation, including transitive OHPM dependencies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const crypto = require('node:crypto');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const {
  compatibleRevision,
  parseHarmonyAlias,
} = require('../../packages/@expo/cli/src/run/harmony/revisions.cjs');
const { releaseName, revisionAlias } = require('./bundled-versions.cjs');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../../.expo/harmony-release'));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const aliases = JSON.parse(fs.readFileSync(path.join(root, 'aliases.json'), 'utf8'));
assert.ok(
  !manifest['harmony-tools'] && !aliases['harmony-tools'],
  'A separate Harmony builder is no longer published'
);
const native = new Map();
const index = new Map();
const packages = Object.entries(manifest);
// Incremental releases keep older consumers. Check the declared minimum and
// target rather than requiring a new SDK or template archive for every patch.
function checkAlias(name, spec, bounded = true) {
  const pkg = manifest[name];
  const alias = parseHarmonyAlias(spec);
  assert.ok(pkg && alias && pkg.name === alias.target, 'Invalid alias for ' + name);
  assert.ok(compatibleRevision(pkg.version, alias.version), name + ' cannot satisfy ' + spec);
  if (bounded) assert.equal(spec, revisionAlias(pkg.name, alias.version), name);
}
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
  assert.doesNotMatch(
    JSON.stringify([info.dependencies, info.optionalDependencies, info.pnpm, info.scripts]),
    /harmony-tools|expo-rnoh (build|prepare|module|run)/,
    'Stale CLI reference in ' + item.name
  );
  assert.equal(info.name, releaseName(key, manifest.expo.name.split('/')[0]));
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
  const entries = new Set(files.trim().split('\n'));
  for (const entry of Object.values(info.bin ?? {})) {
    assert.ok(entries.has('package/' + entry.replace(/^\.\//, '')), key + ' missing bin ' + entry);
  }
  if (key === 'expo-modules-core') assert.ok(info.dependencies?.['expo-modules-jsi']);
  if (key === 'expo') {
    const template = execFileSync('tar', ['tzf', '-'], {
      input: extract(file, 'template.tgz'),
      encoding: 'utf8',
    });
    for (const entry of ['android/settings.gradle', 'ios/Podfile', 'harmony/AppScope/app.json5'])
      assert.ok(
        template.includes('package/' + entry),
        'Missing ' + entry + ' in expo/template.tgz'
      );
  }
  if (key === 'expo-module-template') {
    for (const entry of [
      'npmignore',
      'hvigorfile.ts',
      'build-profile.json5',
      'oh-package.json5',
      'library/Index.ets',
      'library/src/main/ets/ExampleModule.ets',
      'library/src/main/module.json5',
    ]) {
      assert.ok(entries.has('package/harmony/' + entry), 'Missing module template file ' + entry);
    }
  }
  if (key === 'install-expo-modules') {
    assert.ok(entries.has('package/bin/metro.config.js'));
    const sdk = JSON.parse(extract(file, 'bin/sdk-aliases.json'));
    for (const alias of Object.keys(aliases))
      if (!alias.startsWith('expo-template-')) checkAlias(alias, sdk[alias]);
  }
  const requiredFiles = {
    'expo-router': ['build/native-tabs/NativeTabsView.harmony.js'],
    '@expo/ui': [
      'src/community/ChoiceList.harmony.tsx',
      ...[
        'bottom-sheet/BottomSheet',
        'datetime-picker/DateTimePicker',
        'masked-view/MaskedView',
        'menu/MenuView',
        'pager-view/PagerView',
        'picker/Picker',
        'slider/Slider',
      ].map((name) => 'src/community/' + name + '.harmony.tsx'),
    ],
    'expo-gl': ['build/GLBindings.harmony.js'],
    'expo-font': ['harmony/library/src/main/ets/FontLoaderModule.ets'],
    'expo-file-system': [
      'harmony/library/src/main/ets/CopyOperation.ets',
      'harmony/library/src/main/ets/BundleAssets.ets',
    ],
    'expo-image': [
      'harmony/library/src/main/ets/ImageHashEncoder.ets',
      'src/utils/harmonyCache.ts',
      'src/utils/harmonyLayout.ts',
      'harmony/library/src/main/ets/AnimationSurface.ets',
    ],
    'expo-modules-core': [
      'src/ensureNativeModulesAreInstalled.harmony.ts',
      'harmony/library/src/main/ets/ExpoTypes.ets',
      'src/HarmonyPlayer.ts',
      'build/HarmonyPlayer.d.ts',
      'harmony/library/src/main/ets/PlaybackSession.ets',
    ],
    'expo-updates': [
      'harmony/library/src/main/ets/Multipart.ets',
      'harmony/library/src/main/ets/UpdateStore.ets',
    ],
    'expo-audio': ['build/AudioModule.harmony.js'],
    'expo-contacts': [
      'harmony/library/src/main/ets/ContactsNextModule.ets',
      'harmony/library/src/main/ets/ContactsModule.ets',
    ],
    'expo-calendar': [
      'harmony/library/src/main/ets/CalendarNextModule.ets',
      'harmony/library/src/main/ets/EventFields.ets',
    ],
    'expo-media-library': [
      'harmony/library/src/main/ets/MediaLibraryNextModule.ets',
      'harmony/library/src/main/ets/MediaLibraryModule.ets',
    ],
    'expo-modules-test-core': ['harmony.cjs'],
    'expo-test-runner': ['bin/harmony.cjs'],
    'expo-video': ['build/NativeVideoModule.harmony.js'],
    'expo-sqlite': ['build/ExpoSQLite.harmony.js', 'build/HarmonyRemote.js'],
  };
  for (const name of requiredFiles[key] ?? [])
    assert.ok(entries.has('package/' + name), key + ' missing ' + name);
  if (key === 'uri-scheme') {
    assert.ok(info.bin['uri-scheme'].endsWith('cli.js'));
    assert.ok(files.includes('package/build/index.js'));
    assert.doesNotMatch(files, /^package\/(src|scripts|__tests__)\//m);
  }
  if (key === 'create-expo') {
    assert.equal(info.bin['create-expo-oh'], './bin/create-expo.js');
    for (const file of [
      'bin/create-expo.js',
      'build/index.js',
      'build/harmony/host/entry/src/main/ets/EntryAbility.ets',
      'build/harmony/apps/default/src/app/index.tsx',
      'build/harmony/apps/tabs/app/(tabs)/index.tsx',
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
    for (const key of Object.keys(aliases))
      if (key !== 'create-expo' && !key.startsWith('expo-template-')) checkAlias(key, pins[key]);
  }
  if (key === 'expo') {
    const pins = JSON.parse(extract(file, 'bundledNativeModules.json'));
    for (const [name] of packages) {
      if (!name.startsWith('expo-template-')) checkAlias(name, pins[name]);
    }
    for (const [name, version] of Object.entries(pins)) {
      if (version.startsWith('npm:')) checkAlias(name, version);
    }
    const router = JSON.parse(extract(inspect(manifest['expo-template-default']), 'package.json'));
    for (const [name, version] of Object.entries(router.dependencies)) {
      if (!aliases[name]) assert.equal(pins[name], version, 'RNOH template version drift: ' + name);
    }
    assert.equal(
      pins['@react-native-oh/react-native-harmony-cli'],
      pins['@react-native-oh/react-native-harmony']
    );
  }
  if (key === '@expo/cli') {
    assert.ok(entries.has('package/build/src/start/doctor/dependencies/harmonyVersions.js'));
    assert.ok(entries.has('package/build/src/install/harmonyUpdates.js'));
    assert.match(
      extract(file, 'build/src/start/doctor/dependencies/getVersionedPackages.js').toString(),
      /getInstallSpec/
    );
    assert.match(extract(file, 'build/src/prebuild/index.js').toString(), /prebuildHarmonyAsync/);
    assert.ok(files.includes('package/build/src/prebuild/harmony.js'));
    assert.ok(entries.has('package/build/src/run/harmony/index.js'));
    assert.match(extract(file, 'build/bin/cli').toString(), /build:harmony/);
    assert.match(extract(file, 'build/bin/cli').toString(), /run:harmony/);
  }
  if (key.startsWith('expo-template-')) {
    const id = key.slice('expo-template-'.length);
    const snapshot = 'build/harmony/apps/' + id + '/';
    const cli = inspect(manifest['create-expo']);
    const bundled = JSON.parse(extract(cli, snapshot + 'template.json'));
    assert.deepEqual(info, bundled, 'Embedded and standalone template metadata differ for ' + key);
    assert.ok(entries.has('package/.pnpmfile.cjs'), 'Missing RNOH peer resolution in ' + key);
    assert.match(info.scripts['prebuild:harmony'], /^expo prebuild --platform harmony/);
    assert.deepEqual(JSON.parse(extract(file, 'app.json')).expo.platforms, [
      'android',
      'ios',
      'web',
      'harmony',
    ]);
    assert.doesNotMatch(files, /^package\/(harmony-app|harmony-examples)\//m);
    for (const platform of ['android', 'ios']) {
      assert.equal(info.scripts[platform], 'expo run:' + platform);
      assert.equal(files.includes('package/' + platform + '/'), id === 'bare-minimum');
    }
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
    assert.match(extract(file, 'build/harmonyResolver.js').toString(), /getHarmonyAliases/);
  }
  if (key === 'expo-symbols') {
    assert.equal(info.exports['./package.json'], './package.json');
  }
  if (key === 'expo-modules-core') {
    const registration = extract(file, 'harmony/library/src/main/cpp/ExpoPackage.h').toString();
    for (const component of ['ExpoMaskGroup', 'ExpoMaskLayer'])
      assert.ok(registration.includes(component));
  }
  if (key === '@expo/cli') {
    const prefix = 'build/src/run/harmony/';
    const cli = inspect(manifest['create-expo']);
    for (const entry of files.trim().split('\n')) {
      if (!entry.startsWith('package/' + prefix)) continue;
      const rel = entry.slice(('package/' + prefix).length);
      if (
        rel.startsWith('host/') ||
        rel.startsWith('template-files/') ||
        rel === 'harmonyManifest.cjs' ||
        rel === 'host-template.cjs'
      ) {
        assert.ok(
          extract(file, prefix + rel).equals(extract(cli, 'build/harmony/' + rel)),
          'Native host drift ' + rel
        );
      }
    }
    for (const rel of [
      'cli.cjs',
      'dispatch.js',
      'metro.cjs',
      'freePort.js',
      'resolveDevice.js',
      'prepareDeviceSigning.js',
      'signing.cjs',
      'build-hap.cjs',
      'build-library.cjs',
      'modules.cjs',
      'revisions.cjs',
      'prebuild.cjs',
      'hap-cache.cjs',
      'host-template.cjs',
      'host-options.cjs',
      'rnoh-packages.cjs',
      'harmonyManifest.cjs',
      'template-files/harmony-paths.json',
      'library/build-profile.json5',
      'library/hvigorfile.ts',
      'host/entry/src/main/ets/pages/Index.ets',
    ]) {
      assert.ok(entries.has('package/' + prefix + rel), 'Missing bundled Expo CLI asset ' + rel);
    }
    for (const dep of ['@expo/local-build-cache-provider', 'expo-modules-autolinking'])
      checkAlias(dep, info.dependencies[dep], false);
    assert.doesNotMatch(extract(file, 'build/src/prebuild/harmony.js').toString(), /harmony-tools/);
    assert.match(extract(file, prefix + 'rnoh-packages.cjs').toString(), /RNSScreenContentWrapper/);
    assert.match(
      extract(file, prefix + 'host/entry/src/main/ets/pages/Index.ets').toString(),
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
  assert.ok(config.platforms.includes('harmony'));
  for (const [registration, directory] of [
    ['apple', 'ios'],
    ['android', 'android'],
  ]) {
    if (config.platforms.includes(registration))
      assert.ok(files.includes('package/' + directory + '/'), key + ' missing ' + directory);
  }
  for (const cls of [...config.harmony.modules, ...(config.harmony.sources || [])]) {
    assert.ok(files.includes('package/harmony/library/src/main/ets/' + cls + '.ets'), cls);
  }
}
for (const meta of native.values()) {
  for (const [dep, version] of Object.entries(meta.dependencies)) {
    if (dep === '@rnoh/react-native-openharmony') assert.equal(version, '0.86.2');
    else
      assert.ok(
        compatibleRevision(native.get(dep)?.version, version),
        meta.name + ' depends on ' + dep
      );
  }
}
for (const info of index.values()) {
  for (const [key, version] of Object.entries(info.dependencies || {})) {
    if (aliases[key]) {
      const template = info.harmony.alias.startsWith('expo-template-');
      checkAlias(key, version, template);
    }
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
  const moduleCli = JSON.parse(
    fs.readFileSync(path.join(root, 'cli/module-manifest.json'), 'utf8')
  );
  assert.equal(moduleCli.name, 'create-expo-module-oh');
  assert.equal(moduleCli.sha256, manifest['create-expo-module'].sha256);
  const moduleFile = inspect(moduleCli);
  const moduleInfo = JSON.parse(extract(moduleFile, 'package.json'));
  assert.equal(moduleInfo.bin[moduleCli.name], './bin/create-expo-module.js');
  const moduleTemplate = JSON.parse(extract(moduleFile, 'build/harmony-template/template.json'));
  assert.equal(moduleTemplate.name, releaseName('expo-module-template'));
  assert.equal(moduleTemplate.version, manifest['expo-module-template'].version);
  const originalTemplate = inspect(manifest['expo-module-template']);
  for (const name of [
    'android/build.gradle',
    'android/src/main/java/{%= project.package %}/{%- project.moduleName %}.kt',
    'ios/{%- project.moduleName %}.swift',
    'ios/{%- project.name %}.podspec',
    'src/index.ts',
    'expo-module.config.json',
    'snippets/View/view.ets.ejs',
    'example/App.tsx',
    'harmony/npmignore',
    'harmony/build-profile.json5',
    'harmony/library/Index.ets',
    'harmony/library/src/main/ets/ExampleModule.ets',
  ]) {
    assert.deepEqual(
      extract(moduleFile, 'build/harmony-template/' + name),
      extract(originalTemplate, name)
    );
  }
  const moduleDir = path.join(scratch, 'module-cli');
  fs.mkdirSync(moduleDir);
  execFileSync('tar', ['xzf', moduleFile, '-C', moduleDir]);
  const createModule = path.join(moduleDir, 'package/bin/create-expo-module.js');
  execFileSync(
    process.execPath,
    [createModule, 'sample-clock', '--standalone', '--yes', '--no-install', '--no-git'],
    { cwd: scratch, env: { ...process.env, INIT_CWD: scratch } }
  );
  assert.deepEqual(
    fs.readFileSync(path.join(scratch, 'sample-clock/harmony/.npmignore')),
    extract(originalTemplate, 'harmony/npmignore')
  );
  assert.ok(
    fs.existsSync(
      path.join(scratch, 'sample-clock/harmony/library/src/main/ets/SampleClockModule.ets')
    )
  );
  const localApp = path.join(scratch, 'module-app');
  const core = path.join(localApp, 'node_modules/expo-modules-core');
  fs.mkdirSync(core, { recursive: true });
  fs.writeFileSync(
    path.join(localApp, 'package.json'),
    JSON.stringify({ name: 'app', dependencies: { expo: aliases.expo } })
  );
  fs.writeFileSync(
    path.join(core, 'package.json'),
    extract(inspect(manifest['expo-modules-core']), 'package.json')
  );
  execFileSync(process.execPath, [createModule, '--local', 'app-clock', '--yes'], {
    cwd: localApp,
    env: { ...process.env, INIT_CWD: localApp },
  });
  assert.ok(
    fs.existsSync(path.join(localApp, 'modules/app-clock/harmony/src/main/ets/AppClockModule.ets'))
  );
  assert.equal(fs.existsSync(path.join(localApp, 'modules/app-clock/harmony/library')), false);
  for (const [dir, library] of [
    [path.join(scratch, 'sample-clock'), 'harmony/library'],
    [path.join(localApp, 'modules/app-clock'), 'harmony'],
  ]) {
    const config = JSON.parse(fs.readFileSync(path.join(dir, 'expo-module.config.json'), 'utf8'));
    assert.deepEqual(config.platforms, ['apple', 'android', 'harmony', 'web']);
    const name = config.apple.modules[0];
    assert.equal(config.harmony.modules[0], name);
    for (const source of [
      'ios/' + name + '.swift',
      'android/src/main/java/' + config.android.modules[0].replaceAll('.', '/') + '.kt',
      library + '/src/main/ets/' + name + '.ets',
      'src/' + name + '.ts',
    ])
      assert.match(fs.readFileSync(path.join(dir, source), 'utf8'), /helloAsync/);
  }
  console.log('Validated both module modes on Android, iOS and HarmonyOS');
  const short = JSON.parse(fs.readFileSync(path.join(root, 'cli/manifest.json'), 'utf8'));
  assert.equal(short.name, 'create-expo-oh');
  assert.equal(short.sha256, manifest['create-expo'].sha256);
  assert.equal(short.version, manifest['create-expo'].version);
  const archive = inspect(short);
  const shortInfo = JSON.parse(extract(archive, 'package.json'));
  assert.equal(shortInfo.name, short.name);
  assert.equal(shortInfo.version, short.version);
  assert.equal(shortInfo.bin[short.name], './bin/create-expo.js');
  assert.ok(
    extract(archive, 'build/index.js').equals(
      extract(inspect(manifest['create-expo']), 'build/index.js')
    )
  );
  execFileSync('tar', ['xzf', archive, '-C', scratch]);
  const command = path.join(scratch, 'package/bin/create-expo.js');
  assert.match(
    execFileSync(process.execPath, [command, '--help'], { encoding: 'utf8' }),
    /npx create-expo-oh /
  );
  const demo = path.join(scratch, 'short-cli-demo');
  execFileSync(process.execPath, [command, demo, '--no-install', '--no-git', '--no-agents-md'], {
    cwd: scratch,
    env: { ...process.env, EXPO_HARMONY_SDK_DIR: '', EXPO_OFFLINE: '1' },
  });
  const app = JSON.parse(fs.readFileSync(path.join(demo, 'package.json'), 'utf8'));
  checkAlias('expo', app.dependencies.expo);
  checkAlias('expo-doctor', app.devDependencies['expo-doctor']);
  checkAlias('@expo/cli', app.dependencies['@expo/cli']);
  checkAlias('expo-video', app.pnpm.overrides['expo-video']);
  // Damage only the isolated extracts. Neither initializer should use an
  // upstream package, a sibling template or the registry as a fallback.
  for (const [bin, templatePath, flags] of [
    [
      command,
      'build/harmony/apps/default/template.json',
      ['--no-install', '--no-git', '--no-agents-md'],
    ],
    [createModule, 'build/harmony-template/template.json', []],
  ]) {
    const templateFile = path.resolve(path.dirname(bin), '..', templatePath);
    const template = JSON.parse(fs.readFileSync(templateFile, 'utf8'));
    for (const kind of ['wrong-scope', 'missing']) {
      if (kind === 'wrong-scope') {
        template.name = template.name.split('/').pop();
        fs.writeFileSync(templateFile, JSON.stringify(template));
      } else {
        fs.renameSync(templateFile, templateFile + '.disabled');
      }
      const project = path.basename(bin).replace('.js', '') + '-' + kind;
      const result = spawnSync(process.execPath, [bin, project, ...flags], {
        cwd: scratch,
        encoding: 'utf8',
        env: { PATH: '', CI: '1', EXPO_OFFLINE: '1', npm_config_offline: 'true' },
      });
      assert.equal(result.status, 1, result.stderr);
      assert.match(result.stderr, /template/i);
      assert.ok(!fs.existsSync(path.join(scratch, project, 'package.json')));
    }
  }
  console.log('Verified both initializers reject missing or unscoped templates offline');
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
    ['default', 'src/app/explore.tsx'],
    ['tabs', 'app/(tabs)/index.tsx'],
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
    assert.equal(p.scripts.harmony, 'expo run:harmony');
    assert.equal(p.scripts.start, 'expo start');
    assert.match(p.devDependencies['expo-doctor'], /^file:/);
    assert.equal(p.scripts['build:harmony'], 'expo build:harmony');
    assert.ok(p.dependencies['uri-scheme']);
    const scheme = JSON.parse(fs.readFileSync(path.join(project, 'app.json'), 'utf8')).expo.scheme;
    if (template !== 'battery') {
      const tarball = inspect(manifest['expo-template-' + template]);
      assert.ok(fs.readFileSync(path.join(project, entry)).equals(extract(tarball, entry)));
    }
    if (template === 'bare-minimum') {
      const nativeConfig = JSON.parse(
        fs.readFileSync(path.join(project, 'harmony/entry/src/main/module.json5'), 'utf8')
      );
      assert.ok(
        nativeConfig.module.abilities[0].skills.some(
          (skill) =>
            skill.actions?.includes('ohos.want.action.viewData') &&
            skill.entities?.includes('entity.system.browsable') &&
            skill.uris?.some((u) => u.scheme === scheme)
        ),
        'Missing scheme in ' + template
      );
      assert.ok(fs.existsSync(path.join(project, 'harmony/entry/src/main/ets/EntryAbility.ets')));
      assert.ok(edit(project, 'list').includes(scheme + '://'));
      edit(project, 'add', 'verify-roundtrip');
      assert.ok(edit(project, 'list').includes('verify-roundtrip://'));
      edit(project, 'remove', 'verify-roundtrip');
      assert.ok(!edit(project, 'list').includes('verify-roundtrip://'));
      assert.equal(
        JSON.parse(fs.readFileSync(path.join(project, 'app.json'), 'utf8')).expo.scheme,
        scheme
      );
    } else {
      assert.equal(fs.existsSync(path.join(project, 'harmony')), false);
    }
    assert.deepEqual(
      JSON.parse(fs.readFileSync(path.join(project, 'app.json'), 'utf8')).expo.platforms,
      ['android', 'ios', 'web', 'harmony']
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
  'PARITY.md',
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
const expected = fs
  .readFileSync(path.join(root, 'README.md'), 'utf8')
  .match(/--report results\.json --expected (\d+)/);
const device = fs.readFileSync(path.join(root, 'DEVICE.md'), 'utf8').match(/自动执行 (\d+) 项/);
assert.ok(expected && device && expected[1] === device[1], 'Stale device report example count');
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

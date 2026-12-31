// Offline verification of a candidate registry or an installed consumer.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { createHash } = require('node:crypto');
const { inventory, entryManifest, tools } = require('./pack.cjs');
const {sdkScope,scopeOf,sdkName} = require('./modules.cjs');
const moduleDirs = require('./modules.json');
const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const flat = (dir) =>
  fs
    .readdirSync(dir, { recursive: true })
    .filter((p) => fs.statSync(path.join(dir, p)).isFile())
    .sort();
function verifyRegistry(dir, official, independent) {
  const entries = json(path.join(dir, 'registry.json'));
  const sources = inventory();
  const expectedVersions = new Map([...sources.values()].map(({ pkg }) => [pkg.name, pkg.version]));
  for (const relative of Object.values(moduleDirs)) {
    const pkg = json(path.resolve(__dirname, '../../../packages', relative, 'package.json'));
    expectedVersions.set(pkg.name, pkg.version);
  }
  const toolNames = new Set([...tools].map((t) => sources.get(t).pkg.name));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-companion-'));
  try {
    function extract(file, dest) {
      const root = path.join(tmp, dest);
      fs.mkdirSync(root);
      execFileSync('tar', ['-xzf', file, '--strip-components=1', '-C', root]);
      return root;
    }
    const base = extract(official, 'base');
    const candidate = extract(path.join(dir, entries[sources.get('expo').pkg.name].file), 'entry');
    const expected = flat(base);
    const files = flat(candidate).filter((f) => !f.startsWith('harmony' + path.sep));
    assert.deepEqual(files, expected, 'The public Expo payload must be complete');
    let same = 0;
    for (const file of files) {
      if (file === 'package.json' || file === 'tsconfig.base.json') continue;
      assert.ok(
        fs.readFileSync(path.join(base, file)).equals(fs.readFileSync(path.join(candidate, file))),
        file
      );
      same++;
    }
    const pkg = json(path.join(candidate, 'package.json'));
    assert.deepEqual(pkg, entryManifest(json(path.join(base, 'package.json')), sources));
    const ts = json(path.join(base, 'tsconfig.base.json'));
    ts.exclude.push(
      '${configDir}/harmony',
      '${configDir}/.expo/harmony',
      '${configDir}/.expo/harmony-host',
      '${configDir}/modules/*/harmony'
    );
    assert.deepEqual(json(path.join(candidate, 'tsconfig.base.json')), ts);
    const catalog = json(path.join(candidate, 'harmony/catalog.json'));
    assert.equal(catalog.modules.expo.revision, pkg.version, 'Expo catalog revision');
    const byName = new Map(Object.values(catalog.modules).map((m) => [m.name, m]));
    const embedded = path.join(candidate, 'harmony/companions');
    const internal = {};
    for (const [upstream, spec] of Object.entries(catalog.modules)) {
      if (upstream === 'expo') continue;
      assert.equal(
        spec.archive,
        spec.name.slice(1).replace('/', '-') + '-' + spec.revision + '.tgz'
      );
      assert.equal(path.basename(spec.archive), spec.archive);
      assert.ok(!entries[spec.name], 'Companion leaked into release: ' + spec.name);
      if (independent) assert.equal(independent[spec.name]?.integrity, spec.integrity, upstream);
      const manifest = JSON.parse(
        execFileSync('tar', ['-xOf', path.join(embedded, spec.archive), 'package/package.json'], {
          encoding: 'utf8',
        })
      );
      internal[spec.name] = { manifest, file: spec.archive, integrity: spec.integrity };
    }
    assert.equal(fs.readdirSync(embedded).length, Object.keys(internal).length);
    let companions = 0;
    for (const [name, record] of Object.entries({ ...entries, ...internal })) {
      const { manifest, integrity, file } = record;
      assert.equal(manifest.name, name);
      assert.equal(
        manifest.version,
        expectedVersions.get(name),
        'Source version mismatch: ' + name
      );
      assert.equal(path.basename(file), file);
      const archive = path.join(internal[name] ? embedded : dir, file);
      assert.equal(
        'sha512-' + createHash('sha512').update(fs.readFileSync(archive)).digest('base64'),
        integrity,
        file
      );
      for (const [dependency, spec] of Object.entries(manifest.dependencies || {})) {
        assert.doesNotMatch(spec, /^(workspace|file|link):/);
        const alias = /^npm:(@[^@]+)@(.+)$/.exec(spec);
        if (alias && scopeOf(alias[1])===sdkScope(pkg.name)) assert.equal(entries[alias[1]]?.manifest.version, alias[2], dependency);
      }
      if (name === pkg.name) continue;
      if (!byName.has(name)) {
        assert.ok(toolNames.has(name), 'Unknown package in registry ' + name);
        continue;
      }
      const spec = byName.get(name);
      companions++;
      assert.equal(spec.integrity, integrity, name);
      assert.equal(spec.revision, manifest.version);
      assert.equal(catalog.modules[manifest.harmony.upstream], spec);
      for (const dep of spec.requires ?? []) assert.ok(byName.has(dep), name + ' missing ' + dep);
      const listing = execFileSync('tar', ['-tzf', archive], { encoding: 'utf8' }).split('\n');
      assert.ok(
        !listing.some((x) =>
          /^package\/(?:ios|android|node_modules|src|build)\/|\/(?:signing|oh_modules)\/|\.(?:p12|jks|p7b|keystore|hap)$/.test(
            x
          )
        ),
        name
      );
      assert.equal(manifest.harmony.companion, 1);
      const upstream = manifest.harmony.upstream;
      const source = json(
        path.resolve(__dirname, '../../../packages', moduleDirs[upstream], 'package.json')
      );
      assert.deepEqual(manifest, source, 'Archive differs from source: ' + name);
      assert.equal(manifest.private, undefined);
      assert.equal(manifest.publishConfig.access, 'public');
      assert.equal(manifest.peerDependencies[upstream], spec.version);
      assert.ok(!manifest.dependencies && !manifest.bin && manifest.scripts.prepack, name);
      for (const f of manifest.files)
        assert.ok(
          listing.some((x) => x === 'package/' + f || x.startsWith('package/' + f + '/')),
          name + ' missing ' + f
        );
      assert.equal(listing.includes('package/harmony/library.har'), spec.native, name);
      assert.equal(listing.includes('package/app.plugin.js'), spec.plugin, name);
      const contents = (prefix) =>
        listing
          .filter((f) => f.startsWith(prefix) && !f.endsWith('/'))
          .map((f) => f.slice(prefix.length))
          .sort();
      assert.deepEqual(contents('package/overlay/'), spec.files.slice().sort(), name);
      assert.deepEqual(contents('package/common/'), (spec.cpp ?? []).slice().sort(), name);
      assert.ok(
        !listing.some((f) =>
          /\.(?:ios|android|web)\.[mc]?[tj]sx?$|^package\/(?:vendor|plugin\/src)\/|\/__tests__\//.test(
            f
          )
        ),
        name
      );
      if (spec.native) {
        const meta = JSON.parse(
          execFileSync('tar', ['-xOf', archive, 'package/expo-module.config.json'], {
            encoding: 'utf8',
          })
        );
        assert.deepEqual(meta.platforms, ['harmony']);
        assert.deepEqual(Object.keys(meta).sort(), ['harmony', 'platforms']);
      }
    }
    assert.equal(companions, byName.size - 1);
    return {
      officialFiles: files.length,
      byteIdentical: same,
      companions,
      packages: Object.keys(entries).length,
    };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
function verifyConsumer(app, { all = false } = {}) {
  const root = fs.realpathSync(app);
  const original = json(path.join(root, 'package.json'));
  const sdk = path.dirname(require.resolve('expo/package.json', { paths: [root] }));
  const scope = sdkScope(json(path.join(sdk,'package.json')).name);
  const aliases = Object.entries({ ...original.dependencies, ...original.devDependencies }).filter(
    ([k, v]) => scopeOf(k)===scope || v.startsWith('npm:'+scope+'/')
  );
  assert.equal(aliases.length, 1, 'Unexpected companion dependencies in the app');
  assert.equal(aliases[0][0], 'expo');
  const fromExpo = require('node:module').createRequire(path.join(sdk, 'package.json'));
  assert.equal(fromExpo('@expo/cli/package.json').name, sdkName(scope,'@expo/cli'));
  assert.equal(fromExpo('expo-modules-core/package.json').name, 'expo-modules-core');
  const index = require(path.join(sdk, 'harmony/companion-index.cjs'))(root);
  assert.ok(index, 'Missing companion index');
  assert.equal(index.root, path.join(fs.realpathSync(root), '.expo'));
  assert.ok(
    !fs
      .readdirSync(path.join(index.root, 'harmony'))
      .some((file) => /^[a-f0-9]{64}$/.test(file) || file.startsWith('.stage-')),
    'Unexpected extra Harmony installation'
  );
  if (all)
    assert.deepEqual(
      Object.keys(index.modules).sort(),
      Object.keys(json(path.join(sdk, 'harmony/catalog.json')).modules).sort()
    );
  const lock = json(path.join(root, 'harmony-lock.json'));
  assert.ok(!JSON.stringify(lock).includes(root), 'Absolute source path in Harmony lock');
  const provider = fs.readFileSync(
    path.join(root, 'harmony/entry/src/main/ets/ExpoModulesProvider.ets'),
    'utf8'
  );
  const map = json(path.join(root, 'harmony/index.map')).sources.map((x) =>
    x.replaceAll('\\', '/')
  );
  if (lock.selection.dependencies['react-native-gesture-handler']) {
    const peerSources = map.filter((file) =>
      /\/node_modules\/react-native-gesture-handler\/src\//.test(file)
    );
    for (const source of peerSources) {
      assert.ok(
        source.includes('/.expo/node_modules/'),
        'Mixed Gesture Handler runtimes: ' + source
      );
    }
  }
  for (const [name, descriptor] of Object.entries(index.modules)) {
    if (name === 'expo') continue;
    if (descriptor.source)
      assert.equal(json(path.join(descriptor.source, 'package.json')).name, name);
    assert.equal(
      lock.selection.dependencies[descriptor.name],
      'file:companions/' + descriptor.archive,
      name
    );
    assert.equal(
      lock.npm.packages['node_modules/' + descriptor.name].integrity,
      descriptor.integrity
    );
    if (descriptor.native) {
      const config = json(path.join(descriptor.dir, 'expo-module.config.json'));
      for (const cls of config.harmony.modules) {
        assert.equal(
          provider.split('new ' + cls + '(').length - 1,
          1,
          'Provider registration ' + cls
        );
      }
    }
  }
  if (all) {
    const cpp = path.join(root, 'harmony/entry/src/main/cpp');
    const sqlite = index.modules['expo-sqlite'];
    for (const file of ['sqlite3.c', 'sqlite3.h'])
      assert.ok(
        fs
          .readFileSync(path.join(sqlite.source, 'vendor/sqlite3', file))
          .equals(fs.readFileSync(path.join(cpp, file))),
        file
      );
    const gl = index.modules['expo-gl'];
    for (const file of fs.readdirSync(path.join(gl.source, 'common'))) {
      const from = path.join(gl.cpp.includes(file) ? gl.dir : gl.source, 'common', file);
      if (fs.statSync(from).isFile())
        assert.ok(fs.readFileSync(from).equals(fs.readFileSync(path.join(cpp, 'gl', file))), file);
    }
    for (const [name, item] of Object.entries(index.modules)) {
      if (item.plugin) {
        const apply = require(path.join(item.dir, 'app.plugin.js'));
        const config = apply(
          { name: 'Fixture', slug: 'fixture', _internal: { projectRoot: root } },
          {}
        );
        assert.ok(
          !config.mods?.android && !config.mods?.ios,
          name + ' registered non-Harmony mods'
        );
      }
      if (item.node) {
        const api = require(path.join(item.dir, 'node'));
        if (name === '@expo/inline-modules')
          assert.equal(typeof api.updateHarmonyProject, 'function');
        if (name === '@expo/local-build-cache-provider')
          assert.equal(typeof api.default.resolveBuildCache, 'function');
        if (name === '@expo/fingerprint')
          assert.equal(typeof api.createFingerprintAsync, 'function');
      }
    }
  }
  const requireFile = (ending) =>
    assert.ok(
      map.some((s) => s.endsWith(ending)),
      'Missing from the Harmony bundle: ' + ending
    );
  requireFile('/ensureNativeModulesAreInstalled.harmony.ts');
  if (original.main === 'expo-router/entry') {
    const dir = fs.existsSync(path.join(root, 'src/app')) ? 'src/app' : 'app';
    requireFile('/' + dir + '/_layout.tsx');
    requireFile('/' + dir + '/index.tsx');
    if (fs.existsSync(path.join(root, dir, 'explore.tsx'))) requireFile('/' + dir + '/explore.tsx');
    if (fs.existsSync(path.join(root, dir, 'companion-probe.tsx'))) {
      requireFile('/expo-camera/overlay/build/CameraView.js');
      requireFile('/expo-blur/build/BlurView.js');
      requireFile('/expo-image/overlay/src/ExpoImage.harmony.tsx');
    }
  }
  return { companions: Object.keys(index.modules).length - 1, bundleModules: map.length };
}
module.exports = { verifyRegistry, verifyConsumer };
if (require.main === module) {
  const [input, official] = process.argv.slice(2);
  if (!input)
    throw Error(
      'Usage: node verify.cjs <candidate directory> <official-expo.tgz> OR node verify.cjs <built consumer>'
    );
  console.log(
    official && official !== '--all'
      ? verifyRegistry(input, official)
      : verifyConsumer(input, { all: official === '--all' })
  );
}

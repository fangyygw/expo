// Package lifecycle shared by the source checkout and the portable source tree.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { buildModule, input, validatePackage,nativePeer, sdkName,scopeOf } = require('./modules.cjs');

const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
function definition(dir) {
  const pkg = read(input(dir, 'package.json'));
  const def = { dir, pkg, h: pkg.harmony };
  validatePackage(def);
  return def;
}

// Resolve only this package's declared native peers. No example app or Metro required.
function buildNative(def) {
  const linked = new Map();
  function visit({ dir, pkg, h }) {
    const oh = read(input(dir, 'harmony/library/oh-package.json5'));
    if (oh.name !== sdkName(scopeOf(oh.name),h.upstream) || oh.version !== pkg.version)
      throw Error('Native version mismatch for ' + pkg.name);
    linked.set(oh.name, {
      packageName: h.upstream,
      ohPackageName: oh.name,
      ohPackageVersion: pkg.version,
      harPath: path.join(dir, 'harmony/library.har'),
      dependencies: oh.dependencies ?? {},
    });
    for (const dependency of Object.keys(oh.dependencies ?? {})) {
      const name=nativePeer(pkg,oh,dependency);
      if (!name || linked.has(dependency)) continue;
      const peer = definition(fs.realpathSync(path.join(dir, 'node_modules', name)));
      if (peer.pkg.name !== name || peer.pkg.version !== pkg.peerDependencies[name])
        throw Error('Wrong native peer ' + name + ' for ' + pkg.name);
      visit(peer);
    }
  }
  visit(def);
  const local = path.join(__dirname, 'build-library.cjs');
  const { buildLibraries } = require(
    fs.existsSync(local) ? local : '../../../packages/@expo/cli/src/run/harmony/build-library.cjs'
  );
  const runtime =
    process.env.EXPO_RNOH_ROOT ||
    path.dirname(
      require.resolve('@react-native-oh/react-native-harmony/package.json', { paths: [def.dir] })
    );
  buildLibraries({
    app: def.dir,
    args: ['--module', def.h.upstream],
    linked: [...linked.values()],
    runtime: path.join(runtime, 'react_native_openharmony.har'),
  });
}

function ensureNative(def, action = 'prepack') {
  const { dir, pkg, h } = def;
  const har = path.join(dir, 'harmony/library.har');
  if (h.native) {
    const time = fs.statSync(har, { throwIfNoEntry: false })?.mtimeMs;
    if (
      action === 'build' ||
      !time ||
      pkg.files.some((file) => {
        if (!file.startsWith('harmony/') || file === 'harmony/library.har') return false;
        const f = path.join(dir, file),
          stat = fs.statSync(f);
        if (!stat.isDirectory()) return stat.mtimeMs > time;
        return fs.readdirSync(f, { recursive: true }).some((item) => {
          const child = fs.statSync(path.join(f, item));
          return child.isFile() && child.mtimeMs > time;
        });
      })
    )
      buildNative(def);
  }
}
function prepare(def, action) {
  const { dir, pkg, h } = def;
  const har = path.join(dir, 'harmony/library.har');
  if (action === 'clean') {
    for (const folder of [
      'plugin/build',
      'overlay/build',
      ...(h.native ? ['harmony/library/build'] : []),
    ])
      fs.rmSync(path.join(dir, folder), { recursive: true, force: true });
    if (h.native) fs.rmSync(har, { force: true });
    return;
  }
  if (!['build', 'prepack'].includes(action)) throw Error('Expected clean, build or prepack');
  ensureNative(def, action);
  const spec = buildModule(def, dir);
  for (const file of pkg.files) {
    if (
      !fs.existsSync(path.join(dir, file)) ||
      fs.realpathSync(path.join(dir, file)) !== path.join(dir, file)
    )
      throw Error('Missing or invalid publish file: ' + file + ' in ' + pkg.name);
  }
  for (const file of [
    pkg.main,
    pkg.types,
    ...spec.files.map((f) => 'overlay/' + f),
    ...(h.native ? ['harmony/library.har', 'expo-module.config.json'] : []),
    ...(h.plugin ? ['app.plugin.js'] : []),
    ...(h.pluginOptions ? ['plugin/options.json'] : []),
    ...(h.helpers ?? []).map((f) => 'plugin/build/' + f.replace(/\.ts$/, '.js')),
    ...(h.cpp ?? []).map((f) => 'common/' + f),
    spec.babelPlugin,
    spec.types,
    spec.moduleTypes,
  ].filter(Boolean))
    if (!pkg.files.includes(file))
      throw Error('Undeclared publish file: ' + file + ' in ' + pkg.name);
  return spec;
}

function packCompanion(def, output) {
  // Run the same prepack handler once, then let npm apply the package's own files rules.
  const spec = prepare(def, 'prepack');
  const [packed] = Object.values(
    JSON.parse(
      execFileSync(
        'npm',
        [
          'pack',
          '--offline',
          '--loglevel=error',
          '--workspaces=false',
          '--ignore-scripts',
          '--json',
          '--pack-destination',
          path.resolve(output),
        ],
        { cwd: def.dir, encoding: 'utf8' }
      )
    )
  );
  if (packed.name !== spec.name || packed.version !== spec.revision)
    throw Error('Unexpected npm archive for ' + spec.name);
  return {
    spec,
    record: { file: packed.filename, integrity: packed.integrity, manifest: def.pkg },
  };
}
module.exports = { packCompanion, prepare, ensureNative };
if (require.main === module) prepare(definition(process.cwd()), process.argv[2]);

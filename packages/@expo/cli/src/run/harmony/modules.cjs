const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { compatibleRevision } = require('./revisions.cjs');
const { scopeOf } = require('./sdk-names.cjs');
const { entry } = require('./companion.cjs');

function companionIndex(app) {
  const sdk = entry(app);
  if (sdk) return require(path.join(sdk.dir, 'harmony/companion-index.cjs'))(app);
  let local;
  try {
    local = require.resolve('expo/harmony/companion-index.cjs', { paths: [app] });
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND' && error.code !== 'ERR_PACKAGE_PATH_NOT_EXPORTED')
      throw error;
  }
  if (local) return require(local)(app);
}

function packageDir(app, name) {
  const index = companionIndex(app);
  if (index) {
    if (name.startsWith('@react-native-oh'))
      return path.dirname(require.resolve(name + '/package.json', { paths: [index.root] }));
    const item = index.modules[name];
    if (item?.node && item.source) return path.join(item.dir, 'node');
    // Resolve Node tools from the entry and then the active CLI, not a hoisted upstream CLI.
    if (name.startsWith('@expo/') || name === 'expo-modules-autolinking') {
      return path.dirname(
        require.resolve(name + '/package.json', {
          paths: [__dirname, index.modules.expo?.source ?? app, app],
        })
      );
    }
  }
  // pnpm can put the SDK's transitive dependencies under expo instead of the app.
  const paths = [app];
  if (name !== 'expo') {
    try {
      paths.push(path.dirname(require.resolve('expo/package.json', { paths: [app] })));
    } catch (error) {
      if (error.code !== 'MODULE_NOT_FOUND') throw error;
    }
  }
  return path.dirname(require.resolve(name + '/package.json', { paths: [...paths, __dirname] }));
}
function linking(app, ...args) {
  const cli = path.join(
    packageDir(app, 'expo-modules-autolinking'),
    'bin/expo-modules-autolinking.js'
  );
  return execFileSync(process.execPath, [cli, ...args, '--platform', 'harmony'], {
    cwd: app,
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  });
}
function resolve(app) {
  const { modules } = JSON.parse(linking(app, 'resolve', '--json'));
  const byName = new Map();
  for (const mod of modules) {
    if (!mod.harPath || !mod.ohPackageName)
      throw new Error('Rebuild expo-modules-autolinking for HarmonyOS');
    if (byName.has(mod.ohPackageName))
      throw new Error('Duplicate OHPM dependency ' + mod.ohPackageName);
    byName.set(mod.ohPackageName, mod);
  }
  const scope = scopeOf(modules.find(mod => mod.packageName==='expo-modules-core')?.ohPackageName);
  for (const mod of modules)
    for (const [dep, version] of Object.entries(mod.dependencies)) {
      const actual = byName.get(dep)?.ohPackageVersion;
      if (
        scope && scopeOf(dep) === scope &&
        actual !== version &&
        !compatibleRevision(actual, version)
      )
        throw new Error(mod.packageName + ' requires ' + dep + '@' + version);
    }
  return modules;
}
module.exports = { linking, resolve, packageDir, companionIndex };

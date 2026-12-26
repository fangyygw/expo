// Keys are the imports used by apps. Values point at the packages we publish.
const fs = require('node:fs');
const path = require('node:path');
const sdk = require('../../template-files/harmony-app/sdk.json');
const { revisionAlias } = require('../../packages/@expo/cli/src/run/harmony/revisions.cjs');
const {scopeOf,sdkScope,sdkName} = require('../../packages/@expo/cli/src/run/harmony/sdk-names.cjs');
const npmScope = sdkScope(require('../../packages/expo/package.json').name);
const root = path.resolve(__dirname, '../..');
const file = path.join(root, 'packages/expo/bundledNativeModules.json');

// The three project generators use their own unscoped npm names.
function releaseName(key, scope = npmScope) {
  if (['create-expo', 'create-expo-module', 'create-expo-nightly'].includes(key))
    return key + '-oh';
  return sdkName(scope,key);
}

// The version on the HAR itself stays exact. Only consumer dependencies can
// use a newer revision. Never rewrite versions of other libraries on a patch.
function syncNativeRevision(dir, name, version) {
  const project = path.join(dir, 'harmony');
  const library = path.join(project, 'library/oh-package.json5');
  if (!fs.existsSync(library) || name === releaseName('expo-module-template')) return;
  const files = [library, path.join(project, 'oh-package.json5')];
  const manifests = files.map((file) => JSON.parse(fs.readFileSync(file, 'utf8')));
  const nativeName = manifests[0].name;
  if (!scopeOf(nativeName) || nativeName.split('/')[1] !== name.split('/')[1] || !manifests[1].dependencies?.[nativeName]) {
    throw new Error('Unexpected Harmony package identity for ' + name);
  }
  for (const [i, manifest] of manifests.entries()) {
    if (manifest.version === version) continue;
    manifest.version = version;
    fs.writeFileSync(files[i], JSON.stringify(manifest, null, 2) + '\n');
  }
}

function companionVersions() {
  return Object.fromEntries(
    Object.entries(require('./companion/modules.json')).map(([name, key]) => [
      name,
      require('../../packages/' + key + '/package.json').harmony.version,
    ])
  );
}

function registryAliases(scope = npmScope, includeInitializer = false) {
  const modules = {};
  for (const parent of ['packages', 'packages/@expo']) {
    for (const folder of fs.readdirSync(path.join(root, parent)).sort()) {
      const manifest = path.join(root, parent, folder, 'package.json');
      if (!fs.existsSync(manifest)) continue;
      const pkg = JSON.parse(fs.readFileSync(manifest, 'utf8'));
      const key = pkg.harmony?.alias;
      if (!key || pkg.private || (!includeInitializer && key === 'create-expo')) continue;
      if (
        Object.hasOwn(modules, key) ||
        pkg.name !== releaseName(key) ||
        !/^\d+\.\d+\.\d+-oh\.[1-9]\d*$/.test(pkg.version)
      ) {
        throw new Error('Invalid or duplicate Harmony package: ' + manifest);
      }
      modules[key] = revisionAlias(releaseName(key, scope), pkg.version);
    }
  }
  return modules;
}

// Install the standard SDK runtime dependencies by their public names. They
// are not workspace aliases and should never become pnpm override entries.
function installerVersions(scope = npmScope) {
  const versions = JSON.parse(fs.readFileSync(file, 'utf8'));
  const result = registryAliases(scope, true);
  for (const name of [
    'expo-modules-core',
    'expo-constants',
    '@expo/dom-webview',
    'expo-font',
    'expo-server',
  ]) {
    const spec = versions[name];
    if (!spec || /^(?:npm:|workspace:|file:|link:)/.test(spec)) {
      throw new Error('Expected the official SDK version of ' + name);
    }
    result[name] = spec;
  }
  return result;
}

function syncBundledVersions(check = false) {
  const current = JSON.parse(fs.readFileSync(file, 'utf8'));
  // Retain other third-party compatibility ranges. Drop removed Harmony packages.
  const versions = Object.fromEntries(
    Object.entries(current).filter(([, v]) => !/^npm:.*-oh\.\d+/.test(v))
  );
  Object.assign(
    versions,
    registryAliases(npmScope, true),
    sdk.dependencies,
    sdk.navigation,
    companionVersions()
  );
  versions['@react-native-oh/react-native-harmony-cli'] =
    sdk.dependencies['@react-native-oh/react-native-harmony'];
  const sorted = Object.fromEntries(
    Object.keys(versions)
      .sort()
      .map((k) => [k, versions[k]])
  );
  if (JSON.stringify(current) !== JSON.stringify(sorted)) {
    if (check)
      throw new Error(
        'Stale expo/bundledNativeModules.json. Run node tools/harmony/bundled-versions.cjs'
      );
    fs.writeFileSync(file, JSON.stringify(sorted, null, 2) + '\n');
  }
  return sorted;
}

module.exports = {
  npmScope,
  installerVersions,
  companionVersions,
  registryAliases,
  syncBundledVersions,
  releaseName,
  revisionAlias,
  syncNativeRevision,
};
if (require.main === module) syncBundledVersions(process.argv.includes('--check'));

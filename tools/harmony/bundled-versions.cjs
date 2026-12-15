// Keys are the imports used by apps. Values point at the packages we publish.
const fs = require('node:fs');
const path = require('node:path');
const sdk = require('../../template-files/harmony-app/sdk.json');
const { revisionAlias } = require('../../packages/@expo/cli/src/run/harmony/revisions.cjs');
const root = path.resolve(__dirname, '../..');
const file = path.join(root, 'packages/expo/bundledNativeModules.json');

// Only the two user-facing initializers are published without the SDK scope.
function releaseName(key, scope = '@expo-rnoh') {
  if (key === 'create-expo' || key === 'create-expo-module') return key + '-oh';
  return scope + '/' + key.replace(/^@expo\//, '');
}

// The version on the HAR itself stays exact. Only consumer dependencies can
// use a newer revision. Never rewrite versions of other libraries on a patch.
function syncNativeRevision(dir, name, version) {
  const project = path.join(dir, 'harmony');
  const library = path.join(project, 'library/oh-package.json5');
  if (!fs.existsSync(library) || name === '@expo-rnoh/expo-module-template') return;
  const files = [library, path.join(project, 'oh-package.json5')];
  const manifests = files.map((file) => JSON.parse(fs.readFileSync(file, 'utf8')));
  if (manifests[0].name !== name || !manifests[1].dependencies?.[name]) {
    throw new Error('Unexpected Harmony package identity for ' + name);
  }
  for (const [i, manifest] of manifests.entries()) {
    if (manifest.version === version) continue;
    manifest.version = version;
    fs.writeFileSync(files[i], JSON.stringify(manifest, null, 2) + '\n');
  }
}

function registryAliases(scope = '@expo-rnoh', includeInitializer = false) {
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

function syncBundledVersions(check = false) {
  const current = JSON.parse(fs.readFileSync(file, 'utf8'));
  // Retain other third-party compatibility ranges. Drop removed Harmony packages.
  const versions = Object.fromEntries(
    Object.entries(current).filter(([, v]) => !/^npm:.*-oh\.\d+/.test(v))
  );
  Object.assign(versions, registryAliases('@expo-rnoh', true), sdk.dependencies, sdk.navigation);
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
  registryAliases,
  syncBundledVersions,
  releaseName,
  revisionAlias,
  syncNativeRevision,
};
if (require.main === module) syncBundledVersions(process.argv.includes('--check'));

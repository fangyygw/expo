// Build isolated candidates from official SDK 57 artifacts. Never publish or change the legacy pack.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '../../..');
const { copy, write, artifact } = require('./archive.cjs');
const { packCompanion } = require('./prepare.cjs');
const { definitions, buildModule, sdkName,sdkScope } = require('./modules.cjs');
const { npmVersion, upstreamVersion } = require('./release-version.cjs');
const tools = new Set([
  '@expo/cli',
  '@expo/config',
  '@expo/config-plugins',
  '@expo/config-types',
  '@expo/metro-config',
  '@expo/prebuild-config',
  'babel-preset-expo',
  'expo-modules-autolinking',
]);
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
function inventory() {
  const result = new Map();
  for (const name of ['expo', ...tools]) {
    const dir = path.join(root, 'packages', name);
    const pkg = read(path.join(dir, 'package.json'));
    if (pkg.harmony?.alias !== name) throw Error('Invalid toolchain identity for ' + name);
    result.set(name, { dir, pkg });
  }
  const scope=sdkScope(result.get('expo').pkg.name);
  for (const [name,{pkg}]of result)if (pkg.name!==sdkName(scope,name)) throw Error('Inconsistent SDK package name: '+pkg.name);
  return result;
}
function configureTypes(entry) {
  // Generated Harmony hosts contain ArkTS build scripts that are not application TS.
  const ts = read(path.join(entry, 'tsconfig.base.json'));
  ts.exclude = [
    ...new Set([
      ...(ts.exclude ?? []),
      '${configDir}/harmony',
      '${configDir}/.expo/harmony',
      '${configDir}/.expo/harmony-host',
      '${configDir}/modules/*/harmony',
    ]),
  ];
  write(entry, 'tsconfig.base.json', ts);
}
function toolDependencies(official, packages) {
  const deps = { ...official.dependencies };
  for (const key of Object.keys(deps))
    if (tools.has(key)) {
      const { pkg } = packages.get(key);
      deps[key] = 'npm:' + pkg.name + '@' + npmVersion(pkg.version);
    }
  return deps;
}
function entryManifest(official, packages) {
  const { pkg } = packages.get('expo');
  if (official.name !== 'expo' || official.version !== upstreamVersion(pkg.version))
    throw new Error('Wrong upstream expo version');
  return {
    ...official,
    name: pkg.name,
    version: npmVersion(pkg.version),
    dependencies: toolDependencies(official, packages),
    harmony: { alias: 'expo', companion: 1 },
    files: [...new Set([...official.files, 'harmony'])],
  };
}
function build({ output, official, template, modules, sources, prepared }) {
  const pkgs = inventory();
  const catalog = { schema: 1, modules: {}, runtime: {} };
  const sdk = read(path.join(root, 'template-files/harmony-app/sdk.json'));
  for (const [key, v] of Object.entries({ ...sdk.dependencies, ...sdk.navigation }))
    if (key.startsWith('@react-native-oh') || key.startsWith('@oh-rn/')) catalog.runtime[key] = v;
  catalog.reactNative = sdk.dependencies['react-native'];
  catalog.gestureHandlerPeer = sdk.gestureHandlerPeer;
  const companions = definitions(pkgs);
  if (sources) {
    const { readWorkspace } = require('./workspace.cjs');
    const standalone = readWorkspace(sources);
    for (const [name, item] of companions) {
      if (name === 'expo') continue;
      const imported = standalone.get(name);
      if (!imported || imported.pkg.name !== item.pkg.name || imported.h.version !== item.h.version)
        throw Error('Invalid standalone module ' + name);
      companions.set(name, imported);
    }
  }
  if (modules)
    for (const name of modules)
      if (!companions.has(name)) throw Error('Unknown companion: ' + name);
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-companion-pack-'));
  fs.mkdirSync(output, { recursive: true });
  const artifacts = {};
  function pack(dir) {
    const r = artifact(dir, output);
    if (artifacts[r.manifest.name]) throw new Error('Conflicting package name ' + r.manifest.name);
    artifacts[r.manifest.name] = r;
    return r;
  }
  const entry = path.join(stage, 'entry/package');
  try {
    // Use an exact official tarball rather than rebuilding Expo's Android, iOS and JS code.
    fs.mkdirSync(entry, { recursive: true });
    execFileSync('tar', ['-xzf', official, '--strip-components=1', '-C', entry]);
    const main = entryManifest(read(path.join(entry, 'package.json')), pkgs);
    configureTypes(entry);
    for (const [name, { pkg, dir }] of pkgs) {
      const dest = path.join(stage, path.relative(root, dir), 'package');
      if (tools.has(name)) {
        const original = path.join(template, 'node_modules', name);
        const meta = read(path.join(original, 'package.json'));
        if (meta.name !== name || meta.version !== upstreamVersion(pkg.version))
          throw new Error('Toolchain version mismatch for ' + name);
        copy(original, dest);
        copy(path.join(dir, 'build'), path.join(dest, 'build'));
        if (name === '@expo/cli') {
          Object.assign(meta.dependencies, {
            'expo-modules-autolinking': '~57.0.18',
            json5: pkg.dependencies.json5,
            '@expo/local-build-cache-provider': '^57.0.10',
          });
          meta.exports = { ...meta.exports, './harmony': './build/src/run/harmony/build-hap.cjs' };
        }
        write(dest, 'package.json', {
          ...meta,
          name: pkg.name,
          version: npmVersion(pkg.version),
          dependencies: toolDependencies(meta, pkgs),
        });
        pack(dest);
        continue;
      }
    }
    const byName = new Map([...companions].map(([name, item]) => [item.pkg.name, name]));
    const selected = new Set(modules ? ['expo', ...modules] : companions.keys());
    for (const name of selected) {
      const item = companions.get(name);
      let record;
      if (name === 'expo') record = buildModule(item, path.join(entry, 'harmony'));
      else {
        const embedded = path.join(entry, 'harmony/companions');
        fs.mkdirSync(embedded, { recursive: true });
        // Embed the exact npm tarball. The SDK does not repackage companions.
        if (prepared) {
          record = prepared[name];
          if (
            !record ||
            record.name !== item.pkg.name ||
            record.revision !== item.pkg.version ||
            path.basename(record.archive) !== record.archive
          )
            throw Error('Wrong companion archive for ' + name);
          copy(path.join(sources, 'dist', record.archive), path.join(embedded, record.archive));
        } else {
          const packed = packCompanion(item, embedded);
          record = {
            ...packed.spec,
            archive: packed.record.file,
            integrity: packed.record.integrity,
          };
        }
      }
      for (const key of record.requires ?? []) {
        if (!byName.has(key))
          throw Error('Missing native companion ' + key + ' required by ' + name);
        selected.add(byName.get(key));
      }
      catalog.modules[name] = record;
    }
    copy(
      path.join(root, 'packages/@expo/cli/src/run/harmony/companion-index.cjs'),
      path.join(entry, 'harmony/companion-index.cjs')
    );
    write(entry, 'harmony/catalog.json', catalog);
    write(entry, 'package.json', main);
    pack(entry);
    write(output, 'registry.json', artifacts);
    return artifacts;
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}
module.exports = { build, entryManifest, inventory, configureTypes, tools, copy, write };
if (require.main === module) {
  const [official, template, output, sources] = process.argv.slice(2);
  if (!output)
    throw new Error(
      'Usage: node pack.cjs <official-expo.tgz> <official SDK 57 default project> <output>'
    );
  const result = build({
    sources: sources && path.resolve(sources),
    official: path.resolve(official),
    template: path.resolve(template),
    output: path.resolve(output),
  });
  console.log('Local candidates:', Object.keys(result).length);
}

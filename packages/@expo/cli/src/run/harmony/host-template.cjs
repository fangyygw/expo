// Shared by the offline project creator and the native host builder. Keep this module Node-only.
const fs = require('node:fs');
const path = require('node:path');
const { isDeepStrictEqual } = require('node:util');

const { scopeOf } = require('./sdk-names.cjs');
const marker = '.expo-rnoh-generated';
const schemeMarker = '.expo-rnoh-schemes.json';
const iconPath = 'AppScope/resources/base/media/app_icon.png';
const manifestPath = 'entry/src/main/module.json5';
const taskPath = 'entry/src/main/ets/ExpoTaskExtension.ets';
const packaged = fs.existsSync(path.join(__dirname, 'host'));
const root = packaged ? __dirname : path.resolve(__dirname, '../../../../../..');
const schemeModule = path.join(
  root,
  packaged ? 'harmonyManifest.cjs' : 'packages/uri-scheme/src/harmonyManifest.cjs'
);
const { addScheme, expoSchemes, schemeStatus } = require(schemeModule);
const templates = path.join(root, 'template-files');
const mapping = 'harmony-paths.json';
const json = (value) => Buffer.from(JSON.stringify(value, null, 2) + '\n');

function getHostTemplate() {
  return path.join(root, packaged ? 'host' : 'template-files/harmony-host');
}

function inspectOutput(file) {
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (stat && !stat.isDirectory() && (!stat.isFile() || stat.nlink !== 1)) {
    throw new Error('Refusing to write through a link or special file: ' + file);
  }
  return stat;
}

function existingFile(destination, relative) {
  let current = destination;
  const segments = relative.split('/');
  for (const segment of segments.slice(0, -1)) {
    current = path.join(current, segment);
    const stat = inspectOutput(current);
    if (stat && !stat.isDirectory()) throw new Error('Expected a directory: ' + current);
  }
  const file = path.join(destination, relative);
  const stat = inspectOutput(file);
  if (stat?.isDirectory()) throw new Error('Expected a file: ' + file);
  return stat && fs.readFileSync(file);
}

// Check every component before writing anything, including partially populated projects.
function planWrites(destination, files, resources = new Set(), obsolete = new Map()) {
  inspectOutput(destination);
  const changed = [];
  for (const [relative, bytes] of [...files, ...obsolete]) {
    const currentBytes = existingFile(destination, relative);
    if (obsolete.has(relative)) {
      // Delete a stale optional extension only if it still matches our template.
      if (currentBytes?.equals(bytes)) changed.push(relative);
      continue;
    }
    if (currentBytes?.equals(bytes)) continue;
    if (currentBytes && resources.has(relative)) {
      const merged = mergeResources(JSON.parse(currentBytes), JSON.parse(bytes));
      if (currentBytes.equals(merged)) continue;
      files.set(relative, merged);
    }
    changed.push(relative);
  }
  for (const name of changed) {
    const file = path.join(destination, name);
    if (obsolete.has(name)) {
      fs.unlinkSync(file);
      continue;
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, files.get(name));
  }
  return { destination, files: [...files.keys()], changed };
}

// Keep application-specific records next to generated labels/colors when re-preparing in place.
function mergeResources(existing, generated) {
  const result = { ...existing };
  for (const [name, value] of Object.entries(generated)) {
    if (Array.isArray(value)) {
      const managed = new Set(value.map((item) => item.name));
      result[name] = [
        ...value,
        ...(existing[name] ?? []).filter((item) => !managed.has(item.name)),
      ];
    } else {
      result[name] = { ...existing[name], ...value };
    }
  }
  return json(result);
}

function relativePath(value) {
  if (typeof value !== 'string' || value.split('/').some((part) => !/^[\w-][\w.-]*$/.test(part))) {
    throw new Error('Unsafe Harmony template path: ' + value);
  }
  return value;
}

function sourceBytes(base, relative) {
  let file = base;
  for (const part of relativePath(relative).split('/')) {
    file = path.join(file, part);
    if (fs.lstatSync(file).isSymbolicLink()) throw new Error('Linked host template: ' + file);
  }
  if (!fs.lstatSync(file).isFile()) throw new Error('Expected a template file: ' + file);
  return fs.readFileSync(file);
}

// Offline creation precedes autolinking, so ship the native names declared by the SDK.
function nativeDefaults() {
  if (packaged) return JSON.parse(sourceBytes(__dirname, 'native-packages.json'));
  return Object.fromEntries(['expo','expo-modules-core','unimodules-app-loader'].map(key=>[
    key,JSON.parse(sourceBytes(path.join(root,'packages',key),'harmony/library/oh-package.json5')).name,
  ]));
}

function hostFiles() {
  const source = getHostTemplate();
  // Do not ship local signing files, caches, build outputs or IDE state from a template checkout.
  const files = new Map();
  for (const name of [
    'build-profile.json5',
    'oh-package.json5',
    'hvigor/hvigor-config.json5',
    'hvigorfile.ts',
    iconPath,
    'entry/build-profile.json5',
    'entry/hvigorfile.ts',
    'entry/oh-package.json5',
    'entry/src/main/cpp/CMakeLists.txt',
    'entry/src/main/ets/EntryAbility.ets',
    'entry/src/main/ets/ExpoSurface.ets',
    'entry/src/main/ets/pages/Index.ets',
    taskPath,
    manifestPath,
    'entry/src/main/resources/base/profile/main_pages.json',
  ]) {
    const content = sourceBytes(source, name);
    if (
      name.endsWith('build-profile.json5') &&
      /signingConfigs?|storePassword|keyPassword/.test(content.toString())
    )
      throw new Error('Signing must be configured outside the Harmony template');
    files.set(name, content);
  }
  return files;
}

function configFiles() {
  const index = sourceBytes(templates, mapping);
  const { paths } = JSON.parse(index);
  const entries = Object.entries(paths).map(([file, destination]) => {
    if (!relativePath(destination).startsWith('AppScope/'))
      throw new Error('Expected an AppScope configuration path');
    return { file, destination, template: sourceBytes(path.join(templates, 'harmony'), file) };
  });
  return { index, entries };
}

// Both packaged CLIs receive the same immutable inputs, alongside this loader.
function copyHostTemplates(destination) {
  const assets = new Map([
    ['host-template.cjs', fs.readFileSync(__filename)],
    ['sdk-names.cjs', sourceBytes(__dirname,'sdk-names.cjs')],
    ['native-packages.json', json(nativeDefaults())],
    ['harmonyManifest.cjs', fs.readFileSync(schemeModule)],
  ]);
  for (const [name, value] of hostFiles()) assets.set('host/' + name, value);
  const { index, entries } = configFiles();
  assets.set('template-files/' + mapping, index);
  for (const { file, template } of entries) assets.set('template-files/harmony/' + file, template);
  return planWrites(path.resolve(destination), assets);
}

function checkOwner(destination, cache) {
  const stat = inspectOutput(destination);
  if (!stat) return;
  if (!stat.isDirectory()) throw new Error('Expected a Harmony project directory: ' + destination);
  const owner = path.join(destination, marker);
  if (inspectOutput(owner)) {
    const expected = cache ? 'expo-rnoh\n' : 'create-expo\n';
    if (fs.readFileSync(owner, 'utf8').replace('\r\n', '\n') !== expected)
      throw new Error('Unrecognized Harmony project marker: ' + owner);
    return;
  }
  if (!fs.readdirSync(destination).length) return;
  // Pre-marker versions only generated this manifest under .expo/harmony-host.
  if (cache) {
    const manifest = path.join(destination, 'oh-package.json5');
    if (
      inspectOutput(manifest) &&
      JSON.parse(fs.readFileSync(manifest, 'utf8')).name === 'expo-host'
    )
      return;
  }
  throw new Error('Refusing to overwrite an unmanaged Harmony project: ' + destination);
}

function readManifest(bytes) {
  try {
    return JSON.parse(bytes);
  } catch (error) {
    // A hand-edited DevEco project may contain comments or trailing commas.
    // Fresh and offline templates always contain strict JSON.
    let parser;
    try {
      parser = require(require.resolve('json5', { paths: [path.dirname(schemeModule)] }));
    } catch {
      throw new Error('Cannot parse existing module.json5. Its contents were not changed.', {
        cause: error,
      });
    }
    return parser.parse(bytes.toString('utf8'));
  }
}

function configureSchemes(destination, manifest, schemes) {
  const { module } = manifest;
  const ability = module.mainElement;
  const previous = existingFile(destination, manifestPath);
  const state = existingFile(destination, schemeMarker);
  if (previous) {
    const existing = readManifest(previous).module;
    const entry = existing.abilities.find((item) => item.name === ability);
    if (entry) {
      // Background modes are computed again by host-options for the current package graph.
      const { backgroundModes, ...attributes } = entry;
      module.abilities[0] = { ...module.abilities[0], ...attributes };
    }
    module.abilities.push(...existing.abilities.filter((item) => item.name !== ability));
    if (existing.querySchemes !== undefined) module.querySchemes = existing.querySchemes;
    for (const extension of existing.extensionAbilities ?? []) {
      if (!['ExpoTaskExtension', 'ExpoFormExtension'].includes(extension.name))
        module.extensionAbilities.push(extension);
    }
    if (state) {
      const record = JSON.parse(state);
      if (record.version !== 1 || record.ability !== ability || !Array.isArray(record.schemes))
        throw new Error('Invalid generated Harmony scheme record: ' + schemeMarker);
      // Only delete the exact, unconstrained, single-URI skills we previously generated.
      // Any host/path or action edits transfer ownership back to the developer.
      const skills = module.abilities[0].skills ?? [];
      for (const name of record.schemes) {
        const expected = { name: ability, skills: [] };
        if (!addScheme({ module: { mainElement: ability, abilities: [expected] } }, name)) continue;
        const index = skills.findIndex((skill) => isDeepStrictEqual(skill, expected.skills[0]));
        if (index !== -1) skills.splice(index, 1);
      }
    }
  }
  const generated = schemes.filter((scheme) => {
    // Another ability may own a narrower rule. Do not introduce a catch-all
    // on the entry ability that would bypass that rule.
    const constrained = module.abilities.some(
      (item) => item.name !== ability && schemeStatus(manifest, scheme, item.name) === 'restricted'
    );
    return !constrained && addScheme(manifest, scheme);
  });
  return json({ version: 1, ability, schemes: generated });
}

function prepareHostSkeleton(
  destination,
  exp,
  { cache = false, tasks = false, app = path.dirname(destination), nativeNames } = {}
) {
  destination = path.resolve(destination);
  checkOwner(destination, cache);
  const values = {
    bundleName: exp.harmony?.bundleName || exp.android?.package,
    label: exp.harmony?.label || exp.name,
    versionName: exp.version || '1.0.0',
    versionCode: exp.harmony?.versionCode || 1,
    backgroundColor: exp.harmony?.backgroundColor || '#FFFFFF',
  };
  if (!values.bundleName) throw new Error('Specify harmony.bundleName in the Expo project config.');
  const files = hostFiles();
  const defaults = nativeDefaults();
  for(const [file,content] of files){
    if(!file.endsWith('.ets')) continue;
    const resolved=content.toString().replace(/\{\{native:([a-z0-9-]+)\}\}/g,(_,key)=>{
      const name=nativeNames?.get(key) ?? defaults[key];
      if(!scopeOf(name)) throw Error('Invalid native import for '+key);
      return name;
    });
    files.set(file, Buffer.from(resolved));
  }
  const resources = new Set();
  const obsolete = new Map();
  const manifest = JSON.parse(files.get(manifestPath));
  files.set(schemeMarker, configureSchemes(destination, manifest, expoSchemes(exp)));
  if (!tasks) {
    obsolete.set(taskPath, files.get(taskPath));
    files.delete(taskPath);
    manifest.module.extensionAbilities = manifest.module.extensionAbilities.filter(
      (item) => item.name !== 'ExpoTaskExtension'
    );
  }
  files.set(manifestPath, json(manifest));
  if (typeof exp.icon === 'string' && exp.icon.endsWith('.png')) {
    files.set(iconPath, fs.readFileSync(path.resolve(app, exp.icon)));
  }
  for (const { destination: target, template } of configFiles().entries) {
    if (files.has(target)) throw new Error('Duplicate host template path: ' + target);
    // Replace entire JSON values only. A label may itself contain quotes or placeholder-like text.
    const config = JSON.parse(template, (_key, value) => {
      const key = typeof value === 'string' && /^\{\{(\w+)\}\}$/.exec(value)?.[1];
      if (!key) return value;
      if (!Object.hasOwn(values, key)) throw new Error('Unknown Harmony template key: ' + key);
      return values[key];
    });
    resources.add(target);
    files.set(target, json(config));
  }
  files.set(marker, Buffer.from(cache ? 'expo-rnoh\n' : 'create-expo\n'));
  return planWrites(destination, files, resources, obsolete);
}

module.exports = {
  schemeMarker,
  schemeStatus,
  expoSchemes,
  getHostTemplate,
  copyHostTemplates,
  prepareHostSkeleton,
  inspectOutput,
  marker,
};

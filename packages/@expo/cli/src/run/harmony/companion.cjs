// Kept dependency-free so the bootstrapping CLI works before any companion is installed.
const fs = require('node:fs');
const {scopeOf, sdkScope, sdkName} = require('./sdk-names.cjs');
const cacheTools = require('./companion-cache.cjs');
const { execToolSync } = require('./spawn.cjs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { execFileSync } = require('node:child_process');
const { createHash, randomUUID } = require('node:crypto');
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const hash = (data) => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const runtimeName = '@react-native-oh/react-native-harmony';
const sorted = (obj) =>
  Object.fromEntries(Object.entries(obj).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
function save(file, data) {
  saveText(file, JSON.stringify(data, null, 2) + '\n');
}
function saveText(file, text) {
  const tmp = file + '.' + randomUUID() + '.tmp';
  fs.writeFileSync(tmp, text, { flag: 'wx' });
  fs.renameSync(tmp, file);
}
function packageRoot(dir, name) {
  if (!/^(?:@[\w.-]+\/)?[\w-][\w.-]*$/.test(name)) return;
  // Exports can hide both package.json and the default entry.
  const local = createRequire(path.join(dir, 'package.json'));
  for (const folder of local.resolve.paths(name) ?? []) {
    const candidate = path.join(folder, name, 'package.json');
    if (fs.statSync(candidate, { throwIfNoEntry: false })?.isFile())
      return fs.realpathSync(path.dirname(candidate));
  }
}
function entry(app) {
  const dir = packageRoot(app, 'expo');
  if (!dir) return;
  const pkg = read(path.join(dir, 'package.json'));
  if (
    scopeOf(pkg.name, 'expo') &&
    pkg.harmony?.companion === 1 &&
    pkg.harmony.alias === 'expo'
  )
    return { dir, pkg, scope: sdkScope(pkg.name) };
}

function embeddedSpec(record) {
  if (
    !scopeOf(record.name) ||
    !/^\d+\.\d+\.\d+-oh\.[1-9]\d*$/.test(record.revision) ||
    record.archive !== record.name.slice(1).replace('/', '-') + '-' + record.revision + '.tgz'
  )
    throw Error('Invalid embedded Harmony package: ' + record.name);
  return 'file:companions/' + record.archive;
}

function prepareArchives(stage, sdk, modules) {
  for (const spec of Object.values(modules)) {
    if (!spec.archive) continue;
    embeddedSpec(spec);
    const file = path.join(sdk.dir, 'harmony/companions', spec.archive);
    const data = fs.readFileSync(file);
    if ('sha512-' + createHash('sha512').update(data).digest('base64') !== spec.integrity)
      throw Error('Embedded companion integrity mismatch: ' + spec.name);
    fs.mkdirSync(path.join(stage, 'companions'), { recursive: true });
    fs.writeFileSync(path.join(stage, 'companions', spec.archive), data, { flag: 'wx' });
  }
}

function readCatalog(sdk) {
  const catalog = read(path.join(sdk.dir, 'harmony/catalog.json'));
  if (catalog.schema !== 1 || catalog.modules?.expo?.revision !== sdk.pkg.version)
    throw Error('Incompatible Harmony companion catalog');
  const scope = sdkScope(sdk.pkg.name);
  for(const [upstream,record] of Object.entries(catalog.modules)){
    if (record.name !== sdkName(scope, upstream))
      throw Error('Incompatible Harmony companion identity: '+upstream);
  }
  return catalog;
}

function plan(app, sdk) {
  const catalog = readCatalog(sdk);
  const appPkg = read(path.join(app, 'package.json'));
  const outerDeclared = { ...appPkg.dependencies, ...appPkg.devDependencies };
  const seen = new Set(),
    names = new Map(),
    sources = Object.create(null),
    dependencies = Object.create(null),
    packages = Object.create(null);
  const byName = new Map(
    Object.entries(catalog.modules).map(([key, record]) => [record.name, key])
  );
  function select(name) {
    if (packages[name]) return;
    const record = Object.hasOwn(catalog.modules, name) ? catalog.modules[name] : null;
    if (!record) throw Error('Missing Harmony companion for ' + name);
    packages[name] = record;
    if (name !== 'expo')
      dependencies[record.name] = record.archive ? embeddedSpec(record) : record.revision;
    for (const required of record.requires ?? []) select(byName.get(required) ?? required);
  }
  function visit(dir, name, root = false) {
    const m = read(path.join(dir, 'package.json'));
    if (!root) {
      if (name === 'expo' && dir !== sdk.dir)
        throw Error('Multiple Expo installations. Deduplicate expo before building Harmony.');
      const record = Object.hasOwn(catalog.modules, name) ? catalog.modules[name] : null;
      if (record) {
        const expected = name === 'expo' ? record.revision : record.version;
        if (m.version !== expected || m.name !== (name === 'expo' ? sdk.pkg.name : name))
          throw Error(
            'Harmony SDK does not support ' +
              name +
              '@' +
              m.version +
              ' (expected ' +
              expected +
              '). ' +
              (name === 'expo'
                ? 'Check the installed Expo alias.'
                : 'Run npx expo install ' +
                  name +
                  '@' +
                  expected +
                  ' to install the supported version.')
          );
        if (sources[name] && sources[name] !== dir)
          throw Error('Duplicate Harmony module: ' + name + '. Deduplicate dependencies first.');
        sources[name] = dir;
        select(name);
      }
      if (name === 'react-native' && m.version !== catalog.reactNative)
        throw Error(
          'Harmony requires react-native@' + catalog.reactNative + ', found ' + m.version
        );
      const adapter = ['@oh-rn/' + name, '@react-native-ohos/' + name].find(
        (key) => catalog.runtime[key]
      );
      if (adapter && !(Object.hasOwn(outerDeclared, adapter) && packageRoot(app, adapter))) {
        dependencies[adapter] = catalog.runtime[adapter];
      }
      names.set(name, m.version);
    }
    if (seen.has(dir)) return;
    seen.add(dir);
    const deps = {
      ...m.dependencies,
      ...m.optionalDependencies,
      ...(root ? m.devDependencies : m.peerDependencies),
    };
    for (const key of Object.keys(deps).sort()) {
      const child = packageRoot(dir, key);
      if (child && !seen.has(child)) visit(child, key);
    }
  }
  visit(app, null, true);
  // The tabs template may only have a transitive 3.x copy. The OH adapter
  // imports 2.x source files directly. Keep that peer private to Harmony.
  const gesture = 'react-native-gesture-handler';
  const adapter = '@react-native-ohos/' + gesture;
  const hasOuterGesture =
    Object.hasOwn(outerDeclared, adapter) && !!packageRoot(app, adapter);
  const hasOuterScreens =
    (Object.hasOwn(outerDeclared, '@oh-rn/react-native-screens') &&
      !!packageRoot(app, '@oh-rn/react-native-screens')) ||
    (Object.hasOwn(outerDeclared, '@react-native-ohos/react-native-screens') &&
      !!packageRoot(app, '@react-native-ohos/react-native-screens'));
  if (
    catalog.runtime[adapter] &&
    (dependencies[adapter] ||
      hasOuterGesture ||
      dependencies['@oh-rn/react-native-screens'] ||
      dependencies['@react-native-ohos/react-native-screens'] ||
      hasOuterScreens)
  ) {
    if (!hasOuterGesture) dependencies[adapter] = catalog.runtime[adapter];
    const upstream = packageRoot(app, gesture);
    if (
      !upstream ||
      !fs.existsSync(path.join(upstream, 'src/components/gestureHandlerRootHOC.tsx'))
    ) {
      dependencies[gesture] = catalog.gestureHandlerPeer;
      if (!dependencies[gesture])
        throw Error('Missing Gesture Handler peer version in Harmony SDK');
    }
  }
  if (!packages.expo || !packages['expo-modules-core'] || !names.has('react-native'))
    throw Error('Install expo, expo-modules-core and react-native before preparing Harmony.');
  for (const key of [runtimeName, runtimeName + '-cli']) dependencies[key] = catalog.runtime[key];
  const modules = sorted(packages);
  const selection = {
    sdk: sdk.pkg.version,
    reactNative: names.get('react-native'),
    dependencies: sorted(dependencies),
    modules: Object.fromEntries(
      Object.entries(modules).map(([key, r]) => [
        key,
        {
          name: r.name,
          version: r.version,
          revision: r.revision,
          integrity: r.integrity ?? null,
          ...(r.archive ? { archive: r.archive } : {}),
        },
      ])
    ),
  };
  return { selection, modules, sources: sorted(sources) };
}
function validateLock(lock, selection) {
  if (lock.schema !== 1 || hash(lock.selection) !== hash(selection))
    throw Error('Stale harmony-lock.json. Sync the project before building in CI.');
  const tree = lock.npm?.packages;
  if (
    !tree ||
    lock.npm.lockfileVersion !== 3 ||
    hash(tree['']?.dependencies) !== hash(selection.dependencies)
  )
    throw Error('Invalid Harmony dependency lock');
  const local = new Map();
  for (const spec of Object.values(selection.modules)) {
    if (spec.archive) local.set('node_modules/' + spec.name, spec);
  }
  for (const [name, version] of Object.entries(selection.dependencies)) {
    const item = tree['node_modules/' + name];
    const selected = local.get('node_modules/' + name);
    if (item?.version !== (selected?.revision ?? version))
      throw Error('Invalid locked version of ' + name);
  }
  for (const [key, r] of Object.entries(selection.modules)) {
    if (key === 'expo') continue;
    const name = r.name;
    if (!r.integrity || tree['node_modules/' + name]?.integrity !== r.integrity)
      throw Error(
        'Companion integrity mismatch: ' + name + '. Check the Harmony registry and SDK release.'
      );
  }
  for (const [key, item] of Object.entries(tree)) {
    if (!key) continue;
    const archive = local.get(key);
    if (archive) {
      if (item.link || item.resolved !== embeddedSpec(archive))
        throw Error('Unexpected embedded dependency source: ' + key);
      continue;
    }
    if (
      !key.startsWith('node_modules/') ||
      key.includes('..') ||
      key.includes('\\') ||
      item.link ||
      !item.integrity ||
      !/^https?:\/\//.test(item.resolved) ||
      new URL(item.resolved).username ||
      new URL(item.resolved).password
    )
      throw Error('Unexpected dependency source in Harmony lock: ' + key);
  }
}
function copySafeRegistries(app, stage) {
  const npmrc = path.join(app, '.npmrc');
  const stat = fs.lstatSync(npmrc, { throwIfNoEntry: false });
  if (!stat?.isFile()) return;
  const lines = fs
    .readFileSync(npmrc, 'utf8')
    .split(/\r?\n/)
    .filter((line) => /^\s*(?:@[\w.-]+:)?registry\s*=\s*https?:\/\/[^\s#]+\s*$/.test(line));
  if (lines.length) {
    fs.writeFileSync(path.join(stage, '.npmrc'), lines.join('\n') + '\n');
  }
}
const SYNC_LOCK_STALE_MS = 15 * 60 * 1000;
function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error?.code !== 'ESRCH';
  }
}
function isStaleLock(guard) {
  const ownerFile = path.join(guard, 'owner.json');
  try {
    const owner = read(ownerFile);
    return Date.now() - Number(owner.startedAt) > SYNC_LOCK_STALE_MS || !isPidAlive(owner.pid);
  } catch {
    const stat = fs.lstatSync(guard, { throwIfNoEntry: false });
    return !!stat && Date.now() - stat.mtimeMs > 5000;
  }
}
function acquireSyncLock(cache) {
  const guard = path.join(cache, '.sync');
  const take = () => {
    fs.mkdirSync(guard);
    save(path.join(guard, 'owner.json'), { pid: process.pid, startedAt: Date.now() });
  };
  try {
    take();
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
    if (!isStaleLock(guard)) {
      throw Error('Another Harmony dependency sync is in progress: ' + guard);
    }
    fs.rmSync(guard, { recursive: true, force: true });
    for (const item of fs.readdirSync(cache)) {
      if (!item.startsWith('.stage-')) continue;
      const dir = path.join(cache, item);
      const stat = fs.lstatSync(dir, { throwIfNoEntry: false });
      if (stat && Date.now() - stat.mtimeMs > SYNC_LOCK_STALE_MS) {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
    try {
      take();
    } catch (retryErr) {
      if (retryErr.code === 'EEXIST') {
        throw Error('Another Harmony dependency sync is in progress: ' + guard);
      }
      throw retryErr;
    }
  }
  return () => fs.rmSync(guard, { recursive: true, force: true });
}
function npmInstall(stage, frozen, offline) {
  const args = [
    frozen ? 'ci' : 'install',
    ...(!frozen ? ['--package-lock-only'] : []),
    '--no-audit',
    '--no-fund',
    '--ignore-scripts',
    // The application provides upstream peers. Resolving them again inside the
    // isolated cache would pull a second Expo tree into harmony-lock.json.
    '--legacy-peer-deps',
    '--workspaces=false',
    offline ? '--offline' : '--prefer-offline',
  ];
  // Run only inside the private installation. Never run lifecycle scripts from companions.
  execToolSync(execFileSync, 'npm', args, {
    cwd: stage,
    env: { ...process.env, npm_config_package_lock: 'true' },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
}
function checkTree(root, sdk, modules) {
  if (fs.lstatSync(root).isSymbolicLink())
    throw Error('Unexpected symbolic link in Harmony cache: ' + root);
  for (const [name, spec] of Object.entries(modules)) {
    const dir =
      name === 'expo' ? path.join(sdk.dir, 'harmony') : path.join(root, 'node_modules', spec.name);
    const m = read(path.join(name === 'expo' ? sdk.dir : dir, 'package.json'));
    if (
      m.harmony?.companion !== 1 ||
      (name === 'expo' ? m.harmony.alias : m.harmony.upstream) !== name ||
      m.version !== spec.revision ||
      m.name !== spec.name
    )
      throw Error('Expected a Harmony companion, not a legacy fork: ' + spec.name);
    if (spec.native) fs.accessSync(path.join(dir, 'harmony/library.har'));
    for (const file of spec.files) fs.accessSync(path.join(dir, 'overlay', file));
    if (spec.plugin) fs.accessSync(path.join(dir, 'app.plugin.js'));
    if (spec.types) fs.accessSync(path.join(dir, spec.types));
    if (spec.moduleTypes) fs.accessSync(path.join(dir, spec.moduleTypes));
    for (const file of spec.cpp ?? []) fs.accessSync(path.join(dir, 'common', file));
  }
  fs.accessSync(path.join(root, 'node_modules', runtimeName, 'react_native_openharmony.har'));
}
// Node resolves the plugin from the private install. Reuse the upstream package's
// dependencies, including transitive packages that pnpm does not hoist.
function linkPlugins(
  root,
  sources,
  modules,
  resolveDir = (_, item) => path.join(root, 'node_modules', item.name)
) {
  for (const [name, item] of Object.entries(modules)) {
    if ((!item.plugin && !item.node) || !sources[name]) continue;
    const source = read(path.join(sources[name], 'package.json'));
    const dir = resolveDir(name, item);
    // Node does not use Metro's resolver. Compose private Node-only tools in
    // staging, leaving the official files and mobile entry points unchanged.
    if (item.node) {
      const node = path.join(dir, 'node');
      // Several workspaces can ask for the same generated Node bridge at once.
      // Never delete a live file while another process is resolving it.
      const files = new Map();
      for (const tree of [path.join(sources[name], 'build'), path.join(dir, 'overlay', 'build')]) {
        for (const relative of fs.readdirSync(tree, { recursive: true })) {
          const file = path.join(tree, relative);
          if (/\.(?:js|cjs|json)$/.test(relative) && fs.lstatSync(file).isFile()) {
            files.set(path.join('build', relative), fs.readFileSync(file, 'utf8'));
          }
        }
      }
      files.set(
        'package.json',
        JSON.stringify(
          { name, version: source.version, main: 'build/index.js', private: true },
          null,
          2
        ) + '\n'
      );
      for (const [relative, text] of files) {
        const file = path.join(node, relative);
        if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text) continue;
        fs.mkdirSync(path.dirname(file), { recursive: true });
        saveText(file, text);
      }
    }
    const parent = path.join(dir, 'node_modules');
    for (const dep of new Set([
      'expo',
      '@expo/config-plugins',
      ...Object.keys(source.dependencies ?? {}),
    ])) {
      const origin = dep === '@expo/config-plugins' ? sources.expo : sources[name];
      const target = dep === 'expo' ? sources.expo : packageRoot(origin, dep);
      if (!target) continue;
      const link = path.join(parent, dep);
      fs.mkdirSync(path.dirname(link), { recursive: true });
      if (fs.lstatSync(link, { throwIfNoEntry: false })) {
        if (fs.existsSync(link) && fs.realpathSync(link) === target) continue;
        if (!fs.lstatSync(link).isSymbolicLink()) throw Error('Unexpected dependency at ' + link);
        const tmp = link + '.' + randomUUID() + '.link';
        fs.symlinkSync(target, tmp, 'junction');
        fs.renameSync(tmp, link);
        continue;
      }
      try {
        fs.symlinkSync(target, link, 'junction');
      } catch (error) {
        if (error.code !== 'EEXIST' || fs.realpathSync(link) !== target) throw error;
      }
    }
  }
}

function writeTypes(
  app,
  root,
  modules,
  resolveDir = (item) => path.join(root, 'node_modules', item.name)
) {
  // Top-level imports turn a declaration into a module augmentation. Keep
  // standalone declarations for Harmony-only entry points in a script file.
  const groups = { 'expo-harmony': [], 'expo-harmony-modules': [] };
  for (const item of Object.values(modules)) {
    for (const file of [item.types, item.moduleTypes].filter(Boolean)) {
      const text = fs.readFileSync(path.join(resolveDir(item), file), 'utf8');
      groups[/^(?:import|export)\b/m.test(text) ? 'expo-harmony' : 'expo-harmony-modules'].push(text);
    }
  }
  const header = '// Generated by Expo Harmony. Do not edit.\n';
  for (const [name, files] of Object.entries(groups)) {
    const destination = path.join(app, '.expo/types', name + '.d.ts');
    const original = fs.existsSync(destination) ? fs.readFileSync(destination, 'utf8') : '';
    if (!files.length && !original) continue;
    if (original && !original.startsWith(header)) throw Error('Refusing to replace ' + destination);
    const contents = header + files.join('\n');
    if (original !== contents) {
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      saveText(destination, contents);
    }
  }
}

// Embedded companions contain no runtime dependencies. Keep npm's resolved
// runtime tree intact when only the set of these local archives changes.
function archiveChanges(old, selection, current, sources) {
  const runtime = (deps) =>
    Object.entries(deps).filter(([, v]) => !v.startsWith('file:companions/'));
  if (
    old.selection.sdk !== selection.sdk ||
    hash(runtime(old.selection.dependencies)) !== hash(runtime(selection.dependencies))
  )
    return;
  const changes = [];
  for (const key of new Set([
    ...Object.keys(old.selection.modules),
    ...Object.keys(selection.modules),
  ])) {
    if (key === 'expo') continue;
    const from = old.selection.modules[key],
      to = selection.modules[key];
    const plugin = current.modules[key]?.plugin || current.modules[key]?.node;
    if (
      from &&
      to &&
      hash(from) === hash(to) &&
      current.sources[key] === sources[key] &&
      (!plugin || current.sources.expo === sources.expo)
    )
      continue;
    if ((from && !from.archive) || (to && !to.archive) || (from && to && from.name !== to.name))
      return;
    if (from) {
      embeddedSpec(from);
      if(from.name !== sdkName(sdkScope(selection.modules.expo.name),key)) throw Error('Invalid cached companion: '+key);
    }
    if (to) embeddedSpec(to);
    changes.push({ key, name: (to ?? from).name, remove: !to });
  }
  return changes;
}

function stageChanges(stage, sdk, modules, selection, old, changes, install, sources) {
  const added = {},
    dependencies = {};
  const packages = { ...old.npm.packages };
  packages[''] = { ...packages[''], dependencies: selection.dependencies };
  for (const { key, name, remove } of changes) {
    delete packages['node_modules/' + name];
    if (!remove) {
      added[key] = modules[key];
      dependencies[name] = selection.dependencies[name];
    }
  }
  if (Object.keys(added).length) {
    // Only the new tarballs are needed. npm never needs registry access here.
    save(path.join(stage, 'package.json'), {
      name: 'expo-harmony-dependencies',
      private: true,
      version: '1.0.0',
      dependencies,
    });
    prepareArchives(stage, sdk, added);
    install(stage, false, true);
    const delta = read(path.join(stage, 'package-lock.json'));
    for (const [key, record] of Object.entries(delta.packages)) {
      if (!key) continue;
      if (
        !key.startsWith('node_modules/') ||
        !Object.hasOwn(dependencies, key.slice('node_modules/'.length)) ||
        record.dependencies
      )
        throw Error('Unexpected runtime dependency in companion: ' + key);
      packages[key] = record;
    }
  }
  const lock = { schema: 1, selection, npm: { ...old.npm, packages } };
  validateLock(lock, selection);
  if (Object.keys(added).length) {
    install(stage, true, true);
    linkPlugins(stage, sources, added);
  }
  return lock;
}

function sync(app, options = {}) {
  app = fs.realpathSync(app);
  const sdk = entry(app);
  if (!sdk) return;
  const reader = path.join(sdk.dir, 'harmony/companion-index.cjs');
  if (fs.existsSync(reader)) {
    const legacy = require(reader).legacyIndex?.(app);
    if (legacy) return legacy;
  }
  const { modules, selection, sources } = plan(app, sdk);
  const cache = path.join(app, '.expo', 'harmony');
  const lockPath = path.join(app, 'harmony-lock.json');
  const indexPath = path.join(cache, 'resolution.json');
  if (fs.lstatSync(lockPath, { throwIfNoEntry: false })?.isSymbolicLink())
    throw Error('Refusing a linked harmony-lock.json');
  const old = fs.existsSync(lockPath) ? read(lockPath) : null;
  const matches = old?.selection && hash(old.selection) === hash(selection);
  const frozen = options.frozen ?? !!(process.env.CI && !['0', 'false'].includes(process.env.CI));
  const offline =
    options.offline ??
    !!(process.env.EXPO_OFFLINE && !['0', 'false'].includes(process.env.EXPO_OFFLINE));
  for (const dir of [path.dirname(cache), cache, path.join(app, '.expo/types')]) {
    if (fs.lstatSync(dir, { throwIfNoEntry: false })?.isSymbolicLink())
      throw Error('Unexpected symbolic link in Harmony cache: ' + dir);
  }
  if (!matches && (frozen || options.check || options.noInstall))
    throw Error(
      'Missing or stale harmony-lock.json. Run expo install --fix locally to sync Harmony companions.'
    );
  let lock = matches ? old : null;
  if (lock) validateLock(lock, selection);
  const target = path.dirname(cache);
  const current = fs.existsSync(indexPath) ? read(indexPath) : null;
  const owned = cacheTools.managed(target);
  const ready =
    owned &&
    current?.schema === 2 &&
    current.root === target &&
    old &&
    current.lockHash === hash(old) &&
    cacheTools.validLinks(app, target, old, current.shared);
  if (
    ready &&
    matches &&
    hash(current.sources) === hash(sources) &&
    hash(current.modules) === hash(modules)
  ) {
    checkTree(target, sdk, modules);
    if (!options.check) {
      writeTypes(app, target, modules);
      if (!options.noInstall) cacheTools.pruneLegacy(app);
    }
    return current;
  }
  if (options.check) return;
  if (options.noInstall)
    throw Error('Harmony dependencies are not installed. Retry without --no-install.');
  fs.mkdirSync(cache, { recursive: true });
  const releaseLock = acquireSyncLock(cache);
  let stage;
  try {
    if (ready) validateLock(old, old.selection);
    const changes = ready ? archiveChanges(old, selection, current, sources) : undefined;
    const install = options.install ?? npmInstall;
    stage = fs.mkdtempSync(path.join(cache, '.stage-'));
    copySafeRegistries(app, stage);
    let shared;
    if (changes) {
      lock = stageChanges(stage, sdk, modules, selection, old, changes, install, sources);
      shared = current.shared;
    } else {
      save(path.join(stage, 'package.json'), {
        name: 'expo-harmony-dependencies',
        private: true,
        version: '1.0.0',
        dependencies: selection.dependencies,
      });
      prepareArchives(stage, sdk, modules);
      if (!lock) {
        install(stage, false, offline);
        lock = { schema: 1, selection, npm: read(path.join(stage, 'package-lock.json')) };
        validateLock(lock, selection);
      } else save(path.join(stage, 'package-lock.json'), lock.npm);
      install(stage, true, offline);
      checkTree(stage, sdk, modules);
      linkPlugins(stage, sources, modules);
      // npm's hidden lock would become stale on the first incremental update.
      fs.rmSync(path.join(stage, 'node_modules/.package-lock.json'), { force: true });
      shared = cacheTools.share(app, stage, lock);
      cacheTools.mark(stage);
    }
    const index = {
      schema: 2,
      root: target,
      lockHash: hash(lock),
      sources,
      modules,
      shared,
      dependencies: selection.dependencies,
    };
    cacheTools.commit(stage, target, changes ?? [{}], () => {
      checkTree(target, sdk, modules);
      writeTypes(app, target, modules);
      if (!matches) save(lockPath, lock);
      try {
        save(indexPath, index);
      } catch (error) {
        if (!matches) {
          if (old) save(lockPath, old);
          else fs.unlinkSync(lockPath);
        }
        throw error;
      }
    });
    cacheTools.pruneLegacy(app);
    if (!matches)
      console.log(
        'Harmony companions synced to .expo/node_modules. Restart running Metro servers and rebuild the Harmony app after native dependency changes.'
      );
    return index;
  } finally {
    if (stage) fs.rmSync(stage, { recursive: true, force: true });
    releaseLock();
  }
}
module.exports = { entry, readCatalog, plan, sync, packageRoot, linkPlugins, writeTypes };

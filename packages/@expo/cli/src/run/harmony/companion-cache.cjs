// The runtime lives at .expo/node_modules. A normal Expo module change only
// replaces its own directory. All paths used for renames are local to the app.
const fs = require('node:fs');
const path = require('node:path');
const {scopeOf} = require('./sdk-names.cjs');
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const stat = (file) => fs.lstatSync(file, { throwIfNoEntry: false });
const marker = '.expo-rnoh-managed';
const owner = 'expo-harmony-dependencies\n';

function managed(root) {
  const dir = path.join(root, 'node_modules');
  if (!stat(dir)) return false;
  const file = path.join(dir, marker);
  if (!stat(dir).isDirectory() || !stat(file)?.isFile() || fs.readFileSync(file, 'utf8') !== owner)
    throw Error('Refusing to replace unmanaged Harmony dependencies: ' + dir);
  return true;
}
function mark(stage) {
  fs.writeFileSync(path.join(stage, 'node_modules', marker), owner, { flag: 'wx' });
}

// Only link complete, flat npm subgraphs. A matching version alone cannot
// establish that Node will resolve the same peers after crossing a symlink.
function shareable(app, lock) {
  const file = path.join(app, 'package-lock.json');
  if (!stat(file)?.isFile()) return [];
  const upstream = read(file).packages;
  if (!upstream) return [];
  const candidates = new Map();
  for (const [key, item] of Object.entries(lock.npm.packages)) {
    if (
      !/^node_modules\/(?:@[\w.-]+\/)?[\w-][\w.-]*$/.test(key) ||
      !item.integrity ||
      item.integrity !== upstream[key]?.integrity ||
      item.version !== upstream[key].version ||
      item.hasInstallScript ||
      item.bin ||
      item.peerDependencies ||
      item.optionalDependencies ||
      item.inBundle ||
      Object.hasOwn(lock.selection.dependencies, key.slice('node_modules/'.length))
    )
      continue;
    const dir = path.join(app, key);
    if (
      !stat(dir)?.isDirectory() ||
      stat(path.join(dir, 'node_modules')) ||
      !stat(path.join(dir, 'package.json'))?.isFile()
    )
      continue;
    const pkg = read(path.join(dir, 'package.json'));
    if (
      pkg.name !== key.slice('node_modules/'.length) ||
      pkg.version !== item.version ||
      pkg.peerDependencies ||
      pkg.optionalDependencies
    )
      continue;
    candidates.set(key, Object.keys(pkg.dependencies ?? {}));
  }
  // A dependency nested under a private package must keep resolving locally.
  for (const key of Object.keys(lock.npm.packages)) {
    const split = key.indexOf('/node_modules/');
    if (split > 0) candidates.delete(key.slice(0, split));
  }
  let size;
  do {
    size = candidates.size;
    for (const [key, deps] of candidates)
      if (deps.some((dep) => !candidates.has('node_modules/' + dep))) candidates.delete(key);
  } while (candidates.size !== size);
  return [...candidates.keys()].sort();
}

function share(app, stage, lock) {
  const links = [];
  for (const key of shareable(app, lock)) {
    const dest = path.join(stage, key);
    // Optional/platform-specific packages can be locked without being installed.
    if (!stat(dest)?.isDirectory() || stat(path.join(dest, 'node_modules'))) continue;
    const temp = dest + '.expo-link';
    try {
      fs.symlinkSync(path.join(app, key), temp, 'junction');
    } catch (error) {
      if (['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) continue;
      throw error;
    }
    fs.rmSync(dest, { recursive: true });
    fs.renameSync(temp, dest);
    links.push(key);
  }
  return links;
}
function validLinks(app, root, lock, links) {
  if (!links?.length) return true;
  const eligible = new Set(shareable(app, lock));
  return links.every((key) => {
    const link = path.join(root, key);
    return (
      eligible.has(key) &&
      stat(link)?.isSymbolicLink() &&
      fs.existsSync(link) &&
      fs.realpathSync(link) === fs.realpathSync(path.join(app, key))
    );
  });
}

// All replacements are prepared before the first rename. Keep the previous
// directories only until the new index and lock have been committed.
function commit(stage, root, changes, finish) {
  const undo = [];
  try {
    for (const { name, remove } of changes) {
      const relative = name ? path.join('node_modules', name) : 'node_modules';
      const dest = path.join(root, relative);
      if (
        name &&
        (!scopeOf(name) || !stat(path.dirname(dest))?.isDirectory())
      )
        throw Error('Invalid companion destination: ' + dest);
      if (stat(dest)) {
        if (!stat(dest).isDirectory()) throw Error('Unexpected link at ' + dest);
        const backup = path.join(stage, 'previous', relative);
        fs.mkdirSync(path.dirname(backup), { recursive: true });
        fs.renameSync(dest, backup);
        undo.push(() => fs.renameSync(backup, dest));
      }
      if (!remove) {
        const next = path.join(stage, relative);
        fs.renameSync(next, dest);
        undo.push(() => fs.renameSync(dest, next));
      }
    }
    return finish();
  } catch (error) {
    for (const restore of undo.reverse()) restore();
    throw error;
  }
}

// Only retire generated v1 trees after all existing native hosts stop
// referring to them. An old project, unknown folder or symlink is left alone.
function pruneLegacy(app) {
  const cache = path.join(app, '.expo', 'harmony');
  if (!stat(path.dirname(cache))?.isDirectory() || !stat(cache)?.isDirectory()) return;
  const folders = fs
    .readdirSync(cache, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^[a-f0-9]{64}$/.test(d.name));
  if (!folders.length) return;
  const references = [];
  for (const host of ['harmony', '.expo/harmony-host'])
    for (const sub of ['', 'entry'])
      for (const file of ['oh-package.json5', 'oh-package-lock.json5']) {
        const f = path.join(app, host, sub, file);
        if (fs.existsSync(f)) references.push(fs.readFileSync(f, 'utf8'));
      }
  for (const { name } of folders) {
    if (references.some((text) => text.includes(name))) continue;
    const dir = path.join(cache, name);
    if (
      !stat(path.join(dir, 'package.json'))?.isFile() ||
      !stat(path.join(dir, 'package-lock.json'))?.isFile() ||
      !stat(path.join(dir, 'node_modules'))?.isDirectory() ||
      fs
        .readdirSync(dir)
        .some(
          (f) => !['package.json', 'package-lock.json', 'node_modules', '.DS_Store'].includes(f)
        )
    )
      continue;
    try {
      const pkg = read(path.join(dir, 'package.json'));
      if (
        pkg.private === true &&
        pkg.name === 'expo-harmony-dependencies' &&
        pkg.dependencies?.['@react-native-oh/react-native-harmony']
      )
        fs.rmSync(dir, { recursive: true, force: true });
    } catch (error) {
      // A broken old cache must not invalidate a successful sync.
      console.warn('Could not clean up old Harmony cache ' + dir + ': ' + error.message);
    }
  }
}
module.exports = { managed, mark, share, validLinks, commit, pruneLegacy };

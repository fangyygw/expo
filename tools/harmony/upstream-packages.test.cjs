const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { installerVersions, registryAliases } = require('./bundled-versions.cjs');

const root = path.resolve(__dirname, '../..');
const read = (file) => JSON.parse(fs.readFileSync(path.resolve(root, file), 'utf8'));
const references = new Map();
for (const file of fs.globSync(['packages/*/package.json', 'packages/@expo/*/package.json'], {
  cwd: root,
})) {
  const pkg = read(file);
  if (!pkg.harmony?.alias && !pkg.harmony?.companion) references.set(pkg.name, path.dirname(file));
}

test('SDK 57 reference packages stay on disk without shadowing official dependencies', () => {
  assert.equal(references.size, 25);
  const globs = read('package.json').workspaces.packages.filter((s) => s.startsWith('packages/'));
  const workspace = fs.readFileSync(path.join(root, 'pnpm-workspace.yaml'), 'utf8');
  for (const glob of globs) assert.ok(workspace.includes(glob), glob);
  const active = JSON.parse(
    execFileSync('pnpm', ['-r', 'list', '--depth', '-1', '--json'], { cwd: root, encoding: 'utf8' })
  );
  const aliases = registryAliases();
  for (const [name, dir] of references) {
    assert.equal(name, dir.slice('packages/'.length));
    assert.ok(!active.some((item) => item.path === path.resolve(root, dir)), dir);
    assert.ok(!Object.hasOwn(aliases, name), name);
  }
  const activeDirs = new Set(active.map((item) => item.path));
  for (const key of Object.values(require('./companion/modules.json'))) {
    assert.ok(activeDirs.has(path.join(root, 'packages', key)), key);
  }
  for (const item of active) {
    const pkg = read(path.join(item.path, 'package.json'));
    for (const group of ['dependencies', 'devDependencies', 'optionalDependencies']) {
      for (const [name, range] of Object.entries(pkg[group] ?? {})) {
        if (references.has(name)) assert.doesNotMatch(range, /^(?:workspace|link|file|npm):/, name);
      }
    }
  }
});

test('the installer leaves official SDK runtime dependencies free of Harmony overrides', (t) => {
  const { configure } = require('../../packages/install-expo-modules/bin/harmony.cjs');
  const versions = installerVersions();
  assert.deepEqual(read('packages/install-expo-modules/bin/sdk-aliases.json'), versions);
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'expo-upstream-runtime-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const dependencies = {
    'react-native': '0.86.3',
    '@react-native-oh/react-native-harmony': '0.86.2',
    'expo-apple-authentication': '~57.0.2',
  };
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ dependencies }));
  const app = configure(dir);
  for (const key of [
    'expo-apple-authentication',
    'expo-server',
    'expo-font',
    'expo-modules-core',
    'expo-constants',
    '@expo/dom-webview',
  ]) {
    assert.match(app.dependencies[key], /^~?57\./, key);
    assert.ok(!Object.hasOwn(app.pnpm.overrides, key), key);
  }
  assert.match(app.dependencies.expo, /^npm:@expo-rnoh\/expo@/);
});

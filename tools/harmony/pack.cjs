// Offline assembly. This tool does not log in, upload packages or publish to a registry.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { resolve } = require('./modules.cjs');
const templates = require('./templates.cjs');
const { copyHostTemplates } = require('./host-template.cjs');
const root = path.resolve(__dirname, '../..');
const app = path.join(root, 'apps/expo-example');
const output = path.join(root, '.expo/harmony-release');
const scope = process.env.EXPO_HARMONY_NPM_SCOPE || '@expo-rnoh';
if (!/^@[a-z][a-z0-9-]*$/.test(scope)) throw new Error('Invalid npm scope');
const modules = resolve(app).filter((mod) =>
  path.dirname(mod.harPath).startsWith(path.join(root, 'packages') + path.sep)
);
const packages = new Map();
function add(dir, mod) {
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  if (manifest.private) throw new Error('Refusing to pack a private package ' + manifest.name);
  const upstream = manifest.harmony?.alias;
  const initializer = upstream === 'create-expo';
  if (
    !upstream ||
    (initializer
      ? manifest.name !== 'create-expo-rnoh'
      : !manifest.name.startsWith('@expo-rnoh/')) ||
    !/^\d+\.\d+\.\d+-oh\.[1-9]\d*$/.test(manifest.version)
  )
    throw new Error('Missing Harmony identity for ' + manifest.name);
  if (mod && (manifest.name !== mod.ohPackageName || manifest.version !== mod.ohPackageVersion))
    throw new Error('npm and HAR names or versions differ for ' + upstream);
  const name = initializer ? manifest.name : scope + '/' + manifest.name.split('/')[1];
  if ([...packages.values()].some((item) => item.name === name))
    throw new Error('Duplicate release name ' + name);
  packages.set(upstream, { dir, manifest, mod, name, upstream });
}
for (const mod of modules) add(path.dirname(path.dirname(mod.harPath)), mod);
for (const name of [
  'create-expo',
  'uri-scheme',
  'expo-auth-session',
  'expo-blob',
  'expo-status-bar',
  '@expo/cli',
  '@expo/config',
  '@expo/config-types',
  '@expo/metro-config',
  'babel-preset-expo',
  'expo-modules-autolinking',
  'jest-expo',
]) {
  if (!packages.has(name)) add(path.join(root, 'packages', name));
}
function sha(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}
function write(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}
function keep(file) {
  const name = path.basename(file);
  return (
    ![
      'node_modules',
      'oh_modules',
      '.deps',
      '.cxx',
      '.hvigor',
      '.idea',
      '.git',
      '.expo',
      '__mocks__',
      '__tests__',
      '__rsc_tests__',
      'e2e',
      'e2e-cli',
      'signing',
      'BuildProfile.ets',
      'local.properties',
      'oh-package-lock.json5',
      '.DS_Store',
      '.npmignore',
      '.gitignore',
      'pnpm-lock.yaml',
      '.npmrc',
    ].includes(name) &&
    !/\.(hap|p12|p7b|cer|jks|keystore|tgz|log|tsbuildinfo)$/.test(name) &&
    !file.includes('/harmony/library/build/') &&
    !file.endsWith('/harmony/library/build') &&
    !fs.lstatSync(file).isSymbolicLink()
  );
}
const alias = (entry) => 'npm:' + entry.name + '@' + entry.manifest.version;
function prepare(pkg) {
  const copy = JSON.parse(JSON.stringify(pkg.manifest));
  copy.name = pkg.name;
  // Templates are runnable apps. Preserve their build scripts and TypeScript tools.
  if (pkg.template) return copy;
  delete copy.devDependencies;
  delete copy.scripts;
  delete copy.files;
  delete copy.pnpm;
  for (const section of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
    const deps = copy[section] || {};
    for (const [name, range] of Object.entries(deps)) {
      const target = packages.get(name);
      if (target && section !== 'peerDependencies') deps[name] = alias(target);
      else if (target) deps[name] = target.manifest.version;
      else if (range.startsWith('workspace:')) {
        const spec = range.slice(10);
        deps[name] = ['~', '^'].includes(spec)
          ? spec +
            (target?.manifest.version ||
              require(path.join(root, 'packages', name, 'package.json')).version)
          : spec;
      }
    }
  }
  if (pkg.mod) {
    copy.dependencies ??= {};
    for (const ohName of Object.keys(pkg.mod.dependencies)) {
      const target = [...packages.values()].find((other) => other.mod?.ohPackageName === ohName);
      if (target) copy.dependencies[target.upstream] = alias(target);
    }
  }
  if (
    copy.peerDependencies?.['react-native-worklets'] &&
    !copy.peerDependencies['react-native-worklets'].includes('0.7.1')
  )
    copy.peerDependencies['react-native-worklets'] += ' || 0.7.1';
  if (copy.bin && typeof copy.bin === 'string')
    copy.bin = { [pkg.manifest.name.split('/').pop()]: copy.bin };
  return copy;
}
function pack(entry) {
  const { dir, manifest, mod, name } = entry;
  const stage = fs.mkdtempSync(path.join(output, 'stage-'));
  try {
    if (['create-expo', 'uri-scheme'].includes(entry.upstream)) {
      execFileSync('npm', ['run', 'build:prod'], {
        cwd: dir,
        stdio: 'inherit',
        env: { ...process.env, EXPO_HARMONY_NPM_SCOPE: scope },
      });
    }
    fs.cpSync(dir, stage, {
      recursive: true,
      filter: (file) => {
        const relative = path.relative(dir, file);
        if (
          ['create-expo', 'uri-scheme'].includes(entry.upstream) &&
          relative &&
          !['package.json', 'README.md', 'CHANGELOG.md', 'LICENSE', ...manifest.files].includes(
            relative.split(path.sep)[0]
          )
        )
          return false;
        if (['android', 'ios'].includes(relative) && entry.upstream !== 'jest-expo') return false;
        return keep(file);
      },
    });
    const meta = prepare(entry);
    if (JSON.stringify(meta).includes('workspace:'))
      throw new Error('Unresolved workspace dependency in ' + name);
    write(path.join(stage, 'package.json'), meta);
    if (!fs.existsSync(path.join(stage, 'LICENSE')))
      fs.copyFileSync(path.join(root, 'LICENSE'), path.join(stage, 'LICENSE'));
    let native;
    if (mod) {
      const configPath = path.join(stage, 'expo-module.config.json');
      const { harmony } = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      write(configPath, { platforms: ['harmony'], harmony });
      const archive = path.join(stage, 'harmony/library.har');
      const info = JSON.parse(
        execFileSync('tar', ['xOf', archive, 'package/oh-package.json5'], { encoding: 'utf8' })
      );
      if (
        info.name !== mod.ohPackageName ||
        info.version !== mod.ohPackageVersion ||
        info.metadata?.debug !== false
      )
        throw new Error('Invalid HAR ' + manifest.name);
      const target = 'ohpm/' + info.name.split('/').pop() + '-' + info.version + '.har';
      fs.copyFileSync(archive, path.join(output, target));
      native = { name: info.name, version: info.version, file: target, sha256: sha(archive) };
    }
    // Avoid packaging platform build caches even when a package has no .npmignore.
    const [result] = JSON.parse(
      execFileSync(
        'npm',
        [
          'pack',
          '--offline',
          '--ignore-scripts',
          '--json',
          '--pack-destination',
          path.join(output, 'npm'),
        ],
        { cwd: stage, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }
      )
    );
    const files = new Set(result.files.map((file) => file.path));
    if (mod)
      for (const file of [
        'harmony/library.har',
        'harmony/library/Index.ets',
        'harmony/library/oh-package.json5',
        'expo-module.config.json',
      ]) {
        if (!files.has(file)) throw new Error('Missing ' + file + ' in ' + name);
      }
    if (
      meta.main &&
      !(
        entry.template &&
        meta.main === 'expo-router/entry' &&
        meta.dependencies?.['expo-router'] &&
        files.has('app/_layout.tsx')
      ) &&
      !['', '.js', '.ts', '.tsx', '.jsx', '/index.js'].some((suffix) =>
        files.has(meta.main.replace(/^\.\//, '') + suffix)
      )
    )
      throw new Error('Missing entry ' + meta.main + ' for ' + name);
    if (
      [...files].some((file) =>
        /(^|\/)(signing|oh_modules|node_modules|\.deps|\.hvigor)\/|\.(p12|p7b|cer|hap)$/.test(file)
      )
    )
      throw new Error('Unexpected file in ' + name);
    console.log('Packed', name, result.entryCount);
    return {
      name,
      version: meta.version,
      alias: alias(entry),
      file: 'npm/' + result.filename,
      sha256: sha(path.join(output, 'npm', result.filename)),
      native,
    };
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}
for (const name of ['npm', 'ohpm']) fs.mkdirSync(path.join(output, name), { recursive: true });
const toolsDir = fs.mkdtempSync(path.join(root, '.expo/host-tools-'));
fs.mkdirSync(toolsDir, { recursive: true });
for (const file of [
  'prebuild.cjs',
  'build-hap.cjs',
  'host-options.cjs',
  'build-library.cjs',
  'modules.cjs',
  'rnoh-packages.cjs',
  'cli.cjs',
  'library/hvigor',
  'library/hvigorfile.ts',
  'library/AppScope',
  'library/build-profile.json5',
]) {
  fs.cpSync(path.join(__dirname, file), path.join(toolsDir, file), { recursive: true });
}
copyHostTemplates(toolsDir);
write(path.join(toolsDir, 'package.json'), {
  name: '@expo-rnoh/harmony-tools',
  version: '57.0.0-oh.1',
  harmony: { alias: 'harmony-tools' },
  publishConfig: { access: 'public' },
  license: 'MIT',
  description: 'Standalone Expo SDK 57 HarmonyOS host builder',
  bin: { 'expo-rnoh': 'cli.cjs' },
  dependencies: {
    '@expo/cli': '*',
    '@expo/config': '*',
    'expo-modules-autolinking': '*',
    json5: '^2.2.3',
  },
  peerDependencies: { expo: '^57.0.0', '@react-native-oh/react-native-harmony': '0.86.2' },
});
add(toolsDir);
const templateStage = fs.mkdtempSync(path.join(root, '.expo/app-templates-'));
for (const name of templates.names) {
  const dir = path.join(templateStage, name);
  const manifest = templates.prepareTemplatePackage(dir, name, scope);
  const upstream = manifest.harmony.alias;
  if (packages.has(upstream)) throw new Error('Duplicate app template ' + upstream);
  packages.set(upstream, { dir, manifest, upstream, name: manifest.name, template: true });
}
const report =
  process.argv.length > 2
    ? JSON.parse(fs.readFileSync(path.join(output, 'manifest.json'), 'utf8'))
    : {};
for (const name of process.argv.slice(2)) {
  if (!packages.has(name)) throw new Error('Unknown package ' + name);
}
if (Object.entries(report).some(([key, item]) => packages.get(key)?.name !== item.name))
  throw new Error('Regenerate the full release after a package name or scope change');
const selected = new Set(process.argv.slice(2));
// The published CLI and host snapshots must be rebuilt with the same template files.
const family = [
  'create-expo',
  'uri-scheme',
  'harmony-tools',
  ...templates.names.map((name) => 'expo-template-' + name),
];
if (family.some((name) => selected.has(name))) for (const name of family) selected.add(name);
for (const [name, pkg] of packages) {
  if (selected.size && !selected.has(name)) continue;
  report[name] = pack(pkg);
}
fs.rmSync(toolsDir, { recursive: true, force: true });
fs.rmSync(templateStage, { recursive: true, force: true });

write(path.join(output, 'manifest.json'), report);
write(
  path.join(output, 'aliases.json'),
  Object.fromEntries(Object.entries(report).map(([key, v]) => [key, v.alias]))
);
for (const file of ['create-expo.cjs', 'create-example.cjs']) {
  fs.copyFileSync(path.join(__dirname, file), path.join(output, file));
}
fs.copyFileSync(path.join(__dirname, 'DISTRIBUTION.md'), path.join(output, 'README.md'));
for (const doc of [
  'ANDROID.md',
  'DEVICE.md',
  'BACKGROUND.md',
  'UPDATES.md',
  'CREATE_EXPO.md',
  'URI_SCHEME.md',
]) {
  const text = fs.readFileSync(path.join(__dirname, doc), 'utf8');
  fs.writeFileSync(
    path.join(output, doc),
    text.replace('../../apps/expo-example/PUBLIC_API.md', 'PUBLIC_API.md')
  );
}
// Ship the test index separately from the packages. Never include the example host.
const index = fs.readFileSync(path.join(app, 'PUBLIC_API.md'), 'utf8');
const cases = {};
for (const dir of fs.readdirSync(path.join(app, 'src'))) {
  const file = path.join(app, 'src', dir, 'api.config.json');
  if (fs.existsSync(file)) cases[dir] = JSON.parse(fs.readFileSync(file, 'utf8')).cases;
}
write(path.join(output, 'api-cases.json'), cases);
fs.writeFileSync(
  path.join(output, 'PUBLIC_API.md'),
  index
    .replace(/\[([^\]]+)\]\(\.\/[^)]+\)/g, '$1')
    .replace(
      '## 分包索引',
      '完整条目和编号见 [api-cases.json](api-cases.json)。测试应用及验收源码在 SDK 工作区中。\n\n## 分包索引'
    )
);
console.log('Verified npm packages', packages.size, 'native HARs', modules.length);

// Offline assembly. This tool does not log in, upload packages or publish to a registry.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { resolve } = require('../../packages/@expo/cli/src/run/harmony/modules.cjs');
const companions = require('./companion/modules.json');
const templates = require('./templates.cjs');
const {
  npmScope,
  syncBundledVersions,
  releaseName,
  registryAliases,
  installerVersions,
} = require('./bundled-versions.cjs');
const root = path.resolve(__dirname, '../..');
const app = path.join(root, 'apps/expo-example');
const supportOnly = process.argv[2] === '--support-only';
if (supportOnly && (process.argv.length !== 4 || fs.existsSync(process.argv[3])))
  throw new Error('Use --support-only <new output directory>');
const output = supportOnly
  ? path.resolve(process.argv[3])
  : path.join(root, '.expo/harmony-release');
const scope = process.env.EXPO_HARMONY_NPM_SCOPE || npmScope;
if (!/^@[a-z0-9][a-z0-9._-]*$/.test(scope)) throw new Error('Invalid npm scope');
const bundledVersions = syncBundledVersions();
// Companion sources share the SDK tree but have their own archive builder.
const modules = supportOnly
  ? []
  : resolve(app).filter(
      (mod) =>
        !Object.hasOwn(companions, mod.packageName) &&
        path.dirname(mod.harPath).startsWith(path.join(root, 'packages') + path.sep)
    );
const packages = new Map();
function add(dir, mod) {
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  if (manifest.private) throw new Error('Refusing to pack a private package ' + manifest.name);
  const upstream = manifest.harmony?.alias;
  if (
    !upstream ||
    manifest.name !== releaseName(upstream) ||
    !/^\d+\.\d+\.\d+-oh\.[1-9]\d*$/.test(manifest.version)
  )
    throw new Error('Missing Harmony identity for ' + manifest.name);
  if (mod && (manifest.name !== mod.ohPackageName || manifest.version !== mod.ohPackageVersion))
    throw new Error('npm and HAR names or versions differ for ' + upstream);
  const name = releaseName(upstream, scope);
  if ([...packages.values()].some((item) => item.name === name))
    throw new Error('Duplicate release name ' + name);
  packages.set(upstream, { dir, manifest, mod, name, upstream });
}
for (const mod of modules) add(path.dirname(path.dirname(mod.harPath)), mod);
// Non-native SDK packages opt in through their explicit upstream alias.
// Native modules must have been discovered and validated above.
for (const parent of ['packages', 'packages/@expo']) {
  for (const folder of fs.readdirSync(path.join(root, parent)).sort()) {
    const dir = path.join(root, parent, folder);
    const file = path.join(dir, 'package.json');
    if (!fs.existsSync(file)) continue;
    const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
    const key = manifest.harmony?.alias;
    if (!key) continue;
    if (packages.has(key)) {
      if (packages.get(key).dir !== dir) throw new Error('Duplicate SDK alias ' + key);
      continue;
    }
    if (
      fs.existsSync(path.join(dir, 'harmony/library/oh-package.json5')) &&
      key !== 'expo-module-template' &&
      !(supportOnly && key === 'expo')
    )
      throw new Error('Missing HAR in the example dependency graph: ' + key);
    add(dir);
  }
}
const standaloneTools = new Set([
  'install-expo-modules',
  'expo-doctor',
  'expo-env-info',
  'create-expo-nightly',
]);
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
  if (standaloneTools.has(pkg.upstream)) {
    const executable = pkg.upstream === 'create-expo-nightly' ? 'harmony.cjs' : 'bin/harmony.cjs';
    copy.main = executable;
    copy.bin = { [pkg.upstream === 'create-expo-nightly' ? pkg.name : pkg.upstream]: executable };
    copy.dependencies = {};
  }
  if (pkg.upstream === 'expo-doctor') copy.dependencies['expo-env-info'] = '*';
  if (pkg.upstream === 'expo-test-runner') copy.dependencies['expo-modules-test-core'] = '*';
  if (pkg.upstream === 'submit-expo-feedback') {
    copy.dependencies = Object.fromEntries(
      Object.entries(copy.devDependencies).filter(
        ([key]) =>
          !key.startsWith('@types/') && !['@vercel/ncc', 'expo-module-scripts'].includes(key)
      )
    );
    delete copy.types;
  }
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
function packDirectory(stage, destination) {
  const packEnv = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => key.toLowerCase() !== 'npm_config_dry_run')
  );
  const [result] = JSON.parse(
    execFileSync(
      'npm',
      ['pack', '--offline', '--ignore-scripts', '--json', '--pack-destination', destination],
      { cwd: stage, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, env: packEnv }
    )
  );
  return result;
}
function pack(entry) {
  const { dir, manifest, mod, name } = entry;
  const stage = fs.mkdtempSync(path.join(output, 'stage-'));
  try {
    if (entry.upstream === '@expo/cli') {
      execFileSync('npm', ['run', 'build:harmony'], { cwd: dir, stdio: 'inherit' });
    }
    if (['create-expo', 'create-expo-module', 'uri-scheme'].includes(entry.upstream)) {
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
          entry.upstream === 'create-expo' &&
          templates.names.some(
            (id) => relative === path.join('build', 'harmony', 'apps', id + '.tgz')
          )
        )
          return fs.lstatSync(file).isFile();
        if (
          relative &&
          standaloneTools.has(entry.upstream) &&
          ![
            'bin',
            'bin/harmony.cjs',
            'harmony.cjs',
            'package.json',
            'README.md',
            'LICENSE',
          ].includes(relative)
        )
          return false;
        if (
          ['create-expo', 'create-expo-module', 'uri-scheme'].includes(entry.upstream) &&
          relative &&
          !['package.json', 'README.md', 'CHANGELOG.md', 'LICENSE', ...manifest.files].includes(
            relative.split(path.sep)[0]
          )
        )
          return false;
        const parts = relative.split(path.sep);
        if (
          ['android', 'ios'].includes(parts[0]) &&
          parts.some((part) =>
            [
              'build',
              '.build',
              '.gradle',
              'Pods',
              'DerivedData',
              'xcuserdata',
              'Podfile.lock',
              '.xcode.env.local',
              'local-maven-repo',
            ].includes(part)
          )
        )
          return false;
        return keep(file);
      },
    });
    if (entry.upstream === 'install-expo-modules') {
      fs.copyFileSync(
        path.join(root, 'template-files/harmony-app/metro.config.js'),
        path.join(stage, 'bin/metro.config.js')
      );
      write(path.join(stage, 'bin/sdk-aliases.json'), installerVersions(scope));
    }
    if (entry.upstream === 'submit-expo-feedback') {
      const ts = require('typescript');
      fs.mkdirSync(path.join(stage, 'build'), { recursive: true });
      for (const file of ['index', 'types', 'cli']) {
        const source = fs.readFileSync(path.join(dir, 'src', file + '.ts'), 'utf8');
        const { outputText } = ts.transpileModule(source, {
          compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
            esModuleInterop: true,
          },
        });
        fs.writeFileSync(path.join(stage, 'build', file + '.js'), outputText);
      }
    }
    if (entry.upstream === 'expo') {
      templates.writePrebuildTemplate(stage, scope);
      const versions = { ...bundledVersions, ...registryAliases(scope, true) };
      write(path.join(stage, 'bundledNativeModules.json'), versions);
    }
    const meta = prepare(entry);
    if (JSON.stringify(meta).includes('workspace:'))
      throw new Error('Unresolved workspace dependency in ' + name);
    write(path.join(stage, 'package.json'), meta);
    if (!fs.existsSync(path.join(stage, 'LICENSE')))
      fs.copyFileSync(path.join(root, 'LICENSE'), path.join(stage, 'LICENSE'));
    let native;
    if (mod) {
      // Preserve the original platform list and the Android and Apple registration metadata.
      const config = JSON.parse(
        fs.readFileSync(path.join(stage, 'expo-module.config.json'), 'utf8')
      );
      if (!config.platforms.includes('harmony') || !config.harmony)
        throw new Error('Missing Harmony registration in ' + name);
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
    const result = packDirectory(stage, path.join(output, 'npm'));
    if (entry.upstream === 'create-expo' || entry.upstream === 'create-expo-module') {
      // Keep the existing CLI download directory, using the exact npm archives.
      const cliDir = path.join(output, 'cli');
      fs.mkdirSync(cliDir, { recursive: true });
      fs.copyFileSync(
        path.join(output, 'npm', result.filename),
        path.join(cliDir, result.filename)
      );
      const manifestFile =
        entry.upstream === 'create-expo' ? 'manifest.json' : 'module-manifest.json';
      write(path.join(cliDir, manifestFile), {
        name: result.name,
        version: result.version,
        file: 'cli/' + result.filename,
        sha256: sha(path.join(cliDir, result.filename)),
      });
    }
    const files = new Set(result.files.map((file) => file.path));
    if (entry.upstream === 'create-expo') {
      for (const id of templates.names)
        if (!files.has('build/harmony/apps/' + id + '.tgz'))
          throw Error('Missing bundled app template: ' + id);
    }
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
if (supportOnly) {
  // Expo and its runtime toolchain are assembled from verified upstream
  // releases by companion/build.cjs. Never repack those or publish templates.
  const runtime = require('./companion/pack.cjs').inventory();
  const support = {};
  for (const [key, entry] of packages) {
    if (!runtime.has(key)) support[key] = pack(entry);
  }
  write(path.join(output, 'manifest.json'), support);
  process.exit(0);
}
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
  'expo',
  '@expo/cli',
  'expo-doctor',
  'install-expo-modules',
  'create-expo',
  'create-expo-module',
  'expo-module-template',
  'uri-scheme',
  ...templates.names.map((name) => 'expo-template-' + name),
];
if (family.some((name) => selected.has(name))) for (const name of family) selected.add(name);
for (const [name, pkg] of packages) {
  if (selected.size && !selected.has(name)) continue;
  report[name] = pack(pkg);
}
fs.rmSync(templateStage, { recursive: true, force: true });

write(path.join(output, 'manifest.json'), report);
write(
  path.join(output, 'aliases.json'),
  Object.fromEntries(Object.entries(report).map(([key, v]) => [key, v.alias]))
);
for (const file of ['create-expo.cjs', 'create-example.cjs']) {
  fs.copyFileSync(path.join(__dirname, file), path.join(output, file));
}
fs.copyFileSync(path.join(__dirname, 'docs/DISTRIBUTION.md'), path.join(output, 'README.md'));
for (const doc of [
  'ANDROID.md',
  'PARITY.md',
  'DEVICE.md',
  'BACKGROUND.md',
  'UPDATES.md',
  'CREATE_EXPO.md',
  'URI_SCHEME.md',
]) {
  const text = fs.readFileSync(path.join(__dirname, 'docs', doc), 'utf8');
  fs.writeFileSync(
    path.join(output, doc),
    doc === 'PARITY.md'
      ? text.replace(/\[([^\]]+)\]\((?:\.\.\/){2,3}([^)]+)\)/g, '$1')
      : text.replace(/(?:\.\.\/){2,3}apps\/expo-example\/PUBLIC_API\.md/g, 'PUBLIC_API.md')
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

// Build both the published app templates and the CLI snapshot from the same sources.
// Generated metadata stays outside templates/ so upstream package discovery is unchanged.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const root = path.resolve(__dirname, '../..');
const source = path.join(root, 'templates');
const shared = path.join(root, 'template-files/harmony-app');
const presets = require('../../template-files/harmony-app/sdk.json');
const names = ['default', 'tabs', 'blank', 'blank-typescript', 'bare-minimum'];

function registryAliases(scope) {
  const aliases = { 'harmony-tools': 'npm:' + scope + '/harmony-tools@57.0.0-oh.1' };
  for (const folder of ['packages', 'packages/@expo']) {
    for (const dir of fs.readdirSync(path.join(root, folder)).sort()) {
      const file = path.join(root, folder, dir, 'package.json');
      if (!fs.existsSync(file)) continue;
      const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
      const key = pkg.harmony?.alias;
      if (key && key !== 'create-expo' && pkg.name.startsWith('@expo-rnoh/') && !pkg.private)
        aliases[key] = 'npm:' + scope + '/' + pkg.name.split('/')[1] + '@' + pkg.version;
    }
  }
  return aliases;
}

function write(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}
function copyApp(name, dest, scope, aliases) {
  const example = name === 'battery';
  if (!example && !names.includes(name)) throw new Error('Unknown template ' + name);
  const upstream = 'expo-template-' + (example ? 'blank' : name);
  const dir = path.join(source, upstream);
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  const config = JSON.parse(fs.readFileSync(path.join(dir, 'app.json'), 'utf8')).expo;
  const app = path.join(dir, example ? 'harmony-examples/battery' : 'harmony-app');
  if (
    pkg.name !== '@expo-rnoh/' + upstream ||
    pkg.harmony?.alias !== upstream ||
    !/^57\.\d+\.\d+-oh\.[1-9]\d*$/.test(pkg.version)
  ) {
    throw new Error('Invalid SDK 57 HarmonyOS template identity in ' + dir);
  }
  const router = pkg.main === 'expo-router/entry';
  const typed = fs.existsSync(path.join(dir, 'tsconfig.json'));
  const scripts = { ...presets.scripts };
  const dependencies = { ...presets.dependencies, ...(router ? presets.navigation : {}) };
  for (const key of [
    ...presets.base,
    ...(router ? presets.router : []),
    ...(example ? ['expo-battery'] : []),
  ]) {
    if (!aliases[key]) throw new Error('Missing Harmony dependency ' + key);
    dependencies[key] = aliases[key];
  }
  // Battery is an embedded example, not a sixth published template.
  const alias = example ? 'expo-example-battery' : pkg.harmony.alias;
  const packageName = example ? '@expo-rnoh/expo-example-battery' : pkg.name;
  const info = {
    name: scope === '@expo-rnoh' ? packageName : packageName.replace(/^@expo-rnoh\//, scope + '/'),
    version: pkg.version,
    description: 'Expo SDK 57 HarmonyOS ' + name + ' application template',
    license: pkg.license,
    main: pkg.main,
    packageManager: presets.packageManager,
    harmony: { alias },
    publishConfig: { access: 'public' },
    scripts,
    dependencies,
    pnpm: {
      overrides: {
        react: dependencies.react,
        'react-native': dependencies['react-native'],
        ...aliases,
      },
    },
  };
  fs.mkdirSync(dest, { recursive: true });
  fs.cpSync(app, dest, {
    recursive: true,
    filter: (file) => {
      const base = path.basename(file);
      if (['.DS_Store', 'node_modules', '.expo', 'build', 'signing'].includes(base)) return false;
      if (
        fs.lstatSync(file).isSymbolicLink() ||
        (!fs.statSync(file).isDirectory() && !/\.(jsx?|tsx?|json|png|jpg|svg)$/.test(base))
      )
        throw new Error('Unexpected template source ' + file);
      return true;
    },
  });
  if (typed) {
    scripts.typecheck = 'tsc --noEmit';
    info.devDependencies = presets.typescript;
    write(path.join(dest, 'tsconfig.json'), {
      extends: 'expo/tsconfig.base',
      compilerOptions: { strict: true, resolveJsonModule: true },
      exclude: ['node_modules', 'harmony', '.expo'],
    });
  }
  if (!fs.existsSync(path.join(dest, router ? 'app/_layout.tsx' : info.main)))
    throw new Error('Missing Harmony entry for ' + name);
  for (const file of ['metro.config.js', 'README.md'])
    fs.copyFileSync(path.join(shared, file), path.join(dest, file));
  const ignores = [
    path.join(root, 'packages/create-expo/template/gitignore'),
    path.join(shared, 'gitignore'),
  ];
  fs.writeFileSync(
    path.join(dest, 'gitignore'),
    ignores.map((file) => fs.readFileSync(file, 'utf8')).join('\n')
  );
  const appConfig = {
    expo: {
      name: config.name,
      slug: alias,
      version: config.version || '1.0.0',
      platforms: ['harmony'],
      experiments: { outOfTreePlatforms: true },
      scheme: 'helloworld',
      harmony: { bundleName: 'com.example.helloworld', versionCode: 1 },
    },
  };
  write(path.join(dest, 'app.json'), appConfig);
  return { info, appConfig };
}

function prepareAssets(out, scope = '@expo-rnoh') {
  if (!/^@[a-z][a-z0-9-]*$/.test(scope)) throw new Error('Invalid Harmony npm scope');
  const aliases = registryAliases(scope);
  fs.mkdirSync(out, { recursive: true });
  write(path.join(out, 'aliases.json'), aliases);
  write(path.join(out, 'dev-client.json'), presets.devClient);
  require('./host-template.cjs').copyHostTemplates(out);
  for (const name of [...names, 'battery']) {
    const folder = path.join(out, 'apps', name);
    const { info } = copyApp(name, folder, scope, aliases);
    // Never introduce nested package roots into the CLI source or its build directory.
    write(path.join(folder, 'template.json'), info);
  }
}
function prepareTemplatePackage(dest, name, scope) {
  const { info, appConfig } = copyApp(name, dest, scope, registryAliases(scope));
  write(path.join(dest, 'package.json'), info);
  if (name === 'bare-minimum')
    require('./host-template.cjs').prepareHostSkeleton(path.join(dest, 'harmony'), appConfig.expo);
  return info;
}
// Source directories also contain the original iOS/Android starter files.
// Give the release task only the Harmony payload, with the source identity.
async function withTemplateForPublish(packageName, version, publish) {
  const name = packageName.replace(/^@expo-rnoh\/expo-template-/, '');
  if (!names.includes(name)) throw new Error('Unknown Harmony template ' + packageName);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-rnoh-publish-'));
  try {
    const pkg = prepareTemplatePackage(dir, name, '@expo-rnoh');
    if (pkg.name !== packageName || pkg.version !== version) {
      throw new Error('Template identity differs from release request for ' + packageName);
    }
    return await publish(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
module.exports = { names, prepareAssets, prepareTemplatePackage, withTemplateForPublish };

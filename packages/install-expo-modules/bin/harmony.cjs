#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

function configure(project, sdk) {
  const file = path.resolve(project, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
  const deps = pkg.dependencies;
  if (!deps?.['react-native'] || !deps['@react-native-oh/react-native-harmony'])
    throw new Error(
      'Expected an RNOH project with react-native and @react-native-oh/react-native-harmony'
    );
  const release = sdk ? path.resolve(sdk) : null;
  const aliases = release
    ? require(path.join(release, 'manifest.json'))
    : require(
        fs.existsSync(path.join(__dirname, 'sdk-aliases.json'))
          ? './sdk-aliases.json'
          : path.resolve(__dirname, '../../../.expo/harmony-release/aliases.json')
      );
  const spec = (key) => {
    if (!aliases[key]) throw new Error('Missing SDK package ' + key);
    if (!release) return aliases[key];
    const entry = aliases[key],
      archive = path.resolve(release, entry.file);
    if (
      !archive.startsWith(release + path.sep) ||
      require('node:crypto').createHash('sha256').update(fs.readFileSync(archive)).digest('hex') !==
        entry.sha256
    )
      throw new Error('Invalid SDK archive ' + key);
    return 'file:' + path.relative(path.dirname(file), archive);
  };
  pkg.pnpm ??= {};
  pkg.pnpm.overrides ??= {};
  pkg.scripts ??= {};
  // Migrate only entries emitted by older Harmony templates. Leave unrelated
  // packages and hand-written build commands in the host application alone.
  if (aliases['@expo/cli'] && !aliases['harmony-tools']) {
    for (const section of [deps, pkg.devDependencies, pkg.pnpm.overrides]) {
      if (!section) continue;
      const builder = section['harmony-tools'];
      if (
        /^npm:@expo-rnoh\/harmony-tools@|^file:.*expo-rnoh-harmony-tools-[^/]+\.tgz$/.test(builder)
      ) {
        delete section['harmony-tools'];
      }
    }
    const build = pkg.scripts['build:harmony'];
    if (build === 'expo-rnoh build' || build === 'expo-rnoh build --dev-client') {
      pkg.scripts['build:harmony'] = build.replace('expo-rnoh build', 'expo build:harmony');
    }
  }
  for (const key of Object.keys(aliases)) {
    const value = spec(key);
    if (
      key in deps ||
      [
        'expo',
        'expo-modules-core',
        'expo-constants',
        '@expo/dom-webview',
        'expo-font',
        'expo-server',
        '@expo/cli',
        '@expo/config',
        '@expo/metro-config',
        'expo-modules-autolinking',
        'babel-preset-expo',
      ].includes(key)
    )
      deps[key] = value;
    if (release || value.startsWith('npm:')) pkg.pnpm.overrides[key] = value;
  }
  pkg.scripts['prebuild:harmony'] ??= 'expo prebuild --platform harmony';
  pkg.scripts['build:harmony'] ??= 'expo build:harmony';
  pkg.scripts.harmony ??= 'expo run:harmony';
  return pkg;
}
function main(args) {
  if (args.includes('--help'))
    return console.log(
      'install-expo-modules --harmony [--sdk-dir <directory>] [--dry-run] [--no-install]'
    );
  const idx = args.indexOf('--sdk-dir');
  if (idx !== -1 && (!args[idx + 1] || args[idx + 1].startsWith('--')))
    throw new Error('Expected --sdk-dir <directory>');
  const pkg = configure(
    process.cwd(),
    idx === -1 ? process.env.EXPO_HARMONY_SDK_DIR : args[idx + 1]
  );
  if (args.includes('--dry-run')) return console.log(JSON.stringify(pkg, null, 2));
  if (fs.lstatSync('package.json').isSymbolicLink())
    throw new Error('Refusing to replace a linked manifest');
  const data = JSON.stringify(pkg, null, 2) + '\n';
  if (data !== fs.readFileSync('package.json', 'utf8')) {
    if (!fs.existsSync('package.json.before-expo-harmony'))
      fs.copyFileSync(
        'package.json',
        'package.json.before-expo-harmony',
        fs.constants.COPYFILE_EXCL
      );
    fs.writeFileSync('package.json', data);
  }
  if (
    !fs.readdirSync('.').some((file) => /^metro[.]config[.](?:[cm]?js|ts)$/.test(file)) &&
    !pkg.metro
  ) {
    const template = path.join(__dirname, 'metro.config.js');
    fs.copyFileSync(
      fs.existsSync(template)
        ? template
        : path.resolve(__dirname, '../../../template-files/harmony-app/metro.config.js'),
      'metro.config.js',
      fs.constants.COPYFILE_EXCL
    );
  }
  if (!args.includes('--no-install'))
    execFileSync('pnpm', ['install', '--ignore-scripts'], { stdio: 'inherit' });
  console.log(
    'Configured Expo for RNOH. Set expo.harmony.bundleName in app.json before running expo build:harmony --prepare-only.'
  );
}
module.exports = { main, configure };
if (require.main === module) main(process.argv.slice(2));

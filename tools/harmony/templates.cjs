// Build both the published app templates and the CLI snapshot from the same sources.
// Generated metadata stays outside templates/ so upstream package discovery is unchanged.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const source = path.join(root, 'templates');
const shared = path.join(root, 'template-files/harmony-app');
const presets = require('../../template-files/harmony-app/sdk.json');
const names = ['default', 'tabs', 'blank', 'blank-typescript', 'bare-minimum'];

const { registryAliases } = require('./bundled-versions.cjs');

function write(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}

// Only bare-minimum ships native projects. Managed apps get the same sources from expo/template.tgz.
function copyMobileProjects(dir, dest) {
  for (const platform of ['android', 'ios']) {
    fs.cpSync(path.join(dir, platform), path.join(dest, platform), {
      recursive: true,
      filter(file) {
        const name = path.basename(file);
        return (
          !fs.lstatSync(file).isSymbolicLink() &&
          ![
            'node_modules',
            'build',
            '.build',
            '.gradle',
            '.cxx',
            '.idea',
            'Pods',
            'DerivedData',
            'xcuserdata',
            '.DS_Store',
            'local.properties',
            'Podfile.lock',
            '.xcode.env.local',
            'HelloWorld.xcworkspace',
          ].includes(name) &&
          !/\.(keystore|jks|key|pem|p12|p8|mobileprovision|apk|aab|ipa|log)$/.test(name)
        );
      },
    });
  }
  // Keep the SDK 57 Gradle project while using Android's local debug signing defaults.
  const gradle = path.join(dest, 'android/app/build.gradle');
  const source = fs.readFileSync(gradle, 'utf8');
  fs.writeFileSync(
    gradle,
    source.replace(
      "storeFile file('debug.keystore')",
      "if (file('debug.keystore').exists()) storeFile file('debug.keystore')"
    )
  );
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
    description: 'Expo SDK 57 ' + name + ' template for Android, iOS and HarmonyOS',
    license: pkg.license,
    main: pkg.main,
    packageManager: presets.packageManager,
    harmony: { alias },
    publishConfig: { ...pkg.publishConfig, access: 'public' },
    scripts,
    dependencies,
    devDependencies: {
      'expo-doctor': aliases['expo-doctor'],
      ...(typed ? presets.typescript : {}),
    },
    pnpm: {
      overrides: {
        react: dependencies.react,
        'react-native': dependencies['react-native'],
        ...aliases,
      },
    },
  };
  fs.mkdirSync(dest, { recursive: true });
  if (name === 'bare-minimum') copyMobileProjects(dir, dest);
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
    write(path.join(dest, 'tsconfig.json'), {
      extends: 'expo/tsconfig.base',
      compilerOptions: { strict: true, resolveJsonModule: true },
      // Hvigor resolves its own TypeScript plugins inside each native project.
      exclude: [
        'node_modules',
        'harmony',
        'modules/*/harmony',
        '**/harmony/**/hvigorfile.ts',
        '.expo',
      ],
    });
  }
  if (!fs.existsSync(path.join(dest, router ? 'app/_layout.tsx' : info.main)))
    throw new Error('Missing Harmony entry for ' + name);
  for (const file of ['metro.config.js', 'README.md'])
    fs.copyFileSync(path.join(shared, file), path.join(dest, file));
  fs.copyFileSync(path.join(shared, 'pnpmfile.cjs'), path.join(dest, '.pnpmfile.cjs'));
  const ignores = [
    path.join(root, 'packages/create-expo/template/gitignore'),
    path.join(shared, 'gitignore'),
  ];
  fs.writeFileSync(
    path.join(dest, 'gitignore'),
    ignores.map((file) => fs.readFileSync(file, 'utf8')).join('\n')
  );
  const preservedPlugins = Array.isArray(config.plugins)
    ? config.plugins.filter((entry) => {
        const pluginName = Array.isArray(entry) ? entry[0] : entry;
        return typeof pluginName === 'string' && Object.hasOwn(dependencies, pluginName);
      })
    : [];
  const webConfig = config.web ? { ...config.web } : undefined;
  if (webConfig?.favicon && !fs.existsSync(path.join(dest, webConfig.favicon))) {
    delete webConfig.favicon;
  }
  const appConfig = {
    expo: {
      name: config.name,
      slug: alias,
      version: config.version || '1.0.0',
      ...(config.orientation ? { orientation: config.orientation } : {}),
      ...(config.userInterfaceStyle ? { userInterfaceStyle: config.userInterfaceStyle } : {}),
      platforms: ['android', 'ios', 'web', 'harmony'],
      android: { package: 'com.helloworld' },
      ios: { bundleIdentifier: 'org.name.HelloWorld' },
      ...(webConfig && Object.keys(webConfig).length > 0 ? { web: webConfig } : {}),
      ...(preservedPlugins.length > 0 ? { plugins: preservedPlugins } : {}),
      ...(config.experiments ? { experiments: { ...config.experiments } } : {}),
      scheme: config.scheme || 'helloworld',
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
  require('../../packages/@expo/cli/src/run/harmony/host-template.cjs').copyHostTemplates(out);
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
    require('../../packages/@expo/cli/src/run/harmony/host-template.cjs').prepareHostSkeleton(
      path.join(dest, 'harmony'),
      appConfig.expo
    );
  return info;
}
// Share the same three-platform template between the npm release and the initializer.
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

function writePrebuildTemplate(dest, scope = '@expo-rnoh') {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-rnoh-prebuild-'));
  try {
    const stage = path.join(tmp, 'bare');
    prepareTemplatePackage(stage, 'bare-minimum', scope);
    // `pnpm publish --dry-run` sets npm_config_dry_run=true in the child env,
    // which would prevent `npm pack` from writing the tarball to disk.
    const packEnv = Object.fromEntries(
      Object.entries(process.env).filter(([key]) => key.toLowerCase() !== 'npm_config_dry_run')
    );
    const [packed] = Object.values(
      JSON.parse(
        execFileSync(
          'npm',
          ['pack', '--offline', '--ignore-scripts', '--json', '--pack-destination', tmp],
          { cwd: stage, encoding: 'utf8', env: packEnv }
        )
      )
    );
    fs.copyFileSync(path.join(tmp, packed.filename), path.join(dest, 'template.tgz'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

module.exports = {
  names,
  prepareAssets,
  prepareTemplatePackage,
  withTemplateForPublish,
  writePrebuildTemplate,
};
if (require.main === module) writePrebuildTemplate(path.join(root, 'packages/expo'));

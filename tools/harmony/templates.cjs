// New apps consume upstream snapshots. The separate legacy renderer is still
// used by the original offline SDK and the standalone module example.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const source = path.join(root, 'templates');
const shared = path.join(root, 'template-files/harmony-app');
const presets = require('../../template-files/harmony-app/sdk.json');
const names = ['default', 'tabs', 'blank', 'blank-typescript', 'bare-minimum'];

const { registryAliases, companionVersions, npmScope, releaseName } = require('./bundled-versions.cjs');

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
const TOP_LEVEL_IGNORED = new Set([
  '.DS_Store',
  '.npmignore',
  '.vscode',
  '_vscode',
  '.cursor',
  'node_modules',
  '.expo',
  'build',
  'signing',
  'package.json',
  'app.json',
  'tsconfig.json',
  'gitignore',
  'metro.config.js',
  'README.md',
  'harmony-app',
  'harmony-examples',
  'harmony',
  'android',
  'ios',
]);
const ALLOWED_TEMPLATE_FILE =
  /^(?:\.gitattributes|.*\.(?:jsx?|tsx?|json|css|png|jpe?g|svg|ttf|otf|woff2?|md))$/i;

function copyApp(name, dest, scope, aliases) {
  const example = name === 'battery';
  if (!example && !names.includes(name)) throw new Error('Unknown template ' + name);
  const upstream = 'expo-template-' + (example ? 'blank' : name);
  const dir = path.join(source, upstream);
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  const config = JSON.parse(fs.readFileSync(path.join(dir, 'app.json'), 'utf8')).expo;
  const app = example ? path.join(shared, 'examples/battery') : dir;
  if (pkg.name !== upstream || pkg.version !== '57.0.36')
    throw new Error('Invalid upstream SDK 57 template in ' + dir);
  const revision = name === 'bare-minimum' ? 6 : 7;
  const router = pkg.main === 'expo-router/entry';
  const typed = fs.existsSync(path.join(dir, 'tsconfig.json'));
  const scripts = { ...(!example ? pkg.scripts : {}), ...presets.scripts };
  const dependencies = { ...presets.dependencies, ...(router ? presets.navigation : {}) };
  if (!example && pkg.dependencies) {
    for (const [key, value] of Object.entries(pkg.dependencies)) {
      if (aliases[key]) dependencies[key] = aliases[key];
      else if (!Object.hasOwn(dependencies, key)) dependencies[key] = value;
    }
  }
  for (const key of [
    ...presets.base,
    ...(router ? presets.router : []),
    ...(example ? ['expo-battery'] : []),
  ]) {
    if (!aliases[key]) throw new Error('Missing Harmony dependency ' + key);
    dependencies[key] = aliases[key];
  }
  const devDependencies = {};
  if (!example && pkg.devDependencies) {
    for (const [key, value] of Object.entries(pkg.devDependencies)) {
      devDependencies[key] = aliases[key] ?? value;
    }
  }
  devDependencies['expo-doctor'] = aliases['expo-doctor'];
  if (typed) Object.assign(devDependencies, presets.typescript);
  // Battery is an embedded example, not a sixth published template.
  const alias = example ? 'expo-example-battery' : upstream;
  const info = {
    name: releaseName(alias,scope),
    version: pkg.version + '-oh.' + revision,
    description: 'Expo SDK 57 ' + name + ' template for Android, iOS and HarmonyOS',
    license: pkg.license,
    main: pkg.main,
    packageManager: presets.packageManager,
    harmony: { alias },
    publishConfig: { ...pkg.publishConfig, access: 'public' },
    scripts,
    dependencies,
    devDependencies,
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
      if (file === app) return true;
      const rel = path.relative(app, file);
      const base = path.basename(file);
      const top = rel.split(path.sep)[0];
      if (!example && (TOP_LEVEL_IGNORED.has(top) || (rel === base && /\.tgz$/i.test(base))))
        return false;
      if (['.DS_Store', 'node_modules', '.expo', 'build', 'signing'].includes(base)) return false;
      if (
        fs.lstatSync(file).isSymbolicLink() ||
        (!fs.statSync(file).isDirectory() && !ALLOWED_TEMPLATE_FILE.test(base))
      )
        throw new Error('Unexpected template source ' + file);
      return true;
    },
  });
  if (typed) {
    scripts.typecheck = 'tsc --noEmit';
    const upstreamTs = JSON.parse(fs.readFileSync(path.join(dir, 'tsconfig.json'), 'utf8'));
    const harmonyExcludes = [
      'node_modules',
      'harmony',
      'modules/*/harmony',
      '**/harmony/**/hvigorfile.ts',
      '.expo/harmony',
      '.expo/harmony-host',
      '.expo/node_modules',
    ];
    const mergedExclude = [
      ...(Array.isArray(upstreamTs.exclude)
        ? upstreamTs.exclude.filter((item) => item !== 'harmony-app')
        : []),
    ];
    for (const item of harmonyExcludes) {
      if (!mergedExclude.includes(item)) mergedExclude.push(item);
    }
    write(path.join(dest, 'tsconfig.json'), {
      extends: upstreamTs.extends || 'expo/tsconfig.base',
      compilerOptions: {
        ...(upstreamTs.compilerOptions || {}),
        strict: true,
        resolveJsonModule: true,
      },
      ...(Array.isArray(upstreamTs.include) ? { include: upstreamTs.include } : {}),
      // Hvigor resolves its own TypeScript plugins inside each native project.
      exclude: mergedExclude,
    });
  }
  const hasEntry = router
    ? fs.existsSync(path.join(dest, 'app/_layout.tsx')) ||
      fs.existsSync(path.join(dest, 'src/app/_layout.tsx'))
    : fs.existsSync(path.join(dest, info.main));
  if (!hasEntry) throw new Error('Missing Harmony entry for ' + name);
  for (const file of ['metro.config.js', 'README.md'])
    fs.copyFileSync(path.join(shared, file), path.join(dest, file));
  fs.copyFileSync(path.join(shared, 'pnpmfile.cjs'), path.join(dest, '.pnpmfile.cjs'));
  const upstreamIgnore = path.join(dir, 'gitignore');
  const baseIgnore = fs.existsSync(upstreamIgnore)
    ? upstreamIgnore
    : path.join(root, 'packages/create-expo/template/gitignore');
  let baseIgnoreText = fs.readFileSync(baseIgnore, 'utf8').trimEnd();
  if (name !== 'bare-minimum' && !/^\/harmony$/m.test(baseIgnoreText)) {
    baseIgnoreText += '\n/harmony';
  }
  fs.writeFileSync(
    path.join(dest, 'gitignore'),
    [baseIgnoreText, fs.readFileSync(path.join(shared, 'gitignore'), 'utf8')].join('\n\n')
  );
  const preservedPlugins =
    !example && Array.isArray(config.plugins)
      ? config.plugins.filter((entry) => {
          const pluginName = Array.isArray(entry) ? entry[0] : entry;
          return typeof pluginName === 'string' && Object.hasOwn(dependencies, pluginName);
        })
      : [];
  const webConfig = !example && config.web ? { ...config.web } : undefined;
  if (webConfig?.favicon && !fs.existsSync(path.join(dest, webConfig.favicon))) {
    delete webConfig.favicon;
  }
  const icon =
    !example && typeof config.icon === 'string' && fs.existsSync(path.join(dest, config.icon))
      ? config.icon
      : undefined;
  const androidConfig = {
    ...(!example && config.android ? config.android : {}),
    package: 'com.helloworld',
  };
  const iosConfig = {
    ...(!example && config.ios ? config.ios : {}),
    bundleIdentifier: 'org.name.HelloWorld',
  };
  const appConfig = {
    expo: {
      name: config.name,
      slug: alias,
      version: config.version || '1.0.0',
      ...(config.orientation ? { orientation: config.orientation } : {}),
      ...(icon ? { icon } : {}),
      ...(config.userInterfaceStyle ? { userInterfaceStyle: config.userInterfaceStyle } : {}),
      platforms: ['android', 'ios', 'web', 'harmony'],
      android: androidConfig,
      ios: iosConfig,
      ...(webConfig && Object.keys(webConfig).length > 0 ? { web: webConfig } : {}),
      ...(preservedPlugins.length > 0 ? { plugins: preservedPlugins } : {}),
      ...(!example && config.experiments ? { experiments: { ...config.experiments } } : {}),
      scheme: config.scheme || 'helloworld',
      harmony: { bundleName: 'com.example.helloworld', versionCode: 1 },
    },
  };
  write(path.join(dest, 'app.json'), appConfig);
  return { info, appConfig };
}

// Package each unmodified template using its own .npmignore. No template
// install hooks, app dependency overrides, or registry access at build time.
function prepareAssets(out, scope = npmScope) {
  if (!/^@[a-z0-9][a-z0-9._-]*$/.test(scope)) throw new Error('Invalid npm scope');
  const { npmVersion } = require('./companion/release-version.cjs');
  const expo = require('../../packages/expo/package.json');
  const apps = path.join(out, 'apps');
  fs.mkdirSync(apps, { recursive: true });
  write(path.join(out, 'aliases.json'), {
    expo: 'npm:' + scope + '/expo@' + npmVersion(expo.version),
  });
  const versions = companionVersions();
  write(path.join(out, 'dev-client.json'), presets.devClient);
  write(path.join(out, 'optional.json'), {
    'expo-battery': versions['expo-battery'],
    'expo-dev-client': versions['expo-dev-client'],
  });
  fs.copyFileSync(path.join(shared, 'examples/battery/index.js'), path.join(out, 'battery.js'));
  fs.copyFileSync(path.join(shared, 'gitignore'), path.join(out, 'gitignore'));
  require('../../packages/@expo/cli/src/run/harmony/host-template.cjs').copyHostTemplates(out);
  const manifest = {};
  for (const name of names) {
    const pkgName = 'expo-template-' + name;
    const dir = path.join(source, pkgName);
    const [pkg] = Object.values(
      JSON.parse(
        execFileSync(
          process.platform === 'win32' ? 'npm.cmd' : 'npm',
          ['pack', '--offline', '--ignore-scripts', '--json', '--pack-destination', apps],
          {
            cwd: dir,
            encoding: 'utf8',
            env: { ...process.env, npm_config_dry_run: 'false', npm_config_workspaces: 'false' },
          }
        )
      )
    );
    if (
      pkg.name !== pkgName ||
      pkg.version !== '57.0.36' ||
      path.basename(pkg.filename) !== pkg.filename
    )
      throw Error('Unexpected upstream template ' + pkgName);
    for (const { path: file } of pkg.files) {
      if (file === 'android/app/debug.keystore' && name === 'bare-minimum') {
        // Only the stock SDK 57 public Android debug fixture may ship.
        const hash = require('node:crypto')
          .createHash('sha256')
          .update(fs.readFileSync(path.join(dir, file)))
          .digest('hex');
        if (hash === '221e0a3106aa4c3ccc154e0a418b55020b3f9ea6e84f92e8749cd9e2f39f5e58') continue;
      }
      if (
        /(^|\/)(node_modules|harmony|harmony-app|harmony-examples|signing|\.env[^/]*|\.npmrc|local\.properties)(\/|$)|\.(?:tgz|jks|p12|p7b|keystore|pem|key|cer|hap)$/i.test(
          file
        )
      )
        throw Error('Unexpected template file: ' + file);
    }
    fs.renameSync(path.join(apps, pkg.filename), path.join(apps, name + '.tgz'));
    manifest[name] = pkg.version;
  }
  write(path.join(out, 'templates.json'), manifest);
}
function prepareTemplatePackage(dest, name, scope) {
  const { info, appConfig } = copyApp(name, dest, scope, {
    ...registryAliases(scope),
    ...companionVersions(),
  });
  write(path.join(dest, 'package.json'), info);
  if (name === 'bare-minimum')
    require('../../packages/@expo/cli/src/run/harmony/host-template.cjs').prepareHostSkeleton(
      path.join(dest, 'harmony'),
      appConfig.expo
    );
  return info;
}
// Kept for explicitly requested legacy SDK exports.
async function withTemplateForPublish(packageName, version, publish) {
  const name = names.find(key=>releaseName('expo-template-'+key)===packageName);
  if (!names.includes(name)) throw new Error('Unknown Harmony template ' + packageName);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-rnoh-publish-'));
  try {
    const pkg = prepareTemplatePackage(dir,name,npmScope);
    if (pkg.name !== packageName || pkg.version !== version) {
      throw new Error('Template identity differs from release request for ' + packageName);
    }
    return await publish(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function writePrebuildTemplate(dest, scope = npmScope) {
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

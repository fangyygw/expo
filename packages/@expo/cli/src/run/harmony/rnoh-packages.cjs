const fs = require('node:fs');
const { createRequire } = require('node:module');
const path = require('node:path');

// Legacy RNOH packages that do not declare standard `harmony.autolinking` metadata
// in their package.json (or require specific load order / named ArkTS imports).
const legacyPackages = [
  ['worklets', 'worklets', 'ReanimatedWorkletPackage', true],
  ['reanimated', 'reanimated', 'ReanimatedPackage', true],
  ['gesture-handler', 'gesture_handler', 'GestureHandlerPackage', false],
  ['safe-area-context', 'safe_area', 'SafeAreaViewPackage', false],
  ['screens', 'screens', 'ScreensPackage', false],
];

const IGNORED_DIRS = new Set(['node_modules', 'oh_modules', '.hvigor', '.cxx', 'build', '.git']);

function splitWords(value) {
  return String(value)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean);
}

function toPascal(value) {
  return splitWords(value)
    .map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase())
    .join('');
}

function toSnake(value) {
  return splitWords(value)
    .map((word) => word.toLowerCase())
    .join('_');
}

function toKebab(value) {
  return splitWords(value)
    .map((word) => word.toLowerCase())
    .join('-');
}

function defaultPackageClassName(npmPackageName) {
  if (npmPackageName.startsWith('@')) {
    const [scope, name] = npmPackageName.slice(1).split('/');
    return toPascal(scope) + toPascal(name) + 'Package';
  }
  return toPascal(npmPackageName) + 'Package';
}

function defaultCMakeTargetName(npmPackageName) {
  if (npmPackageName.startsWith('@')) {
    const [scope, name] = npmPackageName.slice(1).split('/');
    return 'rnoh__' + toSnake(scope) + '__' + toSnake(name);
  }
  return 'rnoh__' + toSnake(npmPackageName);
}

function defaultOhPackageName(npmPackageName) {
  if (npmPackageName.startsWith('@')) {
    const [scope, name] = npmPackageName.slice(1).split('/');
    return '@rnoh/' + toKebab(scope) + '--' + toKebab(name);
  }
  return '@rnoh/' + toKebab(npmPackageName);
}

function resolvePackageJsonPath(app, depName) {
  try {
    return require.resolve(depName + '/package.json', { paths: [app] });
  } catch {
    // Package `exports` may hide ./package.json; fall back to Node resolution paths.
    try {
      const fromApp = createRequire(path.join(app, 'package.json'));
      for (const dir of fromApp.resolve.paths(depName) ?? []) {
        const candidate = path.join(dir, depName, 'package.json');
        if (fs.statSync(candidate, { throwIfNoEntry: false })?.isFile()) {
          return candidate;
        }
      }
    } catch {}
    return null;
  }
}

function findHarFiles(dir) {
  const results = [];
  function visit(current) {
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        visit(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.har')) {
        results.push(fullPath);
      }
    }
  }
  visit(dir);
  return results;
}

function getHarFilePaths(root, mainHarPath) {
  if (mainHarPath) {
    const target = path.resolve(root, mainHarPath);
    const stat = fs.statSync(target, { throwIfNoEntry: false });
    if (!stat) return [];
    if (stat.isFile()) return target.endsWith('.har') ? [target] : [];
    if (stat.isDirectory()) return findHarFiles(target);
    return [];
  }
  const harmonyDir = path.join(root, 'harmony');
  if (fs.statSync(harmonyDir, { throwIfNoEntry: false })?.isDirectory()) {
    return findHarFiles(harmonyDir);
  }
  return findHarFiles(root);
}

function resolveHarEntries(harFilePaths, ohPackageNameConfig, npmPackageName) {
  const fallbackOhName = defaultOhPackageName(npmPackageName);
  const harByName = new Map(harFilePaths.map((p) => [path.basename(p), p]));
  const resolved = [];
  const processed = new Set();

  if (Array.isArray(ohPackageNameConfig)) {
    for (const mapping of ohPackageNameConfig) {
      if (
        !mapping ||
        typeof mapping.harName !== 'string' ||
        typeof mapping.packageName !== 'string'
      ) {
        continue;
      }
      const harPath = harByName.get(mapping.harName);
      if (harPath) {
        resolved.push({ ohPackageName: mapping.packageName, harPath });
        processed.add(mapping.harName);
      }
    }
  }

  for (const harPath of harFilePaths) {
    const harFileName = path.basename(harPath);
    if (processed.has(harFileName)) continue;
    const suffix = harFilePaths.length > 1 ? '--' + path.basename(harFileName, '.har') : '';
    const baseName = typeof ohPackageNameConfig === 'string' ? ohPackageNameConfig : fallbackOhName;
    resolved.push({ ohPackageName: baseName + suffix, harPath });
  }

  return resolved;
}

function createAutolinkingEntry(root, pkg, options = {}) {
  const provided = pkg.harmony?.autolinking;
  if (!provided || (provided !== true && typeof provided !== 'object')) {
    return null;
  }
  const config = provided === true ? {} : provided;
  const harFilePaths = getHarFilePaths(root, config.mainHarPath);
  if (harFilePaths.length === 0) {
    return null;
  }
  const npmPackageName = pkg.name || options.depName;
  const hars = resolveHarEntries(harFilePaths, config.ohPackageName, npmPackageName);
  if (hars.length === 0) {
    return null;
  }
  const ohPackageName = hars[0].ohPackageName;
  const etsClass =
    config.etsPackageClassName === false || config.etsPackageClassName === ''
      ? null
      : (config.etsPackageClassName ?? defaultPackageClassName(npmPackageName));
  const cppClass =
    config.cppPackageClassName === false || config.cppPackageClassName === ''
      ? null
      : (config.cppPackageClassName ?? defaultPackageClassName(npmPackageName));
  const cmakeTarget =
    config.cmakeLibraryTargetName === false || config.cmakeLibraryTargetName === ''
      ? null
      : (config.cmakeLibraryTargetName ?? defaultCMakeTargetName(npmPackageName));
  return {
    ohPackageName,
    hars,
    etsClass,
    cppClass,
    cmakeTarget,
    cmakeBuildDir: options.cmakeBuildDir || cmakeTarget || toSnake(ohPackageName),
    named: Boolean(options.named),
    needsScreens491Adapter: false,
  };
}

module.exports = function linkRnoh(app, destination) {
  const { dependencies = {} } = JSON.parse(fs.readFileSync(path.join(app, 'package.json'), 'utf8'));
  const index = require('./modules.cjs').companionIndex(app);
  const runtimeRoot = index?.root ?? app;
  const adapterDependencies =
    index?.dependencies ??
    (index
      ? JSON.parse(fs.readFileSync(path.join(runtimeRoot, 'package.json'), 'utf8')).dependencies
      : dependencies);
  const entry = path.join(destination, 'entry');
  const modules = {};
  const imports = ["import { RNPackage, RNPackageContext } from '@rnoh/react-native-openharmony';"];
  const adapters = [];
  const includes = [];
  const cmake = ['set(RNOH_CPP_DIR "${RNOH}")', 'set(OH_MODULES "${OH_MODULES_DIR}")'];
  const cppFactories = [];
  const etsFactories = [];
  const seenRoots = new Set();
  const seenOhPackages = new Set();
  const usedEtsSymbols = new Set(['RNPackage', 'RNPackageContext', 'ComponentBuilderContext']);
  const usedBuildDirs = new Set();

  function addEntry(item) {
    if (!item || seenOhPackages.has(item.ohPackageName)) return;
    seenOhPackages.add(item.ohPackageName);
    for (const { ohPackageName, harPath } of item.hars) {
      modules[ohPackageName] = harPath;
    }

    if (item.etsClass) {
      let localEtsClass = item.etsClass;
      let suffixIndex = 2;
      while (usedEtsSymbols.has(localEtsClass)) {
        localEtsClass = `${item.etsClass}_${suffixIndex++}`;
      }
      usedEtsSymbols.add(localEtsClass);

      if (item.needsScreens491Adapter) {
        imports.push("import { ComponentBuilderContext } from '@rnoh/react-native-openharmony';");
        imports.push(
          "import { componentBuilder as screensBuilder } from '@react-native-ohos/react-native-screens';"
        );
        adapters.push(`
class ExpoScreensPackage extends ${localEtsClass} {
  public override createWrappedCustomRNComponentBuilderByComponentNameMap(): Map<string, WrappedBuilder<[ComponentBuilderContext]>> {
    const builders = super.createWrappedCustomRNComponentBuilderByComponentNameMap();
    // Screens 4.9.1 implements the content slot but leaves it out of the package map.
    if (!builders.has('RNSScreenContentWrapper')) {
      builders.set('RNSScreenContentWrapper', wrapBuilder(screensBuilder));
    }
    return builders;
  }
}
`);
      }

      if (item.named) {
        const importSpec =
          localEtsClass === item.etsClass ? item.etsClass : `${item.etsClass} as ${localEtsClass}`;
        imports.push(`import { ${importSpec} } from '${item.ohPackageName}';`);
      } else {
        imports.push(`import ${localEtsClass} from '${item.ohPackageName}';`);
      }

      etsFactories.push(item.needsScreens491Adapter ? 'ExpoScreensPackage' : localEtsClass);
    }

    if (item.cppClass && item.cmakeTarget) {
      cppFactories.push(item.cppClass);
      includes.push('#include "' + item.cppClass + '.h"');
      let buildDir = item.cmakeBuildDir.replace(/[^a-zA-Z0-9_.-]/g, '_');
      let dirIndex = 2;
      while (usedBuildDirs.has(buildDir)) {
        buildDir = `${item.cmakeBuildDir.replace(/[^a-zA-Z0-9_.-]/g, '_')}_${dirIndex++}`;
      }
      usedBuildDirs.add(buildDir);
      const src = '${OH_MODULES_DIR}/' + item.ohPackageName + '/src/main/cpp';
      cmake.push(
        'add_subdirectory("' + src + '" ' + buildDir + ')',
        'target_link_libraries(rnoh_app PUBLIC ' + item.cmakeTarget + ')',
        'target_include_directories(rnoh_app PRIVATE "' + src + '")'
      );
      if (
        item.cmakeTarget === 'rnoh_worklets' ||
        item.ohPackageName === '@react-native-ohos/react-native-worklets'
      ) {
        cmake.push('target_compile_definitions(rnoh_app PRIVATE EXPO_WITH_WORKLETS=1)');
      }
    }
  }

  // 1. Preserve legacy @react-native-ohos/* packages in their required order.
  for (const [suffix, library, cls, named] of legacyPackages) {
    const dep = '@react-native-ohos/react-native-' + suffix;
    const useApp = !!dependencies[dep] && !!resolvePackageJsonPath(app, dep);
    if (!useApp && !adapterDependencies[dep]) continue;
    const pkgPath = resolvePackageJsonPath(useApp ? app : runtimeRoot, dep);
    if (!pkgPath) {
      throw new Error(`Cannot resolve ${dep}/package.json from ${app}`);
    }
    const root = path.dirname(pkgPath);
    const realRoot = fs.realpathSync(root);
    seenRoots.add(realRoot);
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    const autolinked = createAutolinkingEntry(root, pkg, {
      depName: dep,
      cmakeBuildDir: library,
      named,
    });
    if (autolinked) {
      addEntry(autolinked);
      continue;
    }
    const har = path.join(root, 'harmony', library + '.har');
    fs.accessSync(har);
    addEntry({
      ohPackageName: dep,
      hars: [{ ohPackageName: dep, harPath: har }],
      etsClass: cls,
      cppClass: cls,
      cmakeTarget: 'rnoh_' + library,
      cmakeBuildDir: library,
      named,
      needsScreens491Adapter: suffix === 'screens',
    });
  }

  // 2. Auto-discover any dependency declaring standard RNOH `harmony.autolinking`
  // from both the outer app and the isolated companion runtime.
  const scanRoots = [
    [app, dependencies],
    ...(runtimeRoot !== app || adapterDependencies !== dependencies
      ? [[runtimeRoot, adapterDependencies]]
      : []),
  ];
  for (const [baseRoot, deps] of scanRoots) {
    for (const dep of Object.keys(deps ?? {}).sort()) {
      const pkgPath = resolvePackageJsonPath(baseRoot, dep);
      if (!pkgPath) continue;
      const root = path.dirname(pkgPath);
      const realRoot = fs.realpathSync(root);
      if (seenRoots.has(realRoot)) continue;
      seenRoots.add(realRoot);
      // Expo modules are linked separately by expo-modules-autolinking.
      if (fs.existsSync(path.join(root, 'expo-module.config.json'))) continue;
      let pkg;
      try {
        pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      } catch {
        continue;
      }
      const autolinked = createAutolinkingEntry(root, pkg, { depName: dep });
      if (autolinked) {
        addEntry(autolinked);
      }
    }
  }

  const cpp = path.join(entry, 'src/main/cpp');
  const provider = path.join(cpp, 'PackageProvider.cpp');
  fs.writeFileSync(
    provider,
    includes.join('\n') +
      '\n' +
      fs
        .readFileSync(provider, 'utf8')
        .replace(
          'return {std::make_shared<ExpoPackage>(ctx)};',
          'return {' +
            ['ExpoPackage', ...cppFactories]
              .map((cls) => 'std::make_shared<' + cls + '>(ctx)')
              .join(', ') +
            '};'
        )
  );
  fs.writeFileSync(path.join(cpp, 'Extras.cmake'), cmake.join('\n') + '\n');
  fs.writeFileSync(
    path.join(entry, 'src/main/ets/Extras.ets'),
    imports.join('\n') +
      adapters.join('\n') +
      '\nexport function extraPackages(ctx: RNPackageContext): RNPackage[] {\n  return [' +
      etsFactories.map((cls) => 'new ' + cls + '(ctx)').join(', ') +
      '];\n}\n'
  );
  return modules;
};

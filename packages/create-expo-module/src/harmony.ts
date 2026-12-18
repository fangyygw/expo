import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { isPnpmWorkspaceMember, type PackageManagerName } from './packageManager';
import type { LocalSubstitutionData, SubstitutionData } from './types';

// Both the normal generator and add-platform-support use this same SDK snapshot.
const snapshot = path.resolve(__dirname, '../build/harmony-template');
const expected = '@expo-rnoh/expo-module-template';

export function bundledTemplate(): string {
  const file = path.join(snapshot, 'template.json');
  if (!fs.existsSync(file)) throw new Error('Missing bundled template ' + expected);
  const template = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (
    template.name !== expected ||
    template.harmony?.alias !== 'expo-module-template' ||
    !/^57\.\d+\.\d+-oh\.[1-9]\d*$/.test(template.version)
  ) {
    throw new Error('Expected the SDK 57 template ' + expected);
  }
  for (const entry of [
    'android/build.gradle',
    'ios/{%- project.moduleName %}.swift',
    'harmony/library/src/main/ets/ExampleModule.ets',
    'harmony/npmignore',
    'src/index.ts',
    'expo-module.config.json',
    '$package.json',
  ]) {
    if (!fs.statSync(path.join(snapshot, entry), { throwIfNoEntry: false })?.isFile())
      throw new Error('Incomplete bundled template ' + expected + ': ' + entry);
  }
  return snapshot;
}

export function templateMetadata() {
  return JSON.parse(fs.readFileSync(path.join(bundledTemplate(), 'template.json'), 'utf8'));
}

export function harmonyModulePath(type: 'local' | 'standalone') {
  return type === 'local' ? 'harmony' : 'harmony/library';
}

export function configureHarmony(dir: string, data: SubstitutionData | LocalSubstitutionData) {
  const { slug, moduleName } = data.project;
  const name = slug
    .replace(/^@/, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .toLowerCase();
  const nativeName = name.replace(/-/g, '_').replace(/^(\d)/, 'module_$1');
  const version = data.type === 'local' ? '1.0.0' : data.project.version;
  const root = harmonyModulePath(data.type);
  const update = (relative: string, modify: (value: any) => void) => {
    const file = path.join(dir, relative);
    const value = JSON.parse(fs.readFileSync(file, 'utf8'));
    modify(value);
    fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
  };
  if (data.type === 'standalone') {
    update('harmony/build-profile.json5', (profile) => {
      profile.modules[0].name = nativeName;
    });
    update('harmony/AppScope/app.json5', (manifest) => {
      manifest.app.versionName = version;
    });
    update('harmony/oh-package.json5', (project) => {
      project.name = '@local-internal/' + name;
      project.version = version;
      project.dependencies = { ['@local/' + name]: './library' };
    });
    fs.renameSync(path.join(dir, 'harmony/npmignore'), path.join(dir, 'harmony/.npmignore'));
  }
  update(path.join(root, 'src/main/module.json5'), (manifest) => {
    manifest.module.name = nativeName;
  });
  update(path.join(root, 'oh-package.json5'), (library) => {
    library.name = '@local/' + name;
    library.version = version;
    if (data.project.features.includes('View')) {
      library.dependencies['@rnoh/react-native-openharmony'] =
        templateMetadata().app.dependencies['@react-native-oh/react-native-harmony'];
    }
    const coreSpec = templateMetadata().app.dependencies['expo-modules-core'];
    const fallbackCore = typeof coreSpec === 'string' && coreSpec.match(/(\d+\.\d+\.\d+-oh\.\d+)/);
    if (data.type === 'local') {
      // A --no-install app can generate a module before its first installation.
      const fromModule = createRequire(path.join(dir, 'package.json'));
      try {
        const core = fromModule('expo-modules-core/package.json');
        if (core.name === '@expo-rnoh/expo-modules-core')
          library.dependencies[core.name] = core.version;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'MODULE_NOT_FOUND') throw error;
        if (fallbackCore) {
          library.dependencies['@expo-rnoh/expo-modules-core'] = fallbackCore[1];
        }
      }
    } else if (fallbackCore) {
      library.dependencies['@expo-rnoh/expo-modules-core'] = fallbackCore[1];
    }
  });
  const ets = path.join(dir, root, 'src/main/ets');
  if (moduleName !== 'ExampleModule') {
    fs.renameSync(path.join(ets, 'ExampleModule.ets'), path.join(ets, moduleName + '.ets'));
  }
}

export function ignoreLocalHarmonyOutputs(dir: string) {
  const file = path.join(dir, '.gitignore');
  const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const rules = [
    'harmony/build/',
    'harmony/oh_modules/',
    'harmony/.hvigor/',
    'harmony/.cxx/',
    'harmony/oh-package-lock.json5',
    'harmony/BuildProfile.ets',
  ].filter((rule) => !existing.split(/\r?\n/).includes(rule));
  if (rules.length) fs.appendFileSync(file, '\n' + rules.join('\n') + '\n');
}

export function prepareModulePackage(
  dir: string,
  data: LocalSubstitutionData | SubstitutionData,
  manager: PackageManagerName,
  barrel: boolean
) {
  const sdk = templateMetadata();
  const file = path.join(dir, 'package.json');
  const local = data.type === 'local';
  const inWorkspace = !local && manager === 'pnpm' && isPnpmWorkspaceMember(dir);
  const pkg = local
    ? {
        name: data.project.slug,
        private: true,
        version: '1.0.0',
        main: barrel ? 'index.ts' : 'src/index.ts',
        types: barrel ? 'index.ts' : 'src/index.ts',
      }
    : JSON.parse(fs.readFileSync(file, 'utf8'));
  if (local) {
    fs.writeFileSync(path.join(dir, '.gitignore'), 'build/\nnode_modules/\nandroid/.gradle/\n');
  } else {
    for (const key of Object.keys(pkg.devDependencies)) {
      if (sdk.aliases[key]) pkg.devDependencies[key] = sdk.aliases[key];
    }
    for (const key of [
      'react',
      'react-native',
      '@react-native-oh/react-native-harmony',
      '@babel/core',
    ]) {
      pkg.devDependencies[key] = sdk.app.dependencies[key];
    }
    pkg.devDependencies['expo-modules-core'] = sdk.aliases['expo-modules-core'];
    pkg.devDependencies['@expo/cli'] = sdk.aliases['@expo/cli'];
    pkg.devDependencies['@types/react'] = sdk.app.devDependencies['@types/react'];
    if (sdk.app.devDependencies?.typescript) {
      pkg.devDependencies['typescript'] = sdk.app.devDependencies['typescript'];
    }
    if (manager === 'pnpm' && !inWorkspace) {
      pkg.pnpm = sdk.app.pnpm;
      pkg.packageManager = sdk.app.packageManager;
      fs.writeFileSync(
        path.join(dir, '.npmrc'),
        'auto-install-peers=false\nignore-workspace=true\n'
      );
    }
  }
  if (data.project.platforms.includes('harmony')) {
    if (local) {
      ignoreLocalHarmonyOutputs(dir);
    } else {
      pkg.scripts['build:harmony'] = 'node internal/module_scripts/build-harmony.js';
      pkg.scripts.prepack = pkg.scripts['build:harmony'];
      fs.appendFileSync(
        path.join(dir, '.gitignore'),
        '\nharmony/.deps/\nharmony/.hvigor/\nharmony/**/oh_modules/\nharmony/**/build/\nharmony/**/.cxx/\nharmony/**/oh-package-lock.json5\nharmony/library/BuildProfile.ets\n*.har\n'
      );
    }
  }
  fs.writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n');
  return { inWorkspace };
}

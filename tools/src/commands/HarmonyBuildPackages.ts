import type { Command } from '@expo/commander';
import spawnAsync from '@expo/spawn-async';
import path from 'node:path';

import { getExpoRepositoryRootDir } from '../Directories';

type Library = {
  packageName: string;
  ohPackageName: string;
  harPath: string;
};

type Options = { packages?: string; list?: boolean };

// The example also links its own test modules. Only SDK libraries belong in a release build.
export function selectLibraries(root: string, modules: Library[], names: string[]) {
  const prefix = path.resolve(root, 'packages') + path.sep;
  const libraries = modules.filter((mod) => path.resolve(mod.harPath).startsWith(prefix));
  if (!libraries.length) throw new Error('No HarmonyOS SDK libraries found in apps/expo-example.');
  if (!names.length || (names.length === 1 && names[0] === 'all')) return libraries;

  const selected = new Set<Library>();
  for (const name of names) {
    const matches = libraries.filter((mod) =>
      [
        mod.packageName,
        mod.ohPackageName,
        mod.packageName.replace(/^@expo\//, 'expo-'),
        path.basename(path.dirname(path.dirname(mod.harPath))),
      ].includes(name)
    );
    if (!name || matches.length !== 1) {
      throw new Error(
        'Expected one HarmonyOS SDK library for "' +
          name +
          '". Run pnpm et harmony-build-packages --list.'
      );
    }
    selected.add(matches[0]!);
  }
  return [...selected];
}

async function build(packageNames: string[] = [], options: Options) {
  if (options.packages !== undefined && packageNames.length) {
    throw new Error('Use either positional package names or --packages.');
  }
  const names =
    options.packages === undefined
      ? packageNames
      : options.packages.split(',').map((s) => s.trim());
  const root = getExpoRepositoryRootDir();
  const app = path.join(root, 'apps/expo-example');
  const builder = path.join(root, 'packages/@expo/cli/src/run/harmony');
  const { resolve } = require(path.join(builder, 'modules.cjs')) as {
    resolve: (project: string) => Library[];
  };
  const selected = selectLibraries(root, resolve(app), names);
  if (options.list) {
    for (const mod of selected) {
      console.log(mod.packageName + '  ' + path.relative(root, mod.harPath));
    }
    console.log(selected.length + ' HarmonyOS SDK libraries');
    return;
  }

  const run = (args: string[]) =>
    spawnAsync(process.execPath, [path.join(builder, 'build-library.cjs'), app, ...args], {
      cwd: root,
      stdio: 'inherit',
    });
  console.log('Building ' + selected.length + ' HarmonyOS release HAR(s)');
  if (!names.length || names[0] === 'all') {
    await run(['--batch-modules', selected.map((mod) => mod.packageName).join(',')]);
  } else {
    // Individual projects can reuse HARs from their dependencies.
    for (const mod of selected) await run(['--module', mod.packageName]);
  }
  console.log('Built ' + selected.length + ' HarmonyOS release HAR(s)');
}

export default (program: Command) => {
  program
    .command('harmony-build-packages [packageNames...]')
    .alias('hbp')
    .description('Build release HARs for the HarmonyOS SDK. Defaults to all SDK libraries.')
    .option('-p, --packages <names>', 'Comma-separated package names or all')
    .option('-l, --list', 'List selected libraries and output paths without compiling')
    .asyncAction(build);
};

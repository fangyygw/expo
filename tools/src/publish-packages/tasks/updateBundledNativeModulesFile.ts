import JsonFile from '@expo/json-file';
import chalk from 'chalk';
import path from 'path';

import { selectPackagesToPublish } from './selectPackagesToPublish';
import { EXPO_DIR } from '../../Constants';
import logger from '../../Logger';
import { Task } from '../../TasksRunner';
import { CommandOptions, Parcel, TaskArgs } from '../types';

const { magenta, green, gray, cyan } = chalk;

/**
 * Updates `bundledNativeModules.json` file in `expo` package.
 * It's used internally by some `expo-cli` commands so we know which package versions are compatible with `expo` version.
 */
export const updateBundledNativeModulesFile = new Task<TaskArgs>(
  {
    name: 'updateBundledNativeModulesFile',
    dependsOn: [selectPackagesToPublish],
    filesToStage: ['packages/expo/bundledNativeModules.json'],
  },
  async (parcels: Parcel[], options: CommandOptions) => {
    const bundledNativeModulesPath = path.join(EXPO_DIR, 'packages/expo/bundledNativeModules.json');
    const bundledNativeModules =
      await JsonFile.readAsync<Record<string, string>>(bundledNativeModulesPath);

    logger.info(`\n✏️  Updating ${magenta.bold('bundledNativeModules.json')} file...`);

    const { revisionAlias } = require(path.join(EXPO_DIR, 'tools/harmony/bundled-versions.cjs'));
    for (const { pkg, state } of parcels) {
      const alias = Object.keys(bundledNativeModules).find((key) =>
        bundledNativeModules[key].startsWith('npm:' + pkg.packageName + '@')
      );
      const name = alias ?? pkg.packageName;
      const currentRange = bundledNativeModules[name];
      const rangePrefix = options.canary ? '' : '~';
      const newRange = alias
        ? options.canary
          ? 'npm:' + pkg.packageName + '@' + state.releaseVersion
          : revisionAlias(pkg.packageName, state.releaseVersion)
        : rangePrefix + state.releaseVersion;

      if (!currentRange) {
        logger.log('  ', green(pkg.packageName), gray('is not defined.'));
        continue;
      }

      logger.log(
        '  ',
        green(pkg.packageName),
        `${cyan.bold(currentRange)} -> ${cyan.bold(newRange)}`
      );

      bundledNativeModules[name] = newRange;
    }

    await JsonFile.writeAsync(bundledNativeModulesPath, bundledNativeModules);
  }
);

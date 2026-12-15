import JsonFile from '@expo/json-file';
import chalk from 'chalk';
import path from 'path';

import { selectPackagesToPublish } from './selectPackagesToPublish';
import { EXPO_DIR } from '../../Constants';
import logger from '../../Logger';
import { Task } from '../../TasksRunner';
import { Parcel, TaskArgs } from '../types';

const { magenta, cyan, green } = chalk;

/**
 * Updates versions in packages selected to be published.
 */
export const updatePackageVersions = new Task<TaskArgs>(
  {
    name: 'updatePackageVersions',
    dependsOn: [selectPackagesToPublish],
    filesToStage: [
      'packages/**/package.json',
      'templates/**/package.json',
      'packages/**/harmony/oh-package.json5',
      'packages/**/harmony/library/oh-package.json5',
    ],
  },
  async (parcels: Parcel[]) => {
    logger.info(`\n🆙 Updating versions in ${magenta.bold('package.json')}s...`);

    const { syncNativeRevision } = require(
      path.join(EXPO_DIR, 'tools/harmony/bundled-versions.cjs')
    );
    await Promise.all(
      parcels.map(async ({ pkg, state }) => {
        if (state.releaseVersion && /-oh\.\d+$/.test(state.releaseVersion) && !pkg.isTemplate()) {
          syncNativeRevision(pkg.path, pkg.packageName, state.releaseVersion);
        }
        await JsonFile.setAsync(
          path.join(pkg.path, 'package.json'),
          'version',
          state.releaseVersion
        );
        logger.log(
          '  ',
          `${green(pkg.packageName)}:`,
          `${cyan.bold(pkg.packageVersion)} -> ${cyan.bold(state.releaseVersion!)}`
        );
      })
    );
  }
);

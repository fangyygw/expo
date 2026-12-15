import path from 'path';

import { selectPackagesToPublish } from './selectPackagesToPublish';
import { EXPO_DIR } from '../../Constants';
import { Task } from '../../TasksRunner';
import { runWithSpinner } from '../../Utils';
import { Parcel, TaskArgs } from '../types';

/**
 * Add template tarball to Expo package.
 */
export const addTemplateTarball = new Task<TaskArgs>(
  {
    name: 'addTemplateTarball',
    dependsOn: [selectPackagesToPublish],
  },
  async (parcels: Parcel[]) => {
    const expoPackage = parcels.find((parcel) => parcel.pkg.packageName === '@expo-rnoh/expo');

    if (!expoPackage) {
      return;
    }

    return await runWithSpinner(
      'Copying template tarball to Expo package',
      async () => {
        // Use the same bare projects as the initializer, including the SDK's dependency aliases.
        const { writePrebuildTemplate } = require(
          path.join(EXPO_DIR, 'tools/harmony/templates.cjs')
        );
        writePrebuildTemplate(expoPackage.pkg.path);
      },
      'Copied template tarball to Expo package'
    );
  }
);

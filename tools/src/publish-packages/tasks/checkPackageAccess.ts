import chalk from 'chalk';

import { checkEnvironmentTask } from './checkEnvironmentTask';
import { loadRequestedParcels } from './loadRequestedParcels';
import logger from '../../Logger';
import * as Npm from '../../Npm';
import { Task } from '../../TasksRunner';
import { runWithSpinner } from '../../Utils';
import { assertReleasePackages } from '../releaseScope';
import { Parcel, TaskArgs } from '../types';

/**
 * Checks if the currently logged in user has access to publish packages.
 */
export const checkPackageAccess = new Task<TaskArgs>(
  {
    name: 'checkPackageAccess',
    dependsOn: [
      checkEnvironmentTask, // Checks if the user is logged in to npm.
      loadRequestedParcels,
    ],
  },
  async (parcels: Parcel[]) => {
    assertReleasePackages(parcels.map(({ pkg }) => pkg));
    const user = await Npm.whoamiAsync();
    if (!user) throw new Error('Sign in to npm before publishing.');
    return await runWithSpinner(
      'Checking write access to the packages',
      async (step): Promise<any> => {
        const packagesWithoutAccess = await findBlockedPackages(
          parcels.map(({ pkg }) => pkg.packageName),
          await Npm.getAccountPackagesAsync(user),
          Npm.packageExistsAsync,
          () => Npm.isOrganizationMemberAsync('expo-rnoh', user)
        );
        if (packagesWithoutAccess.length > 0) {
          const formattedPackageNames = packagesWithoutAccess
            .map((pkgName) => chalk.green(pkgName))
            .join(', ');

          step.fail();
          logger.error(
            `You don't have write access to the following packages: ${formattedPackageNames}.`
          );
          return Task.STOP;
        }
      },
      'Checked that write access is granted'
    );
  }
);

export async function findBlockedPackages(
  names: string[],
  access: Record<string, string>,
  exists: (name: string) => Promise<boolean>,
  isMember: () => Promise<boolean>
) {
  const blocked: string[] = [];
  let member: boolean | undefined;
  for (const name of names) {
    if (access[name] === 'read-write') continue;
    if (access[name] || (await exists(name))) {
      blocked.push(name);
    } else if (name.startsWith('@expo-rnoh/')) {
      member ??= await isMember();
      if (!member) blocked.push(name);
    }
  }
  return blocked;
}

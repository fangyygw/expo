import JsonFile from '@expo/json-file';
import chalk from 'chalk';
import inquirer from 'inquirer';
import path from 'path';
import semver from 'semver';

import { checkPackageAccess } from './checkPackageAccess';
import { selectPackagesToPublish } from './selectPackagesToPublish';
import { EXPO_DIR } from '../../Constants';
import Git from '../../Git';
import logger from '../../Logger';
import * as Npm from '../../Npm';
import { promptOtp, withOtpRetry } from '../../NpmOtp';
import { Task } from '../../TasksRunner';
import { sleepAsync } from '../../Utils';
import { assertReleasePackages } from '../releaseScope';
import { CommandOptions, Parcel, TaskArgs } from '../types';

const { green, cyan, yellow } = chalk;

/**
 * Publishes all packages that have been selected to publish.
 */
export const publishPackages = new Task<TaskArgs>(
  {
    name: 'publishPackages',
    dependsOn: [selectPackagesToPublish, checkPackageAccess],
  },
  async (parcels: Parcel[], options: CommandOptions) => {
    assertReleasePackages(parcels.map(({ pkg }) => pkg));
    logger.info('\n🚀 Publishing packages...');

    const gitHead = await Git.getHeadCommitHashAsync();

    // Prompt for OTP up front if requested; sets env var read by Npm commands.
    if (options.promptOtp) {
      process.env.NPM_OTP = await promptOtp();
    }

    for (const { pkg, state } of parcels) {
      const packageJsonPath = path.join(pkg.path, 'package.json');
      const releaseVersion = state.releaseVersion;

      if (!releaseVersion || (state.published && !state.pendingSdkTag)) {
        continue;
      }

      logger.log(
        '  ',
        `${green(pkg.packageName)} version ${cyan(releaseVersion)} as ${yellow(options.tag)}`
      );

      if (!state.published) {
        // Update `gitHead` property so it will be available to read using `npm view --json`.
        // Next publish will depend on this to properly get changes made after that.
        if (!pkg.isTemplate()) {
          await JsonFile.setAsync(packageJsonPath, 'gitHead', gitHead);
        }

        // Publish a directory, not a tarball, so pnpm resolves workspace specs.
        // The initializer and published templates share the same three-platform sources.
        const publish = (directory: string) =>
          withOtpRetry(() =>
            Npm.publishPackageAsync(directory, {
              tagName: options.tag,
              dryRun: options.dry,
            })
          );
        try {
          if (pkg.isTemplate() && pkg.packageName.startsWith('@expo-rnoh/')) {
            const { withTemplateForPublish } = require(
              path.join(EXPO_DIR, 'tools/harmony/templates.cjs')
            );
            await withTemplateForPublish(pkg.packageName, releaseVersion, publish);
          } else {
            await publish(pkg.path);
          }
        } catch (error) {
          if (
            error.stderr?.includes('You cannot publish over the previously published versions:')
          ) {
            const { confirmed } = await inquirer.prompt<{ confirmed: boolean }>([
              {
                type: 'confirm',
                name: 'confirmed',
                message: `Package ${pkg.packageName}@${releaseVersion} has already been published. Do you want to skip?`,
                default: true,
              },
            ]);
            if (!confirmed) {
              throw error;
            }
          } else {
            throw error;
          }
        } finally {
          if (!pkg.isTemplate()) await JsonFile.deleteKeyAsync(packageJsonPath, 'gitHead');
        }

        pkg.packageJson.version = releaseVersion;
        state.published = true;
        state.pendingSdkTag = pkg.isTemplate() && !options.canary && !options.dry;
        await options.saveUploadProgress?.(parcels);
      }

      if (state.pendingSdkTag && !options.dry) {
        const sdkTag = 'sdk-' + semver.major(releaseVersion);
        logger.log('  ', 'Assigning ' + yellow(sdkTag) + ' tag to ' + green(pkg.packageName));
        await sleepAsync(1000);
        await withOtpRetry(() => Npm.addTagAsync(pkg.packageName, releaseVersion, sdkTag));
        state.pendingSdkTag = false;
        await options.saveUploadProgress?.(parcels);
      }
    }
  }
);

#!/usr/bin/env node
import chalk from 'chalk';

import { resolvePrebuildTargets, prebuildHarmonyAsync } from './harmony';
import type { Command } from '../../bin/cli';
import { assertArgs, getProjectRoot, printHelp } from '../utils/args';
import { CommandError, logCmdError } from '../utils/errors';

export const expoPrebuild: Command = async (argv) => {
  const args = assertArgs(
    {
      // Types
      '--help': Boolean,
      '--clean': Boolean,
      '--dev-client': Boolean,
      '--no-clean': Boolean,
      '--npm': Boolean,
      '--pnpm': Boolean,
      '--yarn': Boolean,
      '--bun': Boolean,
      '--no-install': Boolean,
      '--template': String,
      '--platform': String,
      '--skip-dependency-update': String,
      // Aliases
      '-h': '--help',
      '-p': '--platform',
      '-t': '--template',
    },
    argv
  );

  if (args['--help']) {
    printHelp(
      `Create native iOS, Android and HarmonyOS project files`,
      chalk`npx expo prebuild {dim <dir>}`,
      [
        chalk`<dir>                                    Directory of the Expo project. {dim Default: Current working directory}`,
        `--no-install                             Skip installing npm packages and CocoaPods. On HarmonyOS, skip bundling and OHPM`,
        `--clean                                  Regenerate native folders. HarmonyOS backs up managed projects first`,
        `--dev-client                             Generate a HarmonyOS development client`,
        `--no-clean                               Apply changes to the existing native folders instead of recreating them`,
        chalk`--npm                                    Use npm to install dependencies. {dim Default when package-lock.json exists}`,
        chalk`--yarn                                   Use Yarn to install dependencies. {dim Default when yarn.lock exists}`,
        chalk`--bun                                    Use bun to install dependencies. {dim Default when bun.lock or bun.lockb exists}`,
        chalk`--pnpm                                   Use pnpm to install dependencies. {dim Default when pnpm-lock.yaml exists}`,
        `-t, --template <template>                 Project template for iOS and Android`,
        chalk`-p, --platform <all|android|ios|harmony> Select a platform. {dim Default: all}`,
        `--skip-dependency-update <dependencies>  Preserves versions of listed packages in package.json (comma separated list)`,
        `-h, --help                               Usage info`,
      ].join('\n')
    );
  }

  // Load modules after the help prompt so `npx expo prebuild -h` shows as fast as possible.
  try {
    const projectRoot = getProjectRoot(args);
    const targets = resolvePrebuildTargets(projectRoot, args['--platform']);
    if (!targets.mobile) {
      return await prebuildHarmonyAsync(projectRoot, args);
    }
    if (!targets.harmony && args['--dev-client']) {
      throw new CommandError('BAD_ARGS', 'Use --platform harmony with --dev-client.');
    }
    const [
      { prebuildAsync },
      { resolvePlatformOption, resolvePackageManagerOptions, resolveSkipDependencyUpdate },
    ] = await Promise.all([import('./prebuildAsync.js'), import('./resolveOptions.js')]);

    const result = await prebuildAsync(projectRoot, {
      // Parsed options
      clean: !args['--no-clean'],

      packageManager: resolvePackageManagerOptions(args),
      install: !args['--no-install'],
      platforms: resolvePlatformOption(args['--platform']),
      // TODO: Parse
      skipDependencyUpdate: resolveSkipDependencyUpdate(args['--skip-dependency-update']),
      template: args['--template'],
    });
    if (targets.harmony && result) {
      // The Android/iOS template and package manager switches are specific to prebuildAsync.
      await prebuildHarmonyAsync(projectRoot, {
        '--no-install': args['--no-install'],
        '--dev-client': args['--dev-client'],
        '--clean': args['--clean'],
        '--no-clean': args['--no-clean'],
      });
    }
    return result;
  } catch (error) {
    logCmdError(error);
  }
};

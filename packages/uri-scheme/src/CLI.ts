#!/usr/bin/env node
import chalk from 'chalk';
import { Command } from 'commander';
import { resolve } from 'path';

import * as Android from './Android';
import * as Ios from './Ios';
import type { Options } from './Options';
import { CommandError } from './Options';
import * as URIScheme from './URIScheme';
import shouldUpdate from './update';

const packageJson = () => require('../package.json');

export const program = new Command(packageJson().name).version(packageJson().version);

function buildCommand(name: string, examples: string[] = []): Command {
  return program
    .command(`${name} [uri-protocol]`)
    .option('-a, --android', 'Apply action to Android')
    .option('-i, --ios', 'Apply action to iOS')
    .option('--harmony', 'Apply action to HarmonyOS')
    .option('--module-path <file>', 'Custom path to a HarmonyOS module.json5')
    .option('--ability <name>', 'HarmonyOS ability (defaults to the main ability)')
    .on('--help', () => {
      if (!examples.length) return;
      console.log();
      console.log('Examples:');
      console.log();
      for (const example of examples) {
        console.log(`  $ uri-scheme ${name} ${example}`);
      }
      console.log();
    });
}

buildCommand('add', ['com.app', 'myapp --harmony'])
  .description('Add URI schemes to a native app')
  .option('-n, --name <string>', 'Name to use on iOS.')
  .option('-r, --role <string>', 'Role to use on iOS: Editor, Viewer')
  .option(
    '--manifest-path <string>',
    "Custom path to use for an Android project's AndroidManifest.xml"
  )
  .option('--info-path <string>', "Custom path to use for an iOS project's Info.plist")
  .option('--dry-run', 'View the proposed change')
  .action(async (uri: string, args: any) => {
    try {
      const options = await parseArgsAsync(uri, args);
      await URIScheme.addAsync(options);
      if (!options.harmony) await shouldUpdate();
    } catch (error) {
      await commandDidThrowAsync(error);
    }
  });

buildCommand('remove', ['com.app', 'myapp --harmony'])
  .description('Remove URI schemes from a native app')
  .option(
    '--manifest-path <string>',
    "Custom path to use for an Android project's AndroidManifest.xml"
  )
  .option('--info-path <string>', "Custom path to use for an iOS project's Info.plist")
  .option('--dry-run', 'View the proposed change')
  .action(async (uri: string, args: any) => {
    try {
      const options = await parseArgsAsync(uri, args);
      await URIScheme.removeAsync(options);
      if (!options.harmony) await shouldUpdate();
    } catch (error) {
      await commandDidThrowAsync(error);
    }
  });

buildCommand('open', ['com.app://oauth', 'myapp://details --harmony', 'http://expo.dev'])
  .description('Open a URI on a device, simulator or emulator')
  .option('--device <target>', 'HarmonyOS hdc target identifier')
  .option('--bundle-name <id>', 'Explicit HarmonyOS bundle (default uses system URI resolution)')
  .option('--package <string>', 'Android package or explicit HarmonyOS bundle name')
  .option('--raw', 'Open the URL without escaping special characters in the search parameters')
  .action(async (uri: string, args: any) => {
    try {
      if (args.modulePath) {
        args.modulePath = resolve(args.modulePath);
        args.harmony = true;
      }
      if (!args.ios && !args.android && !args.harmony) {
        throw new CommandError('Provide a target platform with --harmony, --ios or --android');
      }
      await URIScheme.openAsync({
        projectRoot: process.cwd(),
        ...args,
        androidPackage: args['package'],
        bundleName: args.bundleName ?? args['package'],
        uri,
        escapeUri: !args.raw,
      });
      if (!args.harmony) await shouldUpdate();
    } catch (error) {
      await commandDidThrowAsync(error);
    }
  });

buildCommand('list')
  .description('List the existing URI scheme prefixes for a native app')
  .option(
    '--manifest-path <string>',
    "Custom path to use for an Android project's AndroidManifest.xml"
  )
  .option('--info-path <string>', "Custom path to use for an iOS project's Info.plist")
  .action(async (uri: string, args: any) => {
    try {
      const options = await parseArgsAsync(uri, args);
      await URIScheme.listAsync(options);
      if (!options.harmony) await shouldUpdate();
    } catch (error) {
      await commandDidThrowAsync(error);
    }
  });

async function parseArgsAsync(uri: string, options: Options): Promise<Options> {
  const projectRoot = resolve(process.cwd());
  options.projectRoot = projectRoot;
  if (options.manifestPath) options.manifestPath = resolve(options.manifestPath);
  if (options.infoPath) options.infoPath = resolve(options.infoPath);
  if (options.modulePath) {
    options.modulePath = resolve(options.modulePath);
    options.harmony = true;
  }

  const platforms = URIScheme.getAvailablePlatforms(options);

  // This functionality allows users to run `npx uri-scheme add ...`
  // in a project with only one native platform without throwing an error.
  let canSkipMissingPlatforms = false;

  if (!options.android && !options.ios && !options.harmony) {
    canSkipMissingPlatforms = true;
    for (const key of platforms) {
      options[key] = true;
    }
  } else {
    if (options.harmony && !platforms.includes('harmony')) {
      throw new CommandError(
        'No HarmonyOS project found. Use --module-path or run expo prebuild -p harmony.'
      );
    }
    if (options.android) {
      if (!platforms.includes('android')) {
        throw new CommandError(
          `Android project not found in directory "${projectRoot}".\nYou can manually select an AndroidManifest.xml with \`--manifest-path\``
        );
      }
    }
    if (options.ios) {
      if (!platforms.includes('ios')) {
        throw new CommandError(
          `iOS project not found in directory "${projectRoot}".\nYou can manually select an Info.plist with \`--info-path\``
        );
      }
    }
  }

  if (options.android && !options.manifestPath) {
    try {
      options.manifestPath = Android.getConfigPath(projectRoot);
    } catch (error) {
      if (canSkipMissingPlatforms) {
        delete options.android;
      } else {
        throw error;
      }
    }
  }
  if (options.ios && !options.infoPath) {
    try {
      options.infoPath = Ios.getConfigPath(projectRoot);
    } catch (error) {
      if (canSkipMissingPlatforms) {
        delete options.ios;
      } else {
        throw error;
      }
    }
  }

  options.uri = uri;
  return options;
}

export function run() {
  return program.parseAsync(process.argv);
}

async function commandDidThrowAsync(reason: any) {
  console.log();
  if (reason.command) {
    console.log(
      chalk.red(`\u203A ${chalk.bold(`npx ${packageJson().name} ${reason.command}`)} has failed.`)
    );
    console.log();
  }
  if (reason.origin === 'uri-scheme') {
    console.log(chalk.black.bgRed(reason.message));
  } else {
    console.log('Aborting run');

    console.log(
      chalk.black
        .bgRed`An unexpected error was encountered. Report it: https://github.com/expo/expo/issues`
    );
    console.log(reason);
  }
  console.log();

  process.exit(1);
}

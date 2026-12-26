import { getConfig } from '@expo/config';
import fs from 'node:fs';
import path from 'node:path';

import { CommandError } from '../utils/errors';
import { executeHarmony } from '../run/harmony/dispatch';
import { loadEnvFiles, setNodeEnv } from '../utils/nodeEnv';

/** Keep Harmony out of the Android/iOS template and folder cleanup paths. */
export function resolvePrebuildTargets(projectRoot: string, platform = 'all') {
  if (platform !== 'all')
    return { harmony: platform === 'harmony', mobile: platform !== 'harmony' };

  setNodeEnv('development');
  loadEnvFiles(projectRoot);
  const { exp, rootConfig, dynamicConfigPath } = getConfig(projectRoot, {
    skipPlugins: true,
    skipSDKVersionRequirement: true,
  });
  // SDK 57 filters out-of-tree platforms when the experiment is disabled.
  // Read the original list for static projects. A dynamic config takes precedence.
  const declared = (rootConfig?.expo ?? rootConfig)?.platforms;
  const platforms = !dynamicConfigPath && Array.isArray(declared) ? declared : exp.platforms;
  const harmony =
    !!platforms?.includes('harmony') || (!platforms?.length && !!exp.harmony?.bundleName);
  return {
    harmony,
    mobile: !harmony || !!platforms?.includes('android') || !!platforms?.includes('ios'),
  };
}

function assertGeneratedProject(projectRoot: string) {
  const directory = path.join(projectRoot, 'harmony');
  const info = fs.lstatSync(directory, { throwIfNoEntry: false });
  if (!info) return;
  if (info.isDirectory()) {
    const marker = path.join(directory, '.expo-rnoh-generated');
    const file = fs.lstatSync(marker, { throwIfNoEntry: false });
    if (
      file?.isFile() &&
      file.nlink === 1 &&
      /^create-expo\r?\n$/.test(fs.readFileSync(marker, 'utf8'))
    ) {
      return;
    }
  }
  throw new CommandError(
    'HARMONY_UNMANAGED',
    'Cannot use --clean on an unmanaged harmony directory. Move your native project aside or use expo build:harmony --prepare-only for a separate host.'
  );
}

export async function prebuildHarmonyAsync(projectRoot: string, args: Record<string, unknown>) {
  if (args['--platform'] === 'harmony') {
    setNodeEnv('development');
    loadEnvFiles(projectRoot);
  }
  for (const option of [
    '--template',
    '--skip-dependency-update',
    '--npm',
    '--pnpm',
    '--yarn',
    '--bun',
  ]) {
    if (args[option] != null) {
      throw new CommandError(
        'BAD_ARGS',
        'HarmonyOS prebuild does not support ' + option + '. It uses the installed SDK and OHPM.'
      );
    }
  }
  if (args['--clean'] && args['--no-clean']) {
    throw new CommandError('BAD_ARGS', 'Choose either --clean or --no-clean.');
  }
  // The CLI's Harmony prebuild worker handles backups and rollback.
  // Never delete native directories here or infer --clean from the mobile defaults.
  if (args['--clean']) assertGeneratedProject(projectRoot);
  const flags = ['--no-install', '--dev-client', '--clean'].filter((option) => args[option]);
  try {
    require('../run/harmony/companion.cjs').sync(projectRoot, {
      noInstall: !!args['--no-install'],
    });
    await executeHarmony(projectRoot, 'prebuild', flags);
  } catch (error) {
    throw new CommandError(
      'HARMONY_PREBUILD_FAILED',
      'HarmonyOS prebuild failed. ' + (error instanceof Error ? error.message : String(error))
    );
  }
}

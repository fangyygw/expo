import { getConfig } from '@expo/config';
import spawnAsync from '@expo/spawn-async';
import type arg from 'arg';
import fs from 'node:fs';
import path from 'node:path';
import resolveFrom from 'resolve-from';

import { CommandError } from '../utils/errors';
import { findUpProjectRootOrAssert } from '../utils/findUp';
import { loadEnvFiles, setNodeEnv } from '../utils/nodeEnv';

/** Keep Harmony out of the Android/iOS template and folder cleanup paths. */
export function isHarmonyPrebuild(projectRoot: string, platform = 'all'): boolean {
  if (platform !== 'all') return platform === 'harmony';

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
  if (platforms?.includes('android') || platforms?.includes('ios')) return false;
  return !!platforms?.includes('harmony') || (!platforms?.length && !!exp.harmony?.bundleName);
}

// Only the source checkout has this CLI-local template symlink. In particular,
// using a linked checkout's Expo CLI from another app must not use its tools.
function resolveWorkspaceTools(projectRoot: string): string | undefined {
  try {
    const cliRoot = fs.realpathSync(findUpProjectRootOrAssert(__dirname));
    const template = path.join(cliRoot, 'local-template');
    if (!fs.lstatSync(template).isSymbolicLink()) return;
    const workspace = path.resolve(cliRoot, '../../..');
    if (
      cliRoot !== path.join(workspace, 'packages/@expo/cli') ||
      fs.realpathSync(template) !== path.join(workspace, 'templates/expo-template-bare-minimum') ||
      !fs.statSync(path.join(workspace, 'pnpm-workspace.yaml')).isFile()
    )
      return;

    const app = fs.realpathSync(projectRoot);
    const relative = path.relative(workspace, app);
    if (
      !relative ||
      relative === '..' ||
      relative.startsWith('..' + path.sep) ||
      path.isAbsolute(relative)
    )
      return;
    const tool = path.join(workspace, 'tools/harmony/cli.cjs');
    return fs.realpathSync(tool) === tool && fs.statSync(tool).isFile() ? tool : undefined;
  } catch {
    // A missing workspace, template or tools directory is the normal published case.
    return undefined;
  }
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
    'Cannot use --clean on an unmanaged harmony directory. Move your native project aside or use expo-rnoh prepare for a separate host.'
  );
}

export async function prebuildHarmonyAsync(projectRoot: string, args: arg.Result<arg.Spec>) {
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
  const cli =
    resolveFrom.silent(projectRoot, 'harmony-tools/cli.cjs') ??
    resolveFrom.silent(projectRoot, '@expo-rnoh/harmony-tools/cli.cjs') ??
    resolveWorkspaceTools(projectRoot);
  if (!cli) {
    throw new CommandError(
      'HARMONY_TOOLS_MISSING',
      'Cannot find harmony-tools/cli.cjs. Install the matching @expo-rnoh/harmony-tools package in your project before running expo prebuild.'
    );
  }
  // The tools package owns backup, regeneration and rollback.
  // Never delete native directories here or infer --clean from the mobile defaults.
  if (args['--clean']) assertGeneratedProject(projectRoot);
  const flags = ['--no-install', '--dev-client', '--clean'].filter((option) => args[option]);
  try {
    await spawnAsync(process.execPath, [cli, 'prebuild', ...flags], {
      cwd: projectRoot,
      stdio: 'inherit',
    });
  } catch (error) {
    throw new CommandError(
      'HARMONY_PREBUILD_FAILED',
      'HarmonyOS prebuild failed. ' + (error instanceof Error ? error.message : String(error))
    );
  }
}

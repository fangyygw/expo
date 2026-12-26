import { getConfig } from '@expo/config';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { CommandError } from '../../utils/errors';
import { isInteractive } from '../../utils/interactive';
import { selectAsync } from '../../utils/prompts';

const { hostDirectory } = require('./build-hap.cjs');
const { inspectOutput, prepareHostSkeleton } = require('./host-template.cjs');
const { autoProfile, findSigning, instructions } = require('./signing.cjs');

// Only used for explicit, interactive, first-time debug signing. No global install.
const devecoPackage = '@deveco/deveco-cli@1.3.14-alpha';

function runTool(command: string, args: string[], options: Parameters<typeof spawnSync>[2]) {
  if (process.platform === 'win32' && !/\.(?:exe|com)$/i.test(command)) {
    const quote = (value: string) => {
      if (!value.length) return '""';
      return /[\s"&|<>^()%!]/.test(value) ? '"' + value.replace(/"/g, '""') + '"' : value;
    };
    return spawnSync(
      process.env.ComSpec || 'cmd.exe',
      ['/d', '/s', '/c', [command, ...args].map(quote).join(' ')],
      { ...options, windowsVerbatimArguments: true }
    );
  }
  return spawnSync(command, args, options);
}

export async function prepareDeviceSigningAsync(
  root: string,
  release: boolean
): Promise<'device' | 'emulator'> {
  const host = hostDirectory(root);
  const { exp } = getConfig(root, { isPublicConfig: true, skipPlugins: true });
  const bundleName = exp.harmony?.bundleName ?? exp.android?.package;
  if (!bundleName || !/^[A-Za-z][A-Za-z0-9_.]*$/.test(bundleName)) {
    throw new CommandError('BAD_ARGS', 'Specify harmony.bundleName in the Expo project config.');
  }
  const options = { bundleName, release };
  if (findSigning(root, host, options)) return 'device';
  if (release || !isInteractive()) {
    throw new CommandError(
      'HARMONY_SIGNING',
      'No HarmonyOS signing configuration for ' + bundleName + '. ' + instructions
    );
  }

  const installed = runTool('devecocli', ['--version'], { stdio: 'ignore', timeout: 10000 });
  const useInstalled = installed.status === 0;
  const choice = await selectAsync('Set up HarmonyOS debug signing for ' + bundleName + '?', [
    {
      title: 'Set up signing with Huawei',
      value: 'auto',
      description:
        (useInstalled ? 'DevEco CLI' : 'npm will fetch ' + devecoPackage + '. DevEco CLI') +
        ' may ask you to sign in and register connected devices with Huawei. Settings stay in .expo/.',
    },
    { title: 'Run on an emulator instead', value: 'emulator', description: 'No signing required' },
    { title: 'Show DevEco Studio setup instructions', value: 'manual' },
  ]);
  if (choice === 'emulator') return 'emulator';
  if (choice !== 'auto') throw new CommandError('HARMONY_SIGNING', instructions);

  // Never ask a signing tool to edit a tracked build-profile or to evaluate
  // application build scripts. Give it only the generated project and app ID.
  const file = autoProfile(root, bundleName);
  const directory = path.dirname(file);
  for (const part of [path.join(root, '.expo'), path.dirname(directory), directory]) {
    const existing = inspectOutput(part);
    if (!existing) fs.mkdirSync(part, { mode: 0o700 });
    else if (!existing.isDirectory())
      throw new CommandError('HARMONY_SIGNING', 'Expected a directory at ' + part);
  }
  prepareHostSkeleton(
    directory,
    { name: exp.name, version: exp.version, harmony: { bundleName } },
    { app: root, cache: true }
  );
  fs.chmodSync(file, 0o600);
  const run = (args: string[], statusOnly = false) => {
    const command = useInstalled ? 'devecocli' : 'npm';
    const params = useInstalled
      ? args
      : [
          'exec',
          '--yes',
          '--ignore-scripts',
          '--package=' + devecoPackage,
          '--',
          'devecocli',
          ...args,
        ];
    return runTool(command, params, {
      cwd: directory,
      encoding: 'utf8',
      stdio: statusOnly ? 'pipe' : 'inherit',
      ...(statusOnly && { timeout: 120000 }),
    });
  };
  const status = run(['auth', 'status'], true);
  if (
    status.status !== 0 ||
    /not logged|not authenticated|auth login|未登录|未登陆/i.test(status.stdout + status.stderr)
  ) {
    if (run(['auth', 'login']).status !== 0)
      throw new CommandError('HARMONY_SIGNING', 'Huawei sign-in did not complete. ' + instructions);
  }
  const result = run(['signature', 'generate', '--product', 'default']);
  if (fs.existsSync(file)) fs.chmodSync(file, 0o600);
  if (result.status !== 0 || !findSigning(root, host, options)) {
    throw new CommandError(
      'HARMONY_SIGNING',
      'DevEco could not generate a debug signature. ' + instructions
    );
  }
  return 'device';
}

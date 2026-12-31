import path from 'node:path';

import { executeHarmony } from './dispatch';
import { getHarmonyPortAsync } from './freePort';
import { prepareDeviceSigningAsync } from './prepareDeviceSigning';
import { resolveDeviceAsync } from './resolveDevice';
import type { Command } from '../../../bin/cli';
import { assertArgs, assertWithOptionsArgs, getProjectRoot, printHelp } from '../../utils/args';
import { CommandError, logCmdError } from '../../utils/errors';
import { loadEnvFiles, setNodeEnv } from '../../utils/nodeEnv';
import { resolveStringOrBooleanArgsAsync } from '../../utils/resolveArgs';
import { logProjectLogsLocation } from '../hints';

const common = {
  '--help': Boolean,
  '-h': '--help',
  '--dev-client': Boolean,
  '--reset-cache': Boolean,
  '--no-build-cache': Boolean,
  '--no-install': Boolean,
  '--variant': String,
} as const;
const flagsFor = (args: ReturnType<typeof assertArgs>, flags: string[]) =>
  flags.filter((flag) => args[flag]);

function resolveProject(args: ReturnType<typeof assertArgs>, development = false) {
  const root = getProjectRoot(args);
  setNodeEnv(development || args['--dev-client'] ? 'development' : 'production');
  loadEnvFiles(root);
  return root;
}

function variantFlags(args: ReturnType<typeof assertArgs>) {
  const variant: string = args['--variant'] ?? 'debug';
  if (!['debug', 'debugOptimized', 'release'].includes(variant)) {
    throw new CommandError('BAD_ARGS', 'Use --variant debug, debugOptimized or release.');
  }
  if (variant === 'release' && args['--dev-client']) {
    throw new CommandError('BAD_ARGS', 'A Release build cannot include the development launcher.');
  }
  if (args['--no-build-cache'] && args['--build-cache']) {
    throw new CommandError('BAD_ARGS', 'Choose either --build-cache or --no-build-cache.');
  }
  return [
    ...(args['--variant'] ? ['--variant=' + variant] : []),
    ...flagsFor(args, ['--no-build-cache', '--no-install']),
  ];
}

export const expoRunHarmony: Command = async (argv) => {
  const spec = {
    ...common,
    '--port': Number,
    '-p': '--port',
    '--no-bundler': Boolean,
    '--embedded': Boolean,
    '--binary': String,
    '--app-id': String,
  } as const;
  const args = assertWithOptionsArgs(spec, { argv, permissive: true });
  if (args['--help'])
    return printHelp(
      'Run on a HarmonyOS device or automatically start a DevEco emulator',
      'npx expo run:harmony [path]',
      [
        '--variant <name>   debug (default), debugOptimized or release',
        '-d, --device [id]  Select a device, hdc ID or DevEco emulator name',
        '--binary <path>    Install an existing .hap instead of compiling',
        '--app-id <id>      Application bundle name to launch',
        '--no-build-cache   Rebuild without incremental native compilation',
        '--no-install       Skip installing OHPM dependencies',
        '-p, --port <port>  Metro port (default: first free port from 8081)',
        '--no-bundler       Connect to an existing HarmonyOS Metro server',
        '--dev-client       Include the development launcher',
        '--reset-cache      Reset the Metro cache',
      ].join('\n')
    );
  try {
    const project = argv?.[0] && !argv[0].startsWith('-') ? argv[0] : undefined;
    const parsed = await resolveStringOrBooleanArgsAsync(
      project ? argv!.slice(1) : (argv ?? []),
      spec,
      { '--device': Boolean, '-d': '--device' }
    );
    args._ = [project ?? parsed.projectRoot];
    const variant = variantFlags(args);
    const release = args['--variant'] === 'release';
    // Preserve the old offline debug command without introducing a second public build mode.
    const embedded = release || !!args['--embedded'];
    const port = args['--port'];
    if (port != null && (!Number.isInteger(port) || port < 1 || port > 65535)) {
      throw new CommandError('BAD_ARGS', 'Choose a Metro port between 1 and 65535.');
    }
    if (embedded && port != null) {
      throw new CommandError('BAD_ARGS', 'An offline build does not use a Metro port.');
    }
    if (!embedded && args['--no-bundler'] && args['--reset-cache']) {
      throw new CommandError('BAD_ARGS', 'Reset the cache when starting Metro.');
    }
    const root = resolveProject(args, !embedded);
    const flags = [...flagsFor(args, ['--dev-client', '--reset-cache']), ...variant];
    if (!args['--binary'])
      require('./companion.cjs').sync(root, { noInstall: !!args['--no-install'] });
    let device = await resolveDeviceAsync(parsed.args['--device']);
    if (!device.emulator && !args['--binary']) {
      if ((await prepareDeviceSigningAsync(root, release)) === 'emulator') {
        device = await resolveDeviceAsync(undefined, true);
      }
    }
    flags.push('--device=' + device.id);
    if (device.emulator) flags.push('--emulator');
    if (device.abi && device.abi !== 'arm64-v8a') flags.push('--abi=' + device.abi);
    if (args['--binary']) flags.push('--binary=' + path.resolve(args['--binary']));
    if (args['--app-id']) flags.push('--app-id=' + args['--app-id']);
    if (embedded) return await executeHarmony(root, 'run', flags);

    // Android and Harmony use different InitializeCore and module resolvers.
    // Never silently reuse Android's server even when it serves this project.
    process.env.EXPO_METRO_TARGET = 'harmony';
    const metroPort = port ?? (args['--no-bundler'] ? 8081 : await getHarmonyPortAsync(8081));
    process.env.RCT_METRO_PORT = String(metroPort);
    let manager;
    if (!args['--no-bundler']) {
      const { startBundlerAsync } = require('../startBundler') as typeof import('../startBundler');
      manager = await startBundlerAsync(root, {
        port: metroPort,
        hostType: 'localhost',
        resetDevServer: !!args['--reset-cache'],
      });
    }
    try {
      await executeHarmony(root, 'run', [...flags, '--metro-port=' + metroPort]);
    } catch (error) {
      await manager?.stopAsync();
      throw error;
    }
    if (manager) {
      require('./metro.cjs').watchMetroPort(manager.getDefaultDevServer().getInstance(), {
        target: device.id,
      });
      logProjectLogsLocation();
    }
  } catch (error) {
    logCmdError(error);
  }
};

export const expoBuildHarmony: Command = async (argv) => {
  const args = assertArgs(
    {
      ...common,
      '--sign': Boolean,
      '--build-cache': Boolean,
      '--module': String,
      '--prepare-only': Boolean,
      '--bundle': Boolean,
    },
    argv
  );
  if (args['--help'])
    return printHelp(
      'Build a HarmonyOS HAP or a native module HAR',
      'npx expo build:harmony [path]',
      [
        '--sign            Sign the application using the project signing config',
        '--variant <name>  debug (default), debugOptimized or release',
        '--no-install      Skip installing OHPM dependencies',
        '--no-build-cache  Rebuild without incremental native compilation',
        '--build-cache     Reuse matching unsigned builds',
        '--dev-client      Build a development client',
        '--reset-cache     Reset the Metro cache',
        '--module <name>   Build one native module instead of the application',
        '--prepare-only    Prepare the application host without compiling',
        '--bundle          Include the JavaScript bundle with --prepare-only',
      ].join('\n')
    );
  try {
    const root = resolveProject(args);
    require('./companion.cjs').sync(root, { noInstall: !!args['--no-install'] });
    const flags = flagsFor(args, [
      '--sign',
      '--build-cache',
      '--dev-client',
      '--reset-cache',
      '--prepare-only',
      '--bundle',
    ]);
    flags.push(...variantFlags(args));
    if (args['--module'] !== undefined) {
      const name = args['--module'] as string;
      if (flags.length || !name || name.startsWith('-'))
        throw new CommandError('BAD_ARGS', 'Use --module <name> without application build flags.');
      await executeHarmony(root, 'module', [name]);
    } else if (args['--prepare-only']) {
      if (
        args['--sign'] ||
        args['--build-cache'] ||
        args['--reset-cache'] ||
        args['--variant'] ||
        args['--no-install'] ||
        args['--no-build-cache']
      )
        throw new CommandError(
          'BAD_ARGS',
          '--prepare-only only supports --bundle and --dev-client.'
        );
      await executeHarmony(root, 'prepare', flagsFor(args, ['--dev-client', '--bundle']));
    } else {
      if (args['--bundle'] || (args['--sign'] && args['--build-cache']))
        throw new CommandError(
          'BAD_ARGS',
          '--bundle requires --prepare-only, and --build-cache requires an unsigned build.'
        );
      await executeHarmony(root, 'build', flags);
    }
  } catch (error) {
    logCmdError(error);
  }
};

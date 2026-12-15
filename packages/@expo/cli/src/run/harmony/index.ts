import type { Command } from '../../../bin/cli';
import { executeHarmony } from './dispatch';
import { assertArgs, getProjectRoot, printHelp } from '../../utils/args';
import { CommandError, logCmdError } from '../../utils/errors';
import { loadEnvFiles, setNodeEnv } from '../../utils/nodeEnv';

const common = {
  '--help': Boolean,
  '-h': '--help',
  '--dev-client': Boolean,
  '--reset-cache': Boolean,
} as const;
const flagsFor = (args: ReturnType<typeof assertArgs>, flags: string[]) =>
  flags.filter((flag) => args[flag]);

function resolveProject(args: ReturnType<typeof assertArgs>) {
  const root = getProjectRoot(args);
  setNodeEnv(args['--dev-client'] ? 'development' : 'production');
  loadEnvFiles(root);
  return root;
}

export const expoRunHarmony: Command = async (argv) => {
  const args = assertArgs(common, argv);
  if (args['--help'])
    return printHelp(
      'Build, sign and launch on a connected HarmonyOS device',
      'npx expo run:harmony [path]',
      ['--dev-client   Build a development client', '--reset-cache  Reset the Metro cache'].join(
        '\n'
      )
    );
  try {
    const root = resolveProject(args);
    await executeHarmony(root, 'run', flagsFor(args, ['--dev-client', '--reset-cache']));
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
    const flags = flagsFor(args, [
      '--sign',
      '--build-cache',
      '--dev-client',
      '--reset-cache',
      '--prepare-only',
      '--bundle',
    ]);
    if (args['--module'] !== undefined) {
      const name = args['--module'] as string;
      if (flags.length || !name || name.startsWith('-'))
        throw new CommandError('BAD_ARGS', 'Use --module <name> without application build flags.');
      await executeHarmony(root, 'module', [name]);
    } else if (args['--prepare-only']) {
      if (args['--sign'] || args['--build-cache'] || args['--reset-cache'])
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

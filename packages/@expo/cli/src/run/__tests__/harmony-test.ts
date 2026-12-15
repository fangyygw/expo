import spawnAsync from '@expo/spawn-async';
import { vol } from 'memfs';
import path from 'node:path';

import { expoRunHarmony, expoBuildHarmony } from '../harmony';

jest.mock('../../utils/nodeEnv', () => ({ loadEnvFiles: jest.fn(), setNodeEnv: jest.fn() }));
jest.mock('../../utils/errors', () => ({
  ...jest.requireActual('../../utils/errors'),
  logCmdError: (error: Error) => {
    throw error;
  },
}));

afterEach(() => vol.reset());

const cli = path.resolve(__dirname, '../harmony/cli.cjs');

it('runs the CLI-owned worker in the requested app', async () => {
  const projectRoot = '/test app';
  vol.fromJSON({ [projectRoot + '/package.json']: '{}' });
  await expoRunHarmony([projectRoot, '--dev-client', '--reset-cache']);
  expect(spawnAsync).toHaveBeenCalledWith(
    process.execPath,
    [cli, 'run', '--dev-client', '--reset-cache'],
    { cwd: projectRoot, stdio: 'inherit' }
  );
});

it.each([
  [
    ['--module', 'my-sensor'],
    ['module', 'my-sensor'],
  ],
  [
    ['--sign', '--dev-client'],
    ['build', '--sign', '--dev-client'],
  ],
  [['--build-cache'], ['build', '--build-cache']],
  [
    ['--prepare-only', '--bundle'],
    ['prepare', '--bundle'],
  ],
])('build:harmony dispatches %j inside the CLI', async (args, expected) => {
  vol.fromJSON({ '/test app/package.json': '{}' });
  await expoBuildHarmony(['/test app', ...args]);
  expect(spawnAsync).toHaveBeenCalledWith(process.execPath, [cli, ...expected], {
    cwd: '/test app',
    stdio: 'inherit',
  });
});

it.each([
  ['--module', 'foo', '--sign'],
  ['--build-cache', '--sign'],
  ['--bundle'],
  ['--prepare-only', '--sign'],
])('rejects incompatible options before running %s', async (...args) => {
  vol.fromJSON({ '/test app/package.json': '{}' });
  await expect(expoBuildHarmony(['/test app', ...args])).rejects.toMatchObject({
    code: 'BAD_ARGS',
  });
  expect(spawnAsync).not.toHaveBeenCalled();
});

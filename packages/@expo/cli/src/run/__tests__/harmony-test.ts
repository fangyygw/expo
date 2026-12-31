import spawnAsync from '@expo/spawn-async';
import { vol } from 'memfs';
import path from 'node:path';

import { freePortAsync } from '../../utils/freeport';
import { expoRunHarmony, expoBuildHarmony } from '../harmony';
import { prepareDeviceSigningAsync } from '../harmony/prepareDeviceSigning';
import { resolveDeviceAsync } from '../harmony/resolveDevice';
import { startBundlerAsync } from '../startBundler';

jest.mock('../../utils/freeport', () => ({ freePortAsync: jest.fn(async () => 8082) }));
jest.mock('../harmony/resolveDevice', () => ({
  resolveDeviceAsync: jest.fn(async (id) => ({ id: id || 'usb', emulator: false })),
}));
jest.mock('../harmony/prepareDeviceSigning', () => ({ prepareDeviceSigningAsync: jest.fn() }));
jest.mock('../startBundler', () => ({ startBundlerAsync: jest.fn() }));
jest.mock('../hints', () => ({ logProjectLogsLocation: jest.fn() }));
jest.mock('../../utils/nodeEnv', () => ({ loadEnvFiles: jest.fn(), setNodeEnv: jest.fn() }));
jest.mock('../../utils/errors', () => ({
  ...jest.requireActual('../../utils/errors'),
  logCmdError: (error: Error) => {
    throw error;
  },
}));

const originalEnv = process.env;
beforeEach(() => {
  process.env = { ...originalEnv };
});
afterEach(() => {
  process.env = originalEnv;
  vol.reset();
  jest.clearAllMocks();
});

const cli = path.resolve(__dirname, '../harmony/cli.cjs');

it('runs the CLI-owned worker in the requested app', async () => {
  const projectRoot = '/test app';
  vol.fromJSON({ [projectRoot + '/package.json']: '{}' });
  await expoRunHarmony([projectRoot, '--dev-client', '--reset-cache']);
  expect(spawnAsync).toHaveBeenCalledWith(
    process.execPath,
    [cli, 'run', '--dev-client', '--reset-cache', '--device=usb', '--metro-port=8082'],
    { cwd: projectRoot, stdio: 'inherit' }
  );
  expect(startBundlerAsync).toHaveBeenCalledWith(projectRoot, {
    port: 8082,
    hostType: 'localhost',
    resetDevServer: true,
  });
});

it('keeps Harmony Metro running after installation, on a different port from Android', async () => {
  vol.fromJSON({ '/app/package.json': '{}' });
  const stopAsync = jest.fn();
  const getDefaultDevServer = jest.fn(() => ({ getInstance: () => null }));
  jest.mocked(startBundlerAsync).mockResolvedValueOnce({ stopAsync, getDefaultDevServer } as any);
  await expoRunHarmony(['/app']);
  expect(process.env.EXPO_METRO_TARGET).toBe('harmony');
  expect(freePortAsync).toHaveBeenCalledWith(8081, ['127.0.0.1', null, 'localhost']);
  expect(startBundlerAsync).toHaveBeenCalledWith('/app', {
    port: 8082,
    hostType: 'localhost',
    resetDevServer: false,
  });
  expect(spawnAsync).toHaveBeenCalledWith(
    process.execPath,
    [cli, 'run', '--device=usb', '--metro-port=8082'],
    expect.anything()
  );
  expect(stopAsync).not.toHaveBeenCalled();
});

it('closes its own Metro server if installation fails', async () => {
  vol.fromJSON({ '/app/package.json': '{}' });
  const stopAsync = jest.fn();
  jest.mocked(startBundlerAsync).mockResolvedValueOnce({ stopAsync } as any);
  jest.mocked(spawnAsync).mockRejectedValueOnce(new Error('install failed'));
  await expect(expoRunHarmony(['/app', '--port', '8111'])).rejects.toThrow('install failed');
  expect(stopAsync).toHaveBeenCalledTimes(1);
});

it.each([
  [['--embedded'], ['--device=usb']],
  [
    ['--variant', 'release'],
    ['--variant=release', '--device=usb'],
  ],
  [
    ['--variant', 'release', '--no-bundler', '--no-install', '--no-build-cache'],
    ['--variant=release', '--no-build-cache', '--no-install', '--device=usb'],
  ],
  [
    [
      '--variant',
      'release',
      '-d',
      'phone-1',
      '--app-id',
      'org.test.app',
      '--binary',
      '/tmp/app.hap',
    ],
    ['--variant=release', '--device=phone-1', '--binary=/tmp/app.hap', '--app-id=org.test.app'],
  ],
  [
    ['--no-bundler', '--port', '8100'],
    ['--device=usb', '--metro-port=8100'],
  ],
])('runs %j without starting Metro', async (args, flags) => {
  vol.fromJSON({ '/app/package.json': '{}' });
  await expoRunHarmony(['/app', ...args]);
  expect(startBundlerAsync).not.toHaveBeenCalled();
  expect(spawnAsync).toHaveBeenCalledWith(
    process.execPath,
    [cli, 'run', ...flags],
    expect.anything()
  );
});

it('uses the unsigned emulator build without requesting a certificate', async () => {
  vol.fromJSON({ '/app/package.json': '{}' });
  jest.mocked(resolveDeviceAsync).mockResolvedValueOnce({ id: '127.0.0.1:10111', emulator: true });
  await expoRunHarmony(['/app', '--device', 'Pura 90']);
  expect(resolveDeviceAsync).toHaveBeenCalledWith('Pura 90');
  expect(prepareDeviceSigningAsync).not.toHaveBeenCalled();
  expect(spawnAsync).toHaveBeenCalledWith(
    process.execPath,
    [cli, 'run', '--device=127.0.0.1:10111', '--emulator', '--metro-port=8082'],
    expect.anything()
  );
});

it('checks physical device signing before starting Metro and does not build on failure', async () => {
  vol.fromJSON({ '/app/package.json': '{}' });
  jest.mocked(prepareDeviceSigningAsync).mockRejectedValueOnce(new Error('signing cancelled'));
  await expect(expoRunHarmony(['/app'])).rejects.toThrow('signing cancelled');
  expect(startBundlerAsync).not.toHaveBeenCalled();
  expect(spawnAsync).not.toHaveBeenCalled();
});

it.each([
  ['--embedded', '--port', '8081'],
  ['--variant', 'unknown'],
  ['--variant', 'release', '--port', '8090'],
  ['--variant', 'release', '--dev-client'],
  ['--port', '65536'],
  ['--port', '2.4'],
  ['--no-bundler', '--reset-cache'],
])('rejects invalid run options %s', async (...args) => {
  await expect(expoRunHarmony(args)).rejects.toMatchObject({ code: 'BAD_ARGS' });
  expect(startBundlerAsync).not.toHaveBeenCalled();
  expect(spawnAsync).not.toHaveBeenCalled();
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
    ['--variant', 'release', '--sign'],
    ['build', '--sign', '--variant=release'],
  ],
  [
    ['--variant', 'debugOptimized'],
    ['build', '--variant=debugOptimized'],
  ],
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
  ['--module', 'foo', '--variant', 'release'],
  ['--build-cache', '--no-build-cache'],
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

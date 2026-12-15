import { vol } from 'memfs';
import { spawnSync } from 'node:child_process';

import { isInteractive } from '../../utils/interactive';
import { selectAsync } from '../../utils/prompts';
import { prepareDeviceSigningAsync } from '../harmony/prepareDeviceSigning';

const { findSigning } = require('../harmony/signing.cjs');
jest.mock('node:child_process', () => ({ spawnSync: jest.fn() }));
jest.mock('@expo/config', () => ({
  getConfig: () => ({ exp: { name: 'Test', harmony: { bundleName: 'org.test.demo' } } }),
}));
jest.mock('../../utils/interactive', () => ({ isInteractive: jest.fn() }));
jest.mock('../../utils/prompts', () => ({ selectAsync: jest.fn() }));
jest.mock('../harmony/build-hap.cjs', () => ({ hostDirectory: () => '/app/harmony' }));
jest.mock('../harmony/host-template.cjs', () => ({
  inspectOutput: () => ({ isDirectory: () => true }),
  prepareHostSkeleton: jest.fn(),
}));
jest.mock('../harmony/signing.cjs', () => ({
  findSigning: jest.fn(),
  autoProfile: () => '/app/.expo/harmony-signing/org.test.demo/build-profile.json5',
  instructions: 'Signing Configs',
}));

beforeEach(() => {
  jest.resetAllMocks();
  vol.fromJSON({ '/app/.expo/harmony-signing/org.test.demo/build-profile.json5': '{}' });
  jest.mocked(isInteractive).mockReturnValue(true);
  jest.mocked(spawnSync).mockReturnValue({ status: 0, stdout: '', stderr: '' } as any);
});
afterEach(() => vol.reset());
it('reuses configured signing without starting any external program', async () => {
  findSigning.mockReturnValueOnce({ name: 'test' });
  expect(await prepareDeviceSigningAsync('/app', false)).toBe('device');
  expect(selectAsync).not.toHaveBeenCalled();
  expect(spawnSync).not.toHaveBeenCalled();
});
it('never requests automatic signing in CI or for release builds', async () => {
  await expect(prepareDeviceSigningAsync('/app', true)).rejects.toThrow(/Signing Configs/);
  jest.mocked(isInteractive).mockReturnValue(false);
  await expect(prepareDeviceSigningAsync('/app', false)).rejects.toThrow(/Signing Configs/);
  expect(spawnSync).not.toHaveBeenCalled();
});
it('supports choosing an emulator without authorizing device registration', async () => {
  jest.mocked(selectAsync).mockResolvedValue('emulator');
  expect(await prepareDeviceSigningAsync('/app', false)).toBe('emulator');
  expect(spawnSync).toHaveBeenCalledTimes(1);
  expect(spawnSync).toHaveBeenCalledWith('devecocli', ['--version'], expect.anything());
});
it('performs login and debug signing only after opt-in and checks the result', async () => {
  jest.mocked(selectAsync).mockResolvedValue('auto');
  findSigning.mockReturnValueOnce(undefined).mockReturnValueOnce({ name: 'debug' });
  jest.mocked(spawnSync).mockImplementation(((_cmd: string, args: string[]) => ({
    status: 0,
    stdout: args.includes('status') ? 'Run devecocli auth login' : '',
    stderr: '',
  })) as typeof spawnSync);
  expect(await prepareDeviceSigningAsync('/app', false)).toBe('device');
  expect(jest.mocked(spawnSync).mock.calls.map((c) => c[1])).toEqual([
    ['--version'],
    ['auth', 'status'],
    ['auth', 'login'],
    ['signature', 'generate', '--product', 'default'],
  ]);
  expect(spawnSync).toHaveBeenLastCalledWith(
    'devecocli',
    expect.anything(),
    expect.objectContaining({ cwd: '/app/.expo/harmony-signing/org.test.demo' })
  );
});

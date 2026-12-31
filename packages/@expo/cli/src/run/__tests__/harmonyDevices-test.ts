import { vol } from 'memfs';
import { execFileSync, spawn } from 'node:child_process';

import { selectAsync } from '../../utils/prompts';
import {
  emulatorProgram,
  parseVirtualDevices,
  resolveDeviceAsync,
} from '../harmony/resolveDevice';

jest.mock('node:child_process', () => ({ execFileSync: jest.fn(), spawn: jest.fn() }));
jest.mock('node:timers/promises', () => ({ setTimeout: jest.fn(async () => {}) }));
jest.mock('../../utils/freeport', () => ({ freePortAsync: jest.fn(async () => 12345) }));
jest.mock('../../utils/prompts', () => ({ selectAsync: jest.fn() }));

const details = [
  { name: 'Tablet', deviceType: 'tablet', 'hw.cpu.arch': 'arm64', 'os.apiVersion': '24' },
  { name: 'Old', deviceType: 'phone', 'hw.cpu.arch': 'arm64', 'os.apiVersion': '13' },
  { name: 'Intel', deviceType: 'phone', 'hw.cpu.arch': 'x86_64', 'os.apiVersion': '24' },
  {
    name: 'My Phone',
    deviceType: 'phone',
    'hw.cpu.arch': 'arm64',
    'os.apiVersion': '23',
    isRunning: 'false',
  },
];
const device = 'device-001 USB Connected localhost hdc';
const virtual = '127.0.0.1:12345 TCP Connected localhost hdc';
function simulate(lines: string, instances = details) {
  jest.mocked(execFileSync).mockImplementation(((program: string, args: string[]) => {
    if (program !== 'hdc') return JSON.stringify(instances);
    if (args[0] === 'list') return lines;
    if (args.at(-1) === 'const.product.model') return 'emulator\r\n';
    if (args.at(-1) === 'bootevent.boot.completed') return 'true\n';
    throw Error('Unexpected command');
  }) as typeof execFileSync);
  jest.mocked(spawn).mockReturnValue({ unref: jest.fn(), once: jest.fn(), exitCode: null } as any);
}
const env = process.env;
beforeEach(() => {
  process.env = { ...env, DEVECO_STUDIO_HOME: '/devstudio' };
  vol.fromJSON({ '/devstudio/tools/emulator/Emulator': '' });
});
afterEach(() => {
  process.env = env;
  vol.reset();
  jest.clearAllMocks();
});
it('automatically boots a compatible ARM64 phone when no targets are connected', async () => {
  simulate('127.0.0.1:11111 TCP Offline localhost hdc\r\n[Empty]');
  expect(parseVirtualDevices(JSON.stringify(details)).map((d) => d.name)).toEqual([
    'My Phone',
    'Tablet',
  ]);
  await expect(resolveDeviceAsync()).resolves.toEqual({ id: '127.0.0.1:12345', emulator: true });
  expect(spawn).toHaveBeenCalledWith(
    '/devstudio/tools/emulator/Emulator',
    ['-hvd', 'My Phone', '-hdcPort', '12345'],
    expect.objectContaining({ detached: true })
  );
});
it('prefers a physical device over a running emulator', async () => {
  simulate(virtual + '\r\n' + device);
  await expect(resolveDeviceAsync()).resolves.toEqual({ id: 'device-001', emulator: false });
  await expect(resolveDeviceAsync('127.0.0.1:12345')).resolves.toMatchObject({ emulator: true });
  await expect(resolveDeviceAsync(undefined, true)).resolves.toMatchObject({ emulator: true });
  expect(spawn).not.toHaveBeenCalled();
});
it('offers stopped emulators from --device and starts the selected one', async () => {
  simulate(device);
  jest.mocked(selectAsync).mockResolvedValue('My Phone');
  await expect(resolveDeviceAsync(true)).resolves.toMatchObject({ emulator: true });
  expect(selectAsync).toHaveBeenCalledWith(
    expect.any(String),
    expect.arrayContaining([expect.objectContaining({ value: 'My Phone' })])
  );
});
it('will not silently substitute another target', async () => {
  simulate(device);
  await expect(resolveDeviceAsync('unavailable')).rejects.toThrow(/Device unavailable/);
  expect(spawn).not.toHaveBeenCalled();
});
it('directs a user without any virtual devices to Device Manager', async () => {
  simulate('[Empty]', []);
  await expect(resolveDeviceAsync()).rejects.toThrow(/Device Manager/);
});
it('selects x86_64 emulators on x64 hosts (e.g. Windows PCs) and detects x86_64 ABI on running emulators', async () => {
  expect(parseVirtualDevices(JSON.stringify(details), 'x64').map((d) => [d.name, d.abi])).toEqual([
    ['Intel', 'x86_64'],
  ]);
  jest.mocked(execFileSync).mockImplementation(((program: string, args: string[]) => {
    if (program !== 'hdc') return JSON.stringify(details);
    if (args[0] === 'list') return virtual;
    if (args.at(-1) === 'const.product.model') return 'emulator\r\n';
    if (args.at(-1) === 'const.product.cpu.abilist') return 'x86_64\r\n';
    throw Error('Unexpected command');
  }) as typeof execFileSync);
  await expect(resolveDeviceAsync()).resolves.toEqual({
    id: '127.0.0.1:12345',
    emulator: true,
    abi: 'x86_64',
  });
});
it('locates DevEco Emulator from PATH tool directories such as hvigorw or hdc', () => {
  vol.fromJSON({
    '/custom-deveco/tools/hvigor/bin/hvigorw.bat': '',
    '/custom-deveco/tools/emulator/Emulator.exe': '',
  });
  expect(
    emulatorProgram({ PATH: '"/custom-deveco/tools/hvigor/bin"' }, 'win32')
  ).toBe('/custom-deveco/tools/emulator/Emulator.exe');

  vol.reset();
  vol.fromJSON({
    '/custom-deveco2/sdk/default/openharmony/toolchains/hdc.exe': '',
    '/custom-deveco2/tools/emulator/Emulator.exe': '',
  });
  expect(
    emulatorProgram({ Path: '/custom-deveco2/sdk/default/openharmony/toolchains' }, 'win32')
  ).toBe('/custom-deveco2/tools/emulator/Emulator.exe');
});
it('reports discovered incompatible emulators when none satisfy API 21+ and host architecture', async () => {
  simulate('[Empty]', [
    { name: 'OldPhone', deviceType: 'phone', 'hw.cpu.arch': 'arm64', 'os.apiVersion': '20' },
  ]);
  await expect(resolveDeviceAsync()).rejects.toThrow(/OldPhone \(API 20, arm64\)/);
});

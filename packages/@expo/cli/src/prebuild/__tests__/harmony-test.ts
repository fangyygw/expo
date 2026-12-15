import { getConfig } from '@expo/config';
import spawnAsync from '@expo/spawn-async';
import { vol } from 'memfs';
import fs from 'node:fs';
import path from 'node:path';

import { expoPrebuild } from '..';
import { resolvePrebuildTargets } from '../harmony';

jest.mock('@expo/config', () => ({ getConfig: jest.fn() }));
jest.mock('../../utils/nodeEnv', () => ({ setNodeEnv: jest.fn(), loadEnvFiles: jest.fn() }));
jest.mock('../../utils/errors', () => ({
  ...jest.requireActual('../../utils/errors'),
  logCmdError: (error: Error) => {
    throw error;
  },
}));

const projectRoot = path.resolve('/test application');
const cli = path.resolve(__dirname, '../../run/harmony/cli.cjs');
const marker = path.join(projectRoot, 'harmony/.expo-rnoh-generated');

beforeEach(() => {
  vol.fromJSON({ 'package.json': '{}' }, projectRoot);
  jest.mocked(getConfig).mockReturnValue({
    exp: { platforms: [] },
    rootConfig: { expo: { platforms: ['harmony'] } },
  } as ReturnType<typeof getConfig>);
});
afterEach(() => vol.reset());

function expectToolCall(...flags: string[]) {
  expect(spawnAsync).toHaveBeenCalledTimes(1);
  expect(spawnAsync).toHaveBeenCalledWith(process.execPath, [cli, 'prebuild', ...flags], {
    cwd: projectRoot,
    stdio: 'inherit',
  });
}

it.each(['--platform', '-p'])('routes %s harmony directly to the CLI worker', async (flag) => {
  await expoPrebuild([flag, 'harmony', projectRoot]);
  expectToolCall();
  expect(getConfig).not.toHaveBeenCalled();
});

it('uses the raw static Harmony-only declaration when SDK defaults filtered the platform out', async () => {
  await expoPrebuild([projectRoot, '--no-install', '--dev-client']);
  expectToolCall('--no-install', '--dev-client');
  expect(getConfig).toHaveBeenCalledWith(projectRoot, {
    skipPlugins: true,
    skipSDKVersionRequirement: true,
  });
});

it('respects a dynamic Harmony config without a standalone builder', async () => {
  jest.mocked(getConfig).mockReturnValue({
    dynamicConfigPath: 'app.config.ts',
    exp: { platforms: ['harmony'] },
    rootConfig: { expo: { platforms: ['ios'] } },
  } as ReturnType<typeof getConfig>);
  await expoPrebuild([projectRoot, '--platform', 'all', '--no-clean']);
  expectToolCall();
});

it('isolates explicit mobile targets and includes both builders for mixed projects', () => {
  expect(resolvePrebuildTargets(projectRoot, 'ios')).toEqual({ mobile: true, harmony: false });
  expect(resolvePrebuildTargets(projectRoot, 'android')).toEqual({ mobile: true, harmony: false });
  jest.mocked(getConfig).mockReturnValue({
    dynamicConfigPath: 'app.config.js',
    exp: { platforms: ['harmony', 'android'] },
    rootConfig: { expo: { platforms: ['harmony'] } },
  } as ReturnType<typeof getConfig>);
  expect(resolvePrebuildTargets(projectRoot, 'all')).toEqual({ mobile: true, harmony: true });
  expect(spawnAsync).not.toHaveBeenCalled();
});

it('only forwards explicit clean for an owned directory and does no deletion itself', async () => {
  vol.fromJSON(
    { [marker]: 'create-expo\n', 'ios/keep': 'ios', 'android/keep': 'android' },
    projectRoot
  );
  const before = vol.toJSON();
  await expoPrebuild([projectRoot, '-p', 'harmony', '--dev-client', '--clean', '--no-install']);
  expectToolCall('--no-install', '--dev-client', '--clean');
  expect(vol.toJSON()).toEqual(before);
});

it('allows --clean on first creation with no previous directory', async () => {
  await expoPrebuild([projectRoot, '-p', 'harmony', '--clean']);
  expectToolCall('--clean');
});

it.each(['missing', 'invalid', 'linked marker', 'linked directory'])(
  'rejects --clean with %s ownership',
  async (scenario) => {
    const dir = path.join(projectRoot, 'harmony');
    if (scenario === 'linked directory') {
      vol.fromJSON({ 'separate/.expo-rnoh-generated': 'create-expo\n' }, projectRoot);
      fs.symlinkSync(path.join(projectRoot, 'separate'), dir, 'dir');
    } else {
      vol.fromJSON({ 'harmony/entry/manual.ets': 'mine' }, projectRoot);
      if (scenario === 'invalid') fs.writeFileSync(marker, 'other');
      if (scenario === 'linked marker') {
        vol.fromJSON({ 'separate/marker': 'create-expo\n' }, projectRoot);
        fs.symlinkSync(path.join(projectRoot, 'separate/marker'), marker);
      }
    }
    await expect(expoPrebuild([projectRoot, '-p', 'harmony', '--clean'])).rejects.toThrow(
      /unmanaged/
    );
    expect(spawnAsync).not.toHaveBeenCalled();
    if (scenario !== 'linked directory')
      expect(fs.readFileSync(path.join(dir, 'entry/manual.ets'), 'utf8')).toBe('mine');
  }
);

it.each([
  ['--template', './template.tgz'],
  ['-t', './template.tgz'],
  ['--skip-dependency-update', 'react'],
  ['--npm'],
  ['--clean', '--no-clean'],
])('rejects unsupported or conflicting option %s before invoking tools', async (...flags) => {
  await expect(expoPrebuild([projectRoot, '-p', 'harmony', ...flags])).rejects.toMatchObject({
    code: 'BAD_ARGS',
  });
  expect(spawnAsync).not.toHaveBeenCalled();
});

it('ignores an old project-local tools package and uses the current CLI', async () => {
  vol.fromJSON({ 'node_modules/harmony-tools/cli.cjs': 'unused' }, projectRoot);
  await expoPrebuild([projectRoot, '-p', 'harmony']);
  expectToolCall();
});

it('propagates a rejected generation instead of falling back to Android or iOS', async () => {
  jest.mocked(spawnAsync).mockImplementationOnce(() => {
    throw new Error('changed native file');
  });
  await expect(expoPrebuild([projectRoot, '--no-install'])).rejects.toThrow(/changed native file/);
  expectToolCall('--no-install');
});

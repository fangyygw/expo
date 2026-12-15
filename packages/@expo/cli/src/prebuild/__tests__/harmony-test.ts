import { getConfig } from '@expo/config';
import spawnAsync from '@expo/spawn-async';
import { vol } from 'memfs';
import fs from 'node:fs';
import path from 'node:path';

import { expoPrebuild } from '..';
import { isHarmonyPrebuild } from '../harmony';

jest.mock('@expo/config', () => ({ getConfig: jest.fn() }));
jest.mock('../../utils/nodeEnv', () => ({ setNodeEnv: jest.fn(), loadEnvFiles: jest.fn() }));
jest.mock('../../utils/errors', () => ({
  ...jest.requireActual('../../utils/errors'),
  logCmdError: (error: Error) => {
    throw error;
  },
}));

const projectRoot = path.resolve('/test application');
const cli = path.join(projectRoot, 'node_modules/harmony-tools/cli.cjs');
const marker = path.join(projectRoot, 'harmony/.expo-rnoh-generated');

beforeEach(() => {
  vol.fromJSON({ 'node_modules/harmony-tools/cli.cjs': '', 'package.json': '{}' }, projectRoot);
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

it.each(['--platform', '-p'])('routes %s harmony directly to the installed tools', async (flag) => {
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

it('respects a dynamic Harmony config and allows a scoped tools dependency', async () => {
  jest.mocked(getConfig).mockReturnValue({
    dynamicConfigPath: 'app.config.ts',
    exp: { platforms: ['harmony'] },
    rootConfig: { expo: { platforms: ['ios'] } },
  } as ReturnType<typeof getConfig>);
  fs.unlinkSync(cli);
  const scoped = path.join(projectRoot, 'node_modules/@expo-rnoh/harmony-tools/cli.cjs');
  vol.fromJSON({ [scoped]: '' });
  await expoPrebuild([projectRoot, '--platform', 'all', '--no-clean']);
  expect(spawnAsync).toHaveBeenCalledWith(process.execPath, [scoped, 'prebuild'], {
    cwd: projectRoot,
    stdio: 'inherit',
  });
});

it('keeps explicit mobile and mixed projects on the existing native pipeline', () => {
  expect(isHarmonyPrebuild(projectRoot, 'ios')).toBe(false);
  expect(isHarmonyPrebuild(projectRoot, 'android')).toBe(false);
  jest.mocked(getConfig).mockReturnValue({
    dynamicConfigPath: 'app.config.js',
    exp: { platforms: ['harmony', 'android'] },
    rootConfig: { expo: { platforms: ['harmony'] } },
  } as ReturnType<typeof getConfig>);
  expect(isHarmonyPrebuild(projectRoot, 'all')).toBe(false);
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

it('reports a missing project-local tools package', async () => {
  fs.unlinkSync(cli);
  await expect(expoPrebuild([projectRoot, '-p', 'harmony'])).rejects.toThrow(
    /Install the matching @expo-rnoh\/harmony-tools/
  );
  expect(spawnAsync).not.toHaveBeenCalled();
});

it('propagates a rejected generation instead of falling back to Android or iOS', async () => {
  jest.mocked(spawnAsync).mockImplementationOnce(() => {
    throw new Error('changed native file');
  });
  await expect(expoPrebuild([projectRoot, '--no-install'])).rejects.toThrow(/changed native file/);
  expectToolCall('--no-install');
});

describe('source checkout Harmony tools', () => {
  const cliRoot = path.resolve(__dirname, '../../..');
  const workspace = path.resolve(cliRoot, '../../..');
  const tools = path.join(workspace, 'tools/harmony/cli.cjs');
  const template = path.join(cliRoot, 'local-template');
  const app = path.join(workspace, 'apps/expo-example');

  beforeEach(() => {
    vol.fromJSON(
      {
        'packages/@expo/cli/package.json': '{}',
        'templates/expo-template-bare-minimum/package.json': '{}',
        'pnpm-workspace.yaml': 'packages: [apps/*]',
        'apps/expo-example/package.json': '{}',
        'tools/harmony/cli.cjs': '',
      },
      workspace
    );
    fs.symlinkSync(path.join(workspace, 'templates/expo-template-bare-minimum'), template, 'dir');
  });

  it('falls back to the tools in the same source checkout', async () => {
    await expoPrebuild([app, '-p', 'harmony', '--no-install']);
    expect(spawnAsync).toHaveBeenCalledWith(process.execPath, [tools, 'prebuild', '--no-install'], {
      cwd: app,
      stdio: 'inherit',
    });
  });

  it.each(['harmony-tools', '@expo-rnoh/harmony-tools'])(
    'prefers installed %s over source tools',
    async (name) => {
      const local = path.join(app, 'node_modules', name, 'cli.cjs');
      vol.fromJSON({ [local]: '' });
      await expoPrebuild([app, '--platform', 'harmony']);
      expect(spawnAsync).toHaveBeenCalledWith(process.execPath, [local, 'prebuild'], {
        cwd: app,
        stdio: 'inherit',
      });
    }
  );

  it.each([
    'external',
    'sibling',
    'linked app',
    'published',
    'regular template',
    'foreign template',
    'linked tools',
  ])('never falls back for %s', async (scenario) => {
    let project = app;
    const external = workspace + '-unrelated';
    vol.fromJSON({ 'package.json': '{}', 'cli.cjs': '' }, external);
    if (scenario === 'external') {
      fs.unlinkSync(cli);
      project = projectRoot;
    } else if (scenario === 'sibling') {
      project = external;
    } else if (scenario === 'linked app') {
      project = path.join(workspace, 'apps/external');
      fs.symlinkSync(external, project, 'dir');
    } else if (scenario === 'linked tools') {
      fs.unlinkSync(tools);
      fs.symlinkSync(path.join(external, 'cli.cjs'), tools);
    } else {
      fs.unlinkSync(template);
      if (scenario === 'regular template') fs.mkdirSync(template);
      if (scenario === 'foreign template') fs.symlinkSync(external, template, 'dir');
    }
    await expect(expoPrebuild([project, '-p', 'harmony'])).rejects.toMatchObject({
      code: 'HARMONY_TOOLS_MISSING',
    });
    expect(spawnAsync).not.toHaveBeenCalled();
  });
});

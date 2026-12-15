import type { NodePackageManager } from '@expo/package-manager';
import spawnAsync from '@expo/spawn-async';
import { vol } from 'memfs';
import fs from 'node:fs';

import { parseHarmonyAlias } from '../../start/doctor/dependencies/harmonyVersions';
import { getVersionedDependenciesAsync } from '../../start/doctor/dependencies/validateDependenciesVersions';
import {
  applyHarmonyUpdatesAsync,
  checkHarmonyUpdatesAsync,
  newestRevision,
  resolveHarmonyInstallAsync,
} from '../harmonyUpdates';

const root = '/test-app';
const video = 'npm:@expo-rnoh/expo-video@57.0.5-oh.1';
const pm = 'npm:@expo-rnoh/package-manager@1.13.1-oh.1';
const sdk = 'npm:@expo-rnoh/expo@57.0.34-oh.1';
const manifest = root + '/package.json';
const lock = root + '/pnpm-lock.yaml';
const sdkVersion = '57.0.0';
const offline = process.env.EXPO_OFFLINE;
const npmOffline = process.env.npm_config_offline;
const pkg = {
  dependencies: { expo: sdk, 'expo-video': video },
  pnpm: { overrides: { expo: sdk, 'expo-video': video, '@expo/package-manager': pm, unused: '1' } },
};
function installedVideo(version: string) {
  fs.writeFileSync(
    root + '/node_modules/expo-video/package.json',
    JSON.stringify({ name: '@expo-rnoh/expo-video', version })
  );
}
beforeEach(() => {
  delete process.env.EXPO_OFFLINE;
  delete process.env.npm_config_offline;
  vol.reset();
  vol.fromJSON(
    {
      'package.json': JSON.stringify(pkg),
      'pnpm-lock.yaml': 'old lock',
      'node_modules/expo/package.json': JSON.stringify({
        name: '@expo-rnoh/expo',
        version: '57.0.34-oh.1',
        harmony: { alias: 'expo' },
        dependencies: { '@expo/package-manager': pm },
      }),
      'node_modules/expo/bundledNativeModules.json': JSON.stringify({
        expo: sdk,
        'expo-video': video,
        '@expo/package-manager': pm,
        'expo-image': 'npm:@expo-rnoh/expo-image@>=57.0.5-oh.1 <57.0.5',
      }),
      'node_modules/expo-video/package.json': '{}',
      'node_modules/expo/node_modules/@expo/package-manager/package.json': JSON.stringify({
        name: '@expo-rnoh/package-manager',
        version: '1.13.1-oh.1',
      }),
    },
    root
  );
  installedVideo('57.0.5-oh.1');
});
afterEach(() => {
  vol.reset();
  jest.mocked(spawnAsync).mockReset();
  if (offline === undefined) delete process.env.EXPO_OFFLINE;
  else process.env.EXPO_OFFLINE = offline;
  if (npmOffline === undefined) delete process.env.npm_config_offline;
  else process.env.npm_config_offline = npmOffline;
});

function registry(...versions: string[]) {
  jest.mocked(spawnAsync).mockResolvedValueOnce({
    stdout: JSON.stringify(versions.length === 1 ? versions[0] : versions),
    status: 0,
    output: [],
    stderr: '',
    signal: null,
    pid: 1,
  });
}

it('accepts old exact aliases, tilde aliases and new bounded aliases', () => {
  const expected = { target: '@expo-rnoh/expo-video', version: '57.0.5-oh.1' };
  for (const spec of [
    video,
    video.replace('@57', '@~57'),
    video.replace('@57', '@>=57') + ' <57.0.5',
  ]) {
    expect(parseHarmonyAlias(spec)).toEqual(expected);
  }
  expect(parseHarmonyAlias(video.replace('@57', '@>=57') + ' <58.0.0')).toBeUndefined();
  expect(parseHarmonyAlias('~' + video)).toBeUndefined();
});

it('orders revisions numerically without accepting a different upstream or prerelease', () => {
  const values = [
    '57.0.5-oh.10',
    '57.0.5-oh.2',
    '57.0.5-rc.2',
    '57.0.5',
    '57.0.6-oh.20',
    '58.0.5-oh.1',
    '57.0.5-oh.22.1',
  ];
  expect(newestRevision(values, '57.0.5-oh.1')).toBe('57.0.5-oh.10');
  expect(newestRevision(values, '57.0.5-oh.11')).toBeUndefined();
});

it('checks only installed packages and fixes direct and transitive pins together', async () => {
  registry('57.0.34-oh.1');
  registry('1.13.1-oh.1', '1.13.1-oh.2');
  registry('57.0.5-oh.1', '57.0.5-oh.2');
  const changes = await checkHarmonyUpdatesAsync(root, pkg, sdkVersion, [], []);
  expect(changes).toHaveLength(2);
  expect(jest.mocked(spawnAsync)).toHaveBeenCalledTimes(3);
  expect(changes[0]).toMatchObject({ packageName: '@expo/package-manager', transitive: true });
  expect(fs.readFileSync(manifest, 'utf8')).toBe(JSON.stringify(pkg));
  const manager = { lockFile: 'pnpm-lock.yaml', installAsync: jest.fn() };
  await applyHarmonyUpdatesAsync(root, manager as unknown as NodePackageManager, changes, []);
  expect(manager.installAsync).toHaveBeenCalledTimes(1);
  const result = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  expect(result.dependencies['expo-video']).toBe(video.replace('oh.1', 'oh.2'));
  expect(result.pnpm.overrides['expo-video']).toBe(result.dependencies['expo-video']);
  expect(result.pnpm.overrides['@expo/package-manager']).toBe(pm.replace('oh.1', 'oh.2'));
  expect(result.dependencies['@expo/package-manager']).toBeUndefined();
  expect(result.pnpm.overrides.unused).toBe('1');
});

it('does not downgrade a newer local revision on startup, check or install', async () => {
  installedVideo('57.0.5-oh.3');
  expect(await getVersionedDependenciesAsync(root, { sdkVersion }, pkg)).toEqual([]);
  expect(spawnAsync).not.toHaveBeenCalled();
  registry('57.0.5-oh.1', '57.0.5-oh.2');
  expect(await checkHarmonyUpdatesAsync(root, pkg, sdkVersion, ['expo-video'], [])).toEqual([]);
  registry('57.0.5-oh.2');
  const [change] = await resolveHarmonyInstallAsync(root, pkg, sdkVersion, ['expo-video'], false);
  expect(change?.expectedVersionOrRange).toBe(video.replace('oh.1', 'oh.3'));
});

it('skips excluded, workspace, local SDK and offline installs', async () => {
  const excluded = { ...pkg, expo: { install: { exclude: ['expo-video'] } } };
  expect(await checkHarmonyUpdatesAsync(root, excluded, sdkVersion, ['expo-video'], [])).toEqual(
    []
  );
  for (const expo of ['file:../sdk/expo.tgz', 'workspace:*']) {
    const other = { ...pkg, dependencies: { ...pkg.dependencies, expo } };
    expect(await checkHarmonyUpdatesAsync(root, other, sdkVersion, [], [])).toEqual([]);
    expect(
      await resolveHarmonyInstallAsync(root, other, sdkVersion, ['expo-video'], false)
    ).toEqual([]);
  }
  process.env.EXPO_OFFLINE = '1';
  expect(await checkHarmonyUpdatesAsync(root, pkg, sdkVersion, [], [])).toEqual([]);
  expect(spawnAsync).not.toHaveBeenCalled();
});

it('honors explicit revisions and rejects changing upstream releases', async () => {
  const [change] = await resolveHarmonyInstallAsync(
    root,
    pkg,
    sdkVersion,
    ['expo-video@57.0.5-oh.2'],
    false
  );
  expect(change?.expectedVersionOrRange).toBe(video.replace('oh.1', 'oh.2'));
  await expect(
    resolveHarmonyInstallAsync(root, pkg, sdkVersion, ['expo-video@57.0.6-oh.1'], false)
  ).rejects.toThrow(/57.0.5/);
  expect(spawnAsync).not.toHaveBeenCalled();
});

it('reports a failed registry lookup without writing files', async () => {
  jest.mocked(spawnAsync).mockRejectedValueOnce(new Error('registry unavailable'));
  await expect(checkHarmonyUpdatesAsync(root, pkg, sdkVersion, ['expo-video'], [])).rejects.toThrow(
    /registry/
  );
  expect(fs.readFileSync(manifest, 'utf8')).toBe(JSON.stringify(pkg));
});

it('restores the manifest and lockfile if installation fails', async () => {
  registry('57.0.5-oh.2');
  const changes = await checkHarmonyUpdatesAsync(root, pkg, sdkVersion, ['expo-video'], []);
  const manager = {
    lockFile: 'pnpm-lock.yaml',
    installAsync: async () => {
      fs.writeFileSync(lock, 'partial lock');
      throw new Error('install failed');
    },
  };
  await expect(
    applyHarmonyUpdatesAsync(root, manager as unknown as NodePackageManager, changes, [])
  ).rejects.toThrow(/install failed/);
  expect(fs.readFileSync(manifest, 'utf8')).toEqual(JSON.stringify(pkg));
  expect(fs.readFileSync(lock, 'utf8')).toBe('old lock');
});

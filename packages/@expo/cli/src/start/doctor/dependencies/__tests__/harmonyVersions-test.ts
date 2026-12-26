import { vol } from 'memfs';

import { getNativeModuleVersionsAsync } from '../../../../api/getNativeModuleVersions';
import { getVersionsAsync } from '../../../../api/getVersions';
import { getVersionedNativeModulesAsync } from '../bundledNativeModules';
import { getCombinedKnownVersionsAsync, getVersionedPackagesAsync } from '../getVersionedPackages';
import {
  getVersionedDependenciesAsync,
  validateDependenciesVersionsAsync,
} from '../validateDependenciesVersions';

jest.mock('../../../../api/getNativeModuleVersions', () => ({
  getNativeModuleVersionsAsync: jest.fn(),
}));
jest.mock('../../../../api/getVersions', () => ({ getVersionsAsync: jest.fn() }));

const projectRoot = '/harmony-project';
const sdkVersion = '57.0.0';
const pins = {
  expo: 'npm:@expo-rnoh/expo@57.0.34-oh.1',
  '@expo/config': 'npm:@expo-rnoh/config@57.0.12-oh.1',
  'expo-video': 'npm:@expo-rnoh/expo-video@57.0.5-oh.1',
  'react-native-reanimated': '4.2.1',
};
const originalOffline = process.env.EXPO_OFFLINE;
function setup(video = { name: '@expo-rnoh/expo-video', version: '57.0.5-oh.1' }) {
  vol.fromJSON(
    {
      'node_modules/expo/package.json': JSON.stringify({
        name: '@expo-rnoh/expo',
        version: '57.0.34-oh.1',
        harmony: { alias: 'expo' },
      }),
      'node_modules/expo/bundledNativeModules.json': JSON.stringify(pins),
      'node_modules/expo-video/package.json': JSON.stringify(video),
      'node_modules/@expo/config/package.json': JSON.stringify({
        name: '@expo-rnoh/config',
        version: '57.0.12-oh.1',
      }),
    },
    projectRoot
  );
}
beforeEach(() => {
  delete process.env.EXPO_OFFLINE;
  vol.reset();
  setup();
});
afterEach(() => {
  if (originalOffline == null) delete process.env.EXPO_OFFLINE;
  else process.env.EXPO_OFFLINE = originalOffline;
  expect(getNativeModuleVersionsAsync).not.toHaveBeenCalled();
  expect(getVersionsAsync).not.toHaveBeenCalled();
});
it('uses only the installed SDK for both remote version lookups', async () => {
  expect(await getVersionedNativeModulesAsync(projectRoot, sdkVersion)).toEqual(pins);
  expect(await getCombinedKnownVersionsAsync({ projectRoot, sdkVersion })).toMatchObject(pins);
});
it('resolves bare names, direct scoped names, explicit versions and unrelated packages', async () => {
  const { packages } = await getVersionedPackagesAsync(projectRoot, {
    pkg: {},
    sdkVersion,
    packages: [
      'expo-video',
      '@expo/config',
      '@expo-rnoh/config',
      'react-native-reanimated',
      'expo-video@57.0.4-oh.2',
      'local@file:./local',
      'other',
    ],
  });
  expect(packages).toEqual([
    'expo-video@npm:@expo-rnoh/expo-video@57.0.5-oh.1',
    '@expo/config@npm:@expo-rnoh/config@57.0.12-oh.1',
    '@expo-rnoh/config@57.0.12-oh.1',
    'react-native-reanimated@4.2.1',
    'expo-video@npm:@expo-rnoh/expo-video@57.0.4-oh.2',
    'local@file:./local',
    'other',
  ]);
});
it('preserves pnpm tarballs and workspace aliases without contacting npm', async () => {
  const local = 'file:../sdk/npm/video.tgz';
  const pkg = {
    dependencies: { expo: 'workspace:@expo-rnoh/expo@*' },
    pnpm: { overrides: { 'expo-video': local } },
  };
  const { packages } = await getVersionedPackagesAsync(projectRoot, {
    pkg,
    sdkVersion,
    packages: ['expo-video', '@expo/config'],
  });
  expect(packages).toEqual(['expo-video@' + local, '@expo/config@workspace:@expo-rnoh/config@*']);
});
it('checks aliases as semver even in offline mode', async () => {
  process.env.EXPO_OFFLINE = '1';
  expect(
    await validateDependenciesVersionsAsync(
      projectRoot,
      { sdkVersion },
      {
        dependencies: {
          expo: pins.expo,
          'expo-video': pins['expo-video'],
          '@expo/config': pins['@expo/config'],
        },
      }
    )
  ).toBe(true);
});
it.each([
  { name: 'expo-video', version: '57.0.5-oh.1' },
  { name: '@expo-rnoh/expo-video', version: '57.0.4-oh.1' },
  { name: 'expo-video', version: '57.0.5' },
])('fixes wrong identity or version with an npm alias: %j', async (installed) => {
  setup(installed);
  const pkg = { devDependencies: { 'expo-video': '*' } };
  expect(await getVersionedDependenciesAsync(projectRoot, { sdkVersion }, pkg)).toEqual([
    {
      packageName: 'expo-video',
      expectedVersionOrRange: pins['expo-video'],
      actualVersion: installed.version,
      packageType: 'devDependencies',
    },
  ]);
  expect(
    await getVersionedDependenciesAsync(
      projectRoot,
      { sdkVersion },
      { ...pkg, expo: { install: { exclude: ['expo-video'] } } }
    )
  ).toEqual([]);
});
it('fails closed if a Harmony SDK still ships the upstream version file', async () => {
  vol.fromJSON(
    { 'node_modules/expo/bundledNativeModules.json': '{"expo-video":"~57.0.5"}' },
    projectRoot
  );
  await expect(getCombinedKnownVersionsAsync({ projectRoot, sdkVersion })).rejects.toThrow(
    'Missing HarmonyOS SDK pins'
  );
});

describe('embedded Harmony companions', () => {
  const revision = '57.0.34-oh.7';
  beforeEach(() => {
    vol.fromJSON(
      {
        'node_modules/expo/package.json': JSON.stringify({
          name: '@expo-rnoh/expo',
          version: revision,
          harmony: { alias: 'expo', companion: 1 },
        }),
        'node_modules/expo/bundledNativeModules.json': JSON.stringify({
          'expo-sqlite': '~57.0.6',
          'react-native-reanimated': '~4.5.1',
        }),
        'node_modules/expo/harmony/catalog.json': JSON.stringify({
          schema: 1,
          modules: {
            expo: { name:'@expo-rnoh/expo',revision, version: '57.0.34' },
            'expo-sqlite': { name:'@expo-rnoh/expo-sqlite',revision: '57.0.6-oh.2', version: '57.0.6' },
            '@expo/log-box': { name:'@expo-rnoh/log-box',revision: '57.0.5-oh.2', version: '57.0.5' },
          },
        }),
        'node_modules/expo-sqlite/package.json': JSON.stringify({
          name: 'expo-sqlite',
          version: '57.0.7',
        }),
      },
      projectRoot
    );
  });
  it('targets the exact upstream version for both bare names and compatible ranges', async () => {
    const result = await getVersionedPackagesAsync(projectRoot, {
      sdkVersion,
      pkg: {},
      packages: [
        'expo-sqlite',
        'expo-sqlite@~57.0.6',
        '@expo/log-box',
        'react-native-reanimated',
        'unrelated',
      ],
    });
    expect(result.packages).toEqual([
      'expo-sqlite@57.0.6',
      'expo-sqlite@57.0.6',
      '@expo/log-box@57.0.5',
      'react-native-reanimated@~4.5.1',
      'unrelated',
    ]);
    expect((await getCombinedKnownVersionsAsync({ projectRoot, sdkVersion })).expo).toBe(
      'npm:@expo-rnoh/expo@' + revision
    );
  });
  it('rejects unsupported explicit patches before installing plugins', async () => {
    await expect(
      getVersionedPackagesAsync(projectRoot, {
        sdkVersion,
        pkg: {},
        packages: ['expo-sqlite@57.0.7'],
      })
    ).rejects.toThrow('expo-sqlite@57.0.6');
  });
  it('reports drift even when npm satisfied the bundled tilde range', async () => {
    expect(
      await getVersionedDependenciesAsync(
        projectRoot,
        { sdkVersion },
        { dependencies: { 'expo-sqlite': '~57.0.6' } }
      )
    ).toEqual([
      {
        packageType: 'dependencies',
        packageName: 'expo-sqlite',
        actualVersion: '57.0.7',
        expectedVersionOrRange: '57.0.6',
      },
    ]);
  });
});

import { ExpoConfig } from 'expo/config';
import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withMapsLocation from '../../../app.plugin.js';

describe('withMapsLocation (HarmonyOS)', () => {
  let tempRoot: string;
  let moduleJsonPath: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-maps-harmony-plugin-test-'));
    const entryMain = path.join(tempRoot, 'harmony/entry/src/main');
    await fs.mkdir(entryMain, { recursive: true });
    moduleJsonPath = path.join(entryMain, 'module.json5');
    await fs.writeFile(
      moduleJsonPath,
      JSON.stringify(
        {
          module: {
            name: 'entry',
            type: 'entry',
            mainElement: 'MainAbility',
            abilities: [
              {
                name: 'MainAbility',
                srcEntry: './ets/MainAbility.ets',
              },
            ],
            requestPermissions: [{ name: 'ohos.permission.INTERNET' }],
          },
        },
        null,
        2
      ) + '\n',
      'utf8'
    );
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it('adds HarmonyOS location permissions when requestLocationPermission is true', async () => {
    let config: ExpoConfig = {
      name: 'maps-test',
      slug: 'maps-test',
      _internal: { projectRoot: tempRoot },
    };

    config = withMapsLocation(config, { requestLocationPermission: true });
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      platforms: ['harmony'],
    });

    const written = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(written.module.requestPermissions).toEqual([
      { name: 'ohos.permission.INTERNET' },
      {
        name: 'ohos.permission.APPROXIMATELY_LOCATION',
        reason: '$string:expo_approximately_location',
        usedScene: { abilities: ['MainAbility'], when: 'inuse' },
      },
      {
        name: 'ohos.permission.LOCATION',
        reason: '$string:expo_location',
        usedScene: { abilities: ['MainAbility'], when: 'inuse' },
      },
    ]);

    const stringJsonPath = path.join(
      tempRoot,
      'harmony/entry/src/main/resources/base/element/string.json'
    );
    const strings = JSON.parse(await fs.readFile(stringJsonPath, 'utf8'));
    expect(strings.string).toEqual(
      expect.arrayContaining([
        { name: 'expo_approximately_location', value: 'Allow maps-test to access your location' },
        { name: 'expo_location', value: 'Allow maps-test to access your location' },
      ])
    );
  });

  it('honors custom locationPermission with global $(PRODUCT_NAME) replacement', async () => {
    let config: ExpoConfig = {
      name: 'GeoApp',
      slug: 'geo-app',
      _internal: { projectRoot: tempRoot },
    };

    config = withMapsLocation(config, {
      requestLocationPermission: true,
      locationPermission: '$(PRODUCT_NAME) uses location for $(PRODUCT_NAME) maps',
    });
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      platforms: ['harmony'],
    });

    const stringJsonPath = path.join(
      tempRoot,
      'harmony/entry/src/main/resources/base/element/string.json'
    );
    const strings = JSON.parse(await fs.readFile(stringJsonPath, 'utf8'));
    expect(strings.string).toEqual(
      expect.arrayContaining([
        {
          name: 'expo_approximately_location',
          value: 'GeoApp uses location for GeoApp maps',
        },
        {
          name: 'expo_location',
          value: 'GeoApp uses location for GeoApp maps',
        },
      ])
    );
  });

  it('does not add HarmonyOS location permissions when requestLocationPermission is false or omitted', async () => {
    let config: ExpoConfig = {
      name: 'maps-test',
      slug: 'maps-test',
      _internal: { projectRoot: tempRoot },
    };

    config = withMapsLocation(config, { requestLocationPermission: false });
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      platforms: ['harmony'],
    });

    const written = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(written.module.requestPermissions).toEqual([{ name: 'ohos.permission.INTERNET' }]);
  });

  it('is idempotent and preserves existing permission entries', async () => {
    await fs.writeFile(
      moduleJsonPath,
      JSON.stringify(
        {
          module: {
            name: 'entry',
            type: 'entry',
            mainElement: 'EntryAbility',
            abilities: [{ name: 'EntryAbility', srcEntry: './ets/EntryAbility.ets' }],
            requestPermissions: [
              { name: 'ohos.permission.LOCATION', reason: '$string:custom_reason' },
            ],
          },
        },
        null,
        2
      ) + '\n',
      'utf8'
    );

    let config: ExpoConfig = {
      name: 'maps-test',
      slug: 'maps-test',
      _internal: { projectRoot: tempRoot },
    };

    config = withMapsLocation(config, { requestLocationPermission: true });
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      platforms: ['harmony'],
    });

    const written = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(written.module.requestPermissions).toEqual([
      {
        name: 'ohos.permission.LOCATION',
        reason: '$string:custom_reason',
        usedScene: { abilities: ['EntryAbility'], when: 'inuse' },
      },
      {
        name: 'ohos.permission.APPROXIMATELY_LOCATION',
        reason: '$string:expo_approximately_location',
        usedScene: { abilities: ['EntryAbility'], when: 'inuse' },
      },
    ]);
  });
});

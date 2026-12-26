import { compileModsAsync, withHarmonyBaseMods } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withExpoImage from 'expo-image/app.plugin.js';

describe('withExpoImage (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-image-harmony-test-'));
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it('leaves HarmonyOS module.json5 untouched for default and iOS-only disableLibdav1d options', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    const initialModuleJson = {
      module: {
        name: 'entry',
        type: 'entry',
        requestPermissions: [{ name: 'ohos.permission.INTERNET' }],
      },
    };
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(moduleJsonPath, JSON.stringify(initialModuleJson, null, 2), 'utf8');

    const defaultConfig = withHarmonyBaseMods(withExpoImage({ name: 'test', slug: 'test' }));
    await compileModsAsync(defaultConfig, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    expect(JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'))).toEqual(initialModuleJson);

    const disabledConfig = withHarmonyBaseMods(
      withExpoImage({ name: 'test', slug: 'test' }, { disableLibdav1d: true })
    );
    await compileModsAsync(disabledConfig, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    expect(JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'))).toEqual(initialModuleJson);
  });

  it('preserves iOS PodfileProperties mod behavior for disableLibdav1d', async () => {
    const iosRoot = path.join(tempRoot, 'ios');
    const podfilePropertiesPath = path.join(iosRoot, 'Podfile.properties.json');
    await fs.mkdir(iosRoot, { recursive: true });
    await fs.writeFile(podfilePropertiesPath, JSON.stringify({}), 'utf8');

    const enabledConfig = withExpoImage({ name: 'test', slug: 'test' }, { disableLibdav1d: true });
    expect(enabledConfig.mods?.ios?.podfileProperties).toBeDefined();

    const result = await enabledConfig.mods!.ios!.podfileProperties!({
      ...enabledConfig,
      modRequest: {
        projectRoot: tempRoot,
        platformProjectRoot: iosRoot,
        modName: 'podfileProperties',
        platform: 'ios',
        introspect: false,
      },
      modResults: {},
      modRawConfig: { name: 'test', slug: 'test' },
    });

    expect(result.modResults['expo-image.disable-libdav1d']).toBe('true');
  });
});

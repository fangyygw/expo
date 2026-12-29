import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withImagePicker from '../../../app.plugin.js';

describe('withImagePicker (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-image-picker-harmony-test-'));
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it('adds CAMERA and MICROPHONE permissions with reason and usedScene by default', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(
      moduleJsonPath,
      JSON.stringify({ module: { mainElement: 'PickerAbility', requestPermissions: [] } }),
      'utf8'
    );

    const config = withImagePicker({ name: 'test', slug: 'test' }, {});
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const perms = result.module.requestPermissions;
    expect(perms).toContainEqual({
      name: 'ohos.permission.CAMERA',
      reason: '$string:expo_camera',
      usedScene: { abilities: ['PickerAbility'], when: 'inuse' },
    });
    expect(perms).toContainEqual({
      name: 'ohos.permission.MICROPHONE',
      reason: '$string:expo_microphone',
      usedScene: { abilities: ['PickerAbility'], when: 'inuse' },
    });
  });

  it('preserves existing permission entries and upserts custom strings replacing $(PRODUCT_NAME)', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    const stringJsonPath = path.join(
      harmonyRoot,
      'entry/src/main/resources/base/element/string.json'
    );
    await fs.mkdir(path.dirname(stringJsonPath), { recursive: true });
    const existingCamera = {
      name: 'ohos.permission.CAMERA',
      reason: '$string:custom_camera',
      usedScene: { abilities: ['OtherAbility'], when: 'always' },
    };
    await fs.writeFile(
      moduleJsonPath,
      JSON.stringify({ module: { mainElement: 'EntryAbility', requestPermissions: [existingCamera] } }),
      'utf8'
    );
    await fs.writeFile(
      stringJsonPath,
      JSON.stringify({ string: [{ name: 'app_name', value: 'PickerDemo' }] }),
      'utf8'
    );

    const config = withImagePicker(
      { name: 'PickerDemo', slug: 'picker-demo' },
      {
        cameraPermission: 'Allow $(PRODUCT_NAME) camera ($(PRODUCT_NAME))',
        microphonePermission: 'Allow $(PRODUCT_NAME) mic',
      }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(result.module.requestPermissions).toContainEqual(existingCamera);
    expect(result.module.requestPermissions).toContainEqual({
      name: 'ohos.permission.MICROPHONE',
      reason: '$string:expo_microphone',
      usedScene: { abilities: ['EntryAbility'], when: 'inuse' },
    });

    const strings = JSON.parse(await fs.readFile(stringJsonPath, 'utf8'));
    expect(strings.string).toEqual(
      expect.arrayContaining([
        { name: 'app_name', value: 'PickerDemo' },
        { name: 'expo_camera', value: 'Allow PickerDemo camera (PickerDemo)' },
        { name: 'expo_microphone', value: 'Allow PickerDemo mic' },
      ])
    );
  });

  it('omits disabled permissions', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(moduleJsonPath, JSON.stringify({ module: { requestPermissions: [] } }), 'utf8');

    const config = withImagePicker(
      { name: 'test', slug: 'test' },
      { cameraPermission: false, microphonePermission: false }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(result.module.requestPermissions).toEqual([]);
  });
});

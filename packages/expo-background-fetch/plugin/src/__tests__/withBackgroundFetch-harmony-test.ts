import officialPlugin from 'expo-background-fetch/app.plugin.js';
import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withBackgroundFetch from '../../../app.plugin.js';

describe('withBackgroundFetch (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-background-fetch-harmony-test-'));
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  async function setupHarmonyProject(initialModule?: Record<string, any>) {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(
      moduleJsonPath,
      JSON.stringify({
        module: initialModule ?? {
          mainElement: 'EntryAbility',
          abilities: [{ name: 'EntryAbility' }],
        },
      }),
      'utf8'
    );
    return { harmonyRoot, moduleJsonPath };
  }

  it('registers ExpoTaskExtension workScheduler extension ability in module.json5', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withBackgroundFetch({ name: 'test', slug: 'test' });
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(result.module.extensionAbilities).toEqual([
      {
        name: 'ExpoTaskExtension',
        type: 'workScheduler',
        srcEntry: './ets/ExpoTaskExtension.ets',
        exported: false,
      },
    ]);
    expect(result.module.requestPermissions).toBeUndefined();
    expect(result.module.abilities[0].backgroundModes).toBeUndefined();
  });

  it('deduplicates ExpoTaskExtension and preserves existing extensionAbilities', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject({
      mainElement: 'EntryAbility',
      abilities: [{ name: 'EntryAbility' }],
      extensionAbilities: [
        {
          name: 'ExpoTaskExtension',
          type: 'workScheduler',
          srcEntry: './ets/ExpoTaskExtension.ets',
          exported: false,
        },
        {
          name: 'ExpoFormExtension',
          type: 'form',
          srcEntry: './ets/ExpoFormExtension.ets',
          exported: true,
        },
      ],
    });

    const config = withBackgroundFetch({ name: 'test', slug: 'test' });
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const taskExtensions = result.module.extensionAbilities.filter(
      (item: { name: string }) => item.name === 'ExpoTaskExtension'
    );
    expect(taskExtensions).toHaveLength(1);
    expect(result.module.extensionAbilities).toHaveLength(2);
  });

  it('preserves Android permission and iOS Info.plist mods alongside Harmony mod', () => {
    const official = officialPlugin({ name: 'test', slug: 'test' });
    const ios=official.mods?.ios?.infoPlist;
    const android=official.mods?.android?.manifest;
    const config = withBackgroundFetch(official);
    expect(config.mods?.ios?.infoPlist).toBe(ios);
    expect(config.mods?.android?.manifest).toBe(android);
    expect(config.mods?.ios?.infoPlist).toBeDefined();
    expect(config.mods?.android?.manifest).toBeDefined();
    expect((config.mods as Record<string, any>)?.harmony?.moduleJson5).toBeDefined();
  });
});

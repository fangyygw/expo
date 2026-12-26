import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withTaskManager from '../../../app.plugin.js';

describe('withTaskManager (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-task-manager-harmony-test-'));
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

    const config = withTaskManager({ name: 'test', slug: 'test' });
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

  it('deduplicates ExpoTaskExtension and preserves other extensionAbilities', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject({
      mainElement: 'EntryAbility',
      abilities: [{ name: 'EntryAbility' }],
      extensionAbilities: [
        {
          name: 'ExpoTaskExtension',
          type: 'workScheduler',
          srcEntry: './ets/CustomTaskExtension.ets',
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

    const config = withTaskManager({ name: 'test', slug: 'test' });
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
    expect(taskExtensions[0].srcEntry).toBe('./ets/CustomTaskExtension.ets');
    expect(result.module.extensionAbilities).toHaveLength(2);
  });

  it('fills missing default fields on a partial ExpoTaskExtension entry', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject({
      mainElement: 'EntryAbility',
      abilities: [{ name: 'EntryAbility' }],
      extensionAbilities: [{ name: 'ExpoTaskExtension' }],
    });

    const config = withTaskManager({ name: 'test', slug: 'test' });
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
  });
});

import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withSensors from '../../../app.plugin.js';

describe('withSensors (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-sensors-harmony-test-'));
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
          requestPermissions: [],
        },
      }),
      'utf8'
    );
    return { harmonyRoot, moduleJsonPath };
  }

  it('adds ACCELEROMETER, GYROSCOPE, and ACTIVITY_MOTION permissions by default', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withSensors({ name: 'test', slug: 'test' }, {});
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(result.module.requestPermissions).toEqual(
      expect.arrayContaining([
        { name: 'ohos.permission.ACCELEROMETER' },
        { name: 'ohos.permission.GYROSCOPE' },
        {
          name: 'ohos.permission.ACTIVITY_MOTION',
          reason: '$string:expo_activity_motion',
          usedScene: { abilities: ['EntryAbility'], when: 'inuse' },
        },
      ])
    );
  });

  it('skips ACTIVITY_MOTION when motionPermission is false while keeping system sensor permissions', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withSensors({ name: 'test', slug: 'test' }, { motionPermission: false });
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).toContain('ohos.permission.ACCELEROMETER');
    expect(names).toContain('ohos.permission.GYROSCOPE');
    expect(names).not.toContain('ohos.permission.ACTIVITY_MOTION');
  });

  it('keeps ACTIVITY_MOTION with Harmony string resource when motionPermission is a custom string', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withSensors(
      { name: 'test', slug: 'test' },
      { motionPermission: 'Allow app to read motion activity.' }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(result.module.requestPermissions).toEqual(
      expect.arrayContaining([
        {
          name: 'ohos.permission.ACTIVITY_MOTION',
          reason: '$string:expo_activity_motion',
          usedScene: { abilities: ['EntryAbility'], when: 'inuse' },
        },
      ])
    );
  });

  it('deduplicates existing permissions and preserves custom reason and ability name', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject({
      mainElement: 'MainAbility',
      abilities: [{ name: 'MainAbility' }],
      requestPermissions: [
        { name: 'ohos.permission.ACCELEROMETER' },
        {
          name: 'ohos.permission.ACTIVITY_MOTION',
          reason: '$string:custom_motion_reason',
          usedScene: { abilities: ['MainAbility'], when: 'always' },
        },
      ],
    });

    const config = withSensors({ name: 'test', slug: 'test' }, {});
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const accelEntries = result.module.requestPermissions.filter(
      (p: { name: string }) => p.name === 'ohos.permission.ACCELEROMETER'
    );
    const motionEntries = result.module.requestPermissions.filter(
      (p: { name: string }) => p.name === 'ohos.permission.ACTIVITY_MOTION'
    );
    expect(accelEntries).toHaveLength(1);
    expect(motionEntries).toHaveLength(1);
    expect(motionEntries[0]).toEqual({
      name: 'ohos.permission.ACTIVITY_MOTION',
      reason: '$string:custom_motion_reason',
      usedScene: { abilities: ['MainAbility'], when: 'always' },
    });
  });
});

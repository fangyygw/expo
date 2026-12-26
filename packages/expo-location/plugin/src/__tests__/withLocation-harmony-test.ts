import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withLocation from '../../../app.plugin.js';

describe('withLocation (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-location-harmony-test-'));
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

  it('adds foreground location permissions with reason and usedScene by default', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withLocation({ name: 'test', slug: 'test' }, {});
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const perms = result.module.requestPermissions;
    expect(perms).toEqual(
      expect.arrayContaining([
        {
          name: 'ohos.permission.APPROXIMATELY_LOCATION',
          reason: '$string:expo_approximately_location',
          usedScene: { abilities: ['EntryAbility'], when: 'inuse' },
        },
        {
          name: 'ohos.permission.LOCATION',
          reason: '$string:expo_location',
          usedScene: { abilities: ['EntryAbility'], when: 'inuse' },
        },
      ])
    );
    const names = perms.map((p: { name: string }) => p.name);
    expect(names).not.toContain('ohos.permission.LOCATION_IN_BACKGROUND');
    expect(names).not.toContain('ohos.permission.KEEP_BACKGROUND_RUNNING');
    expect(names).not.toContain('ohos.permission.ACTIVITY_MOTION');
    expect(result.module.abilities[0].backgroundModes).toBeUndefined();
  });

  it('adds background location permissions and backgroundModes when isHarmonyBackgroundLocationEnabled is true', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withLocation(
      { name: 'test', slug: 'test' },
      { isHarmonyBackgroundLocationEnabled: true }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const perms = result.module.requestPermissions;
    expect(perms).toEqual(
      expect.arrayContaining([
        { name: 'ohos.permission.KEEP_BACKGROUND_RUNNING' },
        {
          name: 'ohos.permission.LOCATION_IN_BACKGROUND',
          reason: '$string:expo_background_location',
          usedScene: { abilities: ['EntryAbility'], when: 'always' },
        },
      ])
    );
    expect(result.module.abilities[0].backgroundModes).toEqual(['location']);
  });

  it('also enables Harmony background location when config.harmony.backgroundLocation is true', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withLocation(
      { name: 'test', slug: 'test', harmony: { backgroundLocation: true } } as any,
      {}
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).toContain('ohos.permission.KEEP_BACKGROUND_RUNNING');
    expect(names).toContain('ohos.permission.LOCATION_IN_BACKGROUND');
    expect(result.module.abilities[0].backgroundModes).toContain('location');
  });

  it('adds motion activity permission when isHarmonyMotionActivityEnabled is true', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withLocation(
      { name: 'test', slug: 'test' },
      { isHarmonyMotionActivityEnabled: true }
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
          reason: '$string:expo_location_motion',
          usedScene: { abilities: ['EntryAbility'], when: 'inuse' },
        },
      ])
    );
  });

  it('deduplicates existing permissions and preserves custom reason and existing backgroundModes', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject({
      mainElement: 'MainAbility',
      abilities: [{ name: 'MainAbility', backgroundModes: ['audioPlayback', 'location'] }],
      requestPermissions: [
        {
          name: 'ohos.permission.LOCATION',
          reason: '$string:custom_location_reason',
          usedScene: { abilities: ['MainAbility'], when: 'inuse' },
        },
      ],
    });

    const config = withLocation(
      { name: 'test', slug: 'test' },
      { isHarmonyBackgroundLocationEnabled: true }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const locationEntries = result.module.requestPermissions.filter(
      (p: { name: string }) => p.name === 'ohos.permission.LOCATION'
    );
    expect(locationEntries).toHaveLength(1);
    expect(locationEntries[0].reason).toBe('$string:custom_location_reason');
    expect(result.module.abilities[0].backgroundModes).toEqual(['audioPlayback', 'location']);
  });

  it.each([
    { isIosBackgroundLocationEnabled: true },
    { isAndroidBackgroundLocationEnabled: true },
    { isAndroidForegroundServiceEnabled: true },
  ])(
    'falls back to upstream background location flag %j when Harmony flag is undefined',
    async (props) => {
      const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

      const config = withLocation({ name: 'test', slug: 'test' }, props);
      await compileModsAsync(config, {
        projectRoot: tempRoot,
        harmonyProjectRoot: harmonyRoot,
        platforms: ['harmony'],
      });

      const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
      const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
      expect(names).toContain('ohos.permission.KEEP_BACKGROUND_RUNNING');
      expect(names).toContain('ohos.permission.LOCATION_IN_BACKGROUND');
      expect(result.module.abilities[0].backgroundModes).toEqual(['location']);
    }
  );

  it('falls back to isAndroidMotionActivityEnabled when isHarmonyMotionActivityEnabled is undefined', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withLocation(
      { name: 'test', slug: 'test' },
      { isAndroidMotionActivityEnabled: true }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).toContain('ohos.permission.ACTIVITY_MOTION');
  });

  it('lets explicit Harmony false flags override upstream and config.harmony flags', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withLocation(
      { name: 'test', slug: 'test', harmony: { backgroundLocation: true } } as any,
      {
        isHarmonyBackgroundLocationEnabled: false,
        isHarmonyMotionActivityEnabled: false,
        isIosBackgroundLocationEnabled: true,
        isAndroidBackgroundLocationEnabled: true,
        isAndroidForegroundServiceEnabled: true,
        isAndroidMotionActivityEnabled: true,
      }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).not.toContain('ohos.permission.KEEP_BACKGROUND_RUNNING');
    expect(names).not.toContain('ohos.permission.LOCATION_IN_BACKGROUND');
    expect(names).not.toContain('ohos.permission.ACTIVITY_MOTION');
    expect(result.module.abilities[0].backgroundModes).toBeUndefined();
  });

  it('lets explicit Harmony true flags override upstream false flags', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withLocation(
      { name: 'test', slug: 'test' },
      {
        isHarmonyBackgroundLocationEnabled: true,
        isHarmonyMotionActivityEnabled: true,
        isIosBackgroundLocationEnabled: false,
        isAndroidBackgroundLocationEnabled: false,
        isAndroidForegroundServiceEnabled: false,
        isAndroidMotionActivityEnabled: false,
      }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).toContain('ohos.permission.KEEP_BACKGROUND_RUNNING');
    expect(names).toContain('ohos.permission.LOCATION_IN_BACKGROUND');
    expect(names).toContain('ohos.permission.ACTIVITY_MOTION');
    expect(result.module.abilities[0].backgroundModes).toEqual(['location']);
  });
});

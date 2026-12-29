import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withCalendar from '../../../app.plugin.js';

describe('withCalendar (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-calendar-harmony-test-'));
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

  it('adds READ_CALENDAR and WRITE_CALENDAR permissions with reason and usedScene by default', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withCalendar({ name: 'test', slug: 'test' }, {});
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(result.module.requestPermissions).toEqual([
      {
        name: 'ohos.permission.READ_CALENDAR',
        reason: '$string:expo_read_calendar',
        usedScene: { abilities: ['EntryAbility'], when: 'inuse' },
      },
      {
        name: 'ohos.permission.WRITE_CALENDAR',
        reason: '$string:expo_write_calendar',
        usedScene: { abilities: ['EntryAbility'], when: 'inuse' },
      },
    ]);

    const stringJsonPath = path.join(
      harmonyRoot,
      'entry/src/main/resources/base/element/string.json'
    );
    const strings = JSON.parse(await fs.readFile(stringJsonPath, 'utf8'));
    expect(strings.string).toEqual(
      expect.arrayContaining([
        { name: 'expo_read_calendar', value: 'Allow test to access your calendars' },
        { name: 'expo_write_calendar', value: 'Allow test to access your calendars' },
      ])
    );
  });

  it('adds calendar permissions when custom calendarPermission string is provided and interpolates $(PRODUCT_NAME)', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withCalendar(
      { name: 'DemoApp', slug: 'test' },
      { calendarPermission: 'Allow $(PRODUCT_NAME) and $(PRODUCT_NAME) widgets to read calendars' }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).toEqual(['ohos.permission.READ_CALENDAR', 'ohos.permission.WRITE_CALENDAR']);

    const stringJsonPath = path.join(
      harmonyRoot,
      'entry/src/main/resources/base/element/string.json'
    );
    const strings = JSON.parse(await fs.readFile(stringJsonPath, 'utf8'));
    expect(strings.string).toEqual(
      expect.arrayContaining([
        {
          name: 'expo_read_calendar',
          value: 'Allow DemoApp and DemoApp widgets to read calendars',
        },
        {
          name: 'expo_write_calendar',
          value: 'Allow DemoApp and DemoApp widgets to read calendars',
        },
      ])
    );
  });

  it('skips HarmonyOS calendar permissions when calendarPermission is false', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withCalendar({ name: 'test', slug: 'test' }, { calendarPermission: false });
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(result.module.requestPermissions).toEqual([]);
  });

  it('respects writeOnlyAccess and writeOnlyCalendarPermission', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const disabledConfig = withCalendar(
      { name: 'test', slug: 'test' },
      { writeOnlyAccess: true, writeOnlyCalendarPermission: false }
    );
    await compileModsAsync(disabledConfig, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const disabledResult = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(disabledResult.module.requestPermissions).toEqual([]);

    const enabledConfig = withCalendar(
      { name: 'test', slug: 'test' },
      { writeOnlyAccess: true, writeOnlyCalendarPermission: 'Allow adding events' }
    );
    await compileModsAsync(enabledConfig, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const enabledResult = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = enabledResult.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).toEqual(['ohos.permission.READ_CALENDAR', 'ohos.permission.WRITE_CALENDAR']);
  });

  it('deduplicates existing permissions, preserves custom reason/usedScene, and fills missing metadata', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject({
      mainElement: 'CustomAbility',
      abilities: [{ name: 'CustomAbility' }],
      requestPermissions: [
        {
          name: 'ohos.permission.READ_CALENDAR',
          reason: '$string:custom_read_calendar',
          usedScene: { abilities: ['CustomAbility'], when: 'always' },
        },
        {
          name: 'ohos.permission.WRITE_CALENDAR',
        },
      ],
    });

    const config = withCalendar({ name: 'test', slug: 'test' }, {});
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(result.module.requestPermissions).toEqual([
      {
        name: 'ohos.permission.READ_CALENDAR',
        reason: '$string:custom_read_calendar',
        usedScene: { abilities: ['CustomAbility'], when: 'always' },
      },
      {
        name: 'ohos.permission.WRITE_CALENDAR',
        reason: '$string:expo_write_calendar',
        usedScene: { abilities: ['CustomAbility'], when: 'inuse' },
      },
    ]);
  });
});

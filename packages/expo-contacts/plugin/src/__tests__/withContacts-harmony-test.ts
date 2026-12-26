import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withContacts from '../../../app.plugin.js';

describe('withContacts (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-contacts-harmony-test-'));
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  async function setupHarmonyProject(initialModule?: Record<string, any>) {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    const stringJsonPath = path.join(
      harmonyRoot,
      'entry/src/main/resources/base/element/string.json'
    );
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
    return { harmonyRoot, moduleJsonPath, stringJsonPath };
  }

  it('adds READ_CONTACTS and WRITE_CONTACTS permissions with reason, usedScene, and string resources by default', async () => {
    const { harmonyRoot, moduleJsonPath, stringJsonPath } = await setupHarmonyProject();

    const config = withContacts({ name: 'MyApp', slug: 'my-app' }, {});
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(result.module.requestPermissions).toEqual(
      expect.arrayContaining([
        {
          name: 'ohos.permission.READ_CONTACTS',
          reason: '$string:expo_contacts_read_reason',
          usedScene: { abilities: ['EntryAbility'], when: 'inuse' },
        },
        {
          name: 'ohos.permission.WRITE_CONTACTS',
          reason: '$string:expo_contacts_write_reason',
          usedScene: { abilities: ['EntryAbility'], when: 'inuse' },
        },
      ])
    );

    const strings = JSON.parse(await fs.readFile(stringJsonPath, 'utf8'));
    expect(strings.string).toEqual(
      expect.arrayContaining([
        {
          name: 'expo_contacts_read_reason',
          value: 'Allow MyApp to access your contacts',
        },
        {
          name: 'expo_contacts_write_reason',
          value: 'Allow MyApp to access your contacts',
        },
      ])
    );
  });

  it('uses custom contactsPermission text with $(PRODUCT_NAME) interpolated', async () => {
    const { harmonyRoot, stringJsonPath } = await setupHarmonyProject();

    const config = withContacts(
      { name: 'DemoApp', slug: 'demo-app' },
      { contactsPermission: '$(PRODUCT_NAME) needs contacts to find friends' }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const strings = JSON.parse(await fs.readFile(stringJsonPath, 'utf8'));
    expect(strings.string).toEqual(
      expect.arrayContaining([
        {
          name: 'expo_contacts_read_reason',
          value: 'DemoApp needs contacts to find friends',
        },
        {
          name: 'expo_contacts_write_reason',
          value: 'DemoApp needs contacts to find friends',
        },
      ])
    );
  });

  it('skips HarmonyOS contacts permissions when contactsPermission is false', async () => {
    const { harmonyRoot, moduleJsonPath, stringJsonPath } = await setupHarmonyProject();

    const config = withContacts(
      { name: 'MyApp', slug: 'my-app' },
      { contactsPermission: false }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(result.module.requestPermissions).toEqual([]);
    await expect(fs.access(stringJsonPath)).rejects.toThrow();
  });

  it('deduplicates permissions, preserves custom reason/usedScene and existing strings, and resolves custom mainElement', async () => {
    const { harmonyRoot, moduleJsonPath, stringJsonPath } = await setupHarmonyProject({
      mainElement: 'MainAbility',
      abilities: [{ name: 'MainAbility' }],
      requestPermissions: [
        {
          name: 'ohos.permission.READ_CONTACTS',
          reason: '$string:custom_contacts_reason',
          usedScene: { abilities: ['MainAbility'], when: 'inuse' },
        },
      ],
    });

    await fs.mkdir(path.dirname(stringJsonPath), { recursive: true });
    await fs.writeFile(
      stringJsonPath,
      JSON.stringify({
        string: [{ name: 'app_name', value: 'MyApp' }],
      }),
      'utf8'
    );

    const config = withContacts({ name: 'MyApp', slug: 'my-app' }, {});
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const readEntries = result.module.requestPermissions.filter(
      (p: { name: string }) => p.name === 'ohos.permission.READ_CONTACTS'
    );
    expect(readEntries).toHaveLength(1);
    expect(readEntries[0]).toEqual({
      name: 'ohos.permission.READ_CONTACTS',
      reason: '$string:custom_contacts_reason',
      usedScene: { abilities: ['MainAbility'], when: 'inuse' },
    });

    const writeEntries = result.module.requestPermissions.filter(
      (p: { name: string }) => p.name === 'ohos.permission.WRITE_CONTACTS'
    );
    expect(writeEntries).toHaveLength(1);
    expect(writeEntries[0].usedScene).toEqual({ abilities: ['MainAbility'], when: 'inuse' });

    const strings = JSON.parse(await fs.readFile(stringJsonPath, 'utf8'));
    expect(strings.string).toEqual(
      expect.arrayContaining([{ name: 'app_name', value: 'MyApp' }])
    );
  });
});

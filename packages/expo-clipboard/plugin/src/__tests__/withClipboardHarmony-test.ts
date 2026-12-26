import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withClipboard from '../../../app.plugin.js';

describe('withClipboard (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-clipboard-harmony-test-'));
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  async function setupHarmonyProject() {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    const stringJsonPath = path.join(harmonyRoot, 'entry/src/main/resources/base/element/string.json');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(
      moduleJsonPath,
      JSON.stringify({
        module: {
          mainElement: 'EntryAbility',
          abilities: [{ name: 'EntryAbility' }],
          requestPermissions: [],
        },
      }),
      'utf8'
    );
    return { harmonyRoot, moduleJsonPath, stringJsonPath };
  }

  it('adds READ_PASTEBOARD permission and string resource by default', async () => {
    const { harmonyRoot, moduleJsonPath, stringJsonPath } = await setupHarmonyProject();

    const config = withClipboard({ name: 'DemoApp', slug: 'demo-app' }, {});
    expect(config.mods?.android).toBeUndefined();
    expect(config.mods?.ios).toBeUndefined();

    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(result.module.requestPermissions).toEqual([
      {
        name: 'ohos.permission.READ_PASTEBOARD',
        reason: '$string:expo_clipboard_read_reason',
        usedScene: { abilities: ['EntryAbility'], when: 'inuse' },
      },
    ]);

    const strings = JSON.parse(await fs.readFile(stringJsonPath, 'utf8'));
    expect(strings.string).toEqual([
      {
        name: 'expo_clipboard_read_reason',
        value: 'Allow DemoApp to read content from your clipboard.',
      },
    ]);
  });

  it('skips READ_PASTEBOARD when clipboardPermission is false', async () => {
    const { harmonyRoot, moduleJsonPath, stringJsonPath } = await setupHarmonyProject();

    const config = withClipboard(
      { name: 'DemoApp', slug: 'demo-app' },
      { clipboardPermission: false }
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
});

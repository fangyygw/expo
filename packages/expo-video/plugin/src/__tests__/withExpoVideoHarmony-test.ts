import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withExpoVideo from '../../../app.plugin.js';

describe('withExpoVideo (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-video-harmony-test-'));
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  async function setupHarmonyProject() {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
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
    return { harmonyRoot, moduleJsonPath };
  }

  it('adds KEEP_BACKGROUND_RUNNING and audioPlayback mode when supportsBackgroundPlayback is true', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withExpoVideo(
      { name: 'test', slug: 'test' },
      { supportsBackgroundPlayback: true }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).toContain('ohos.permission.KEEP_BACKGROUND_RUNNING');
    expect(result.module.abilities[0].backgroundModes).toContain('audioPlayback');
  });

  it('does not add background permissions or modes when supportsBackgroundPlayback is omitted or false', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withExpoVideo(
      { name: 'test', slug: 'test' },
      { supportsBackgroundPlayback: false, supportsPictureInPicture: true }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).not.toContain('ohos.permission.KEEP_BACKGROUND_RUNNING');
    expect(result.module.abilities[0].backgroundModes).toBeUndefined();
  });
});

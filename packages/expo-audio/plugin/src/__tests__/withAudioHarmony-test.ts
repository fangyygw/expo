import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withAudio from '../../../app.plugin.js';

describe('withAudio (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-audio-harmony-test-'));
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

  it('adds microphone permission and audioPlayback background mode by default', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withAudio({ name: 'test', slug: 'test' }, {});
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).toContain('ohos.permission.MICROPHONE');
    expect(result.module.requestPermissions).toContainEqual({
      name: 'ohos.permission.MICROPHONE',
      reason: '$string:expo_microphone',
      usedScene: { abilities: ['EntryAbility'], when: 'inuse' },
    });
    expect(names).toContain('ohos.permission.KEEP_BACKGROUND_RUNNING');
    expect(result.module.abilities[0].backgroundModes).toContain('audioPlayback');
  });

  it('adds audioRecording when enableBackgroundRecording is true and skips microphone when disabled', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withAudio(
      { name: 'test', slug: 'test' },
      {
        microphonePermission: false,
        enableBackgroundPlayback: false,
        enableBackgroundRecording: true,
      }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).not.toContain('ohos.permission.MICROPHONE');
    expect(names).toContain('ohos.permission.KEEP_BACKGROUND_RUNNING');
    expect(result.module.abilities[0].backgroundModes).toEqual(['audioRecording']);
  });

  it('skips background permissions and modes when both background flags are false', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withAudio(
      { name: 'test', slug: 'test' },
      {
        recordAudioAndroid: false,
        enableBackgroundPlayback: false,
        enableBackgroundRecording: false,
      }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).not.toContain('ohos.permission.MICROPHONE');
    expect(names).not.toContain('ohos.permission.KEEP_BACKGROUND_RUNNING');
    expect(result.module.abilities[0].backgroundModes).toBeUndefined();
  });
});

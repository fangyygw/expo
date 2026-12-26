import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withCamera from '../../../app.plugin.js';

describe('withCamera (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-camera-harmony-test-'));
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it('adds CAMERA and MICROPHONE permissions by default', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(moduleJsonPath, JSON.stringify({ module: { requestPermissions: [] } }), 'utf8');

    const config = withCamera({ name: 'test', slug: 'test' }, {});
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).toContain('ohos.permission.CAMERA');
    expect(names).toContain('ohos.permission.MICROPHONE');
  });

  it('respects cameraPermission: false and microphonePermission: false', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(moduleJsonPath, JSON.stringify({ module: { requestPermissions: [] } }), 'utf8');

    const config = withCamera(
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

  it('omits MICROPHONE permission when recordAudioAndroid is false', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(moduleJsonPath, JSON.stringify({ module: { requestPermissions: [] } }), 'utf8');

    const config = withCamera({ name: 'test', slug: 'test' }, { recordAudioAndroid: false });
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).toEqual(['ohos.permission.CAMERA']);
  });
});

import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withSecureStore from '../../../app.plugin.js';

describe('withSecureStore (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-secure-store-harmony-test-'));
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it('adds ACCESS_BIOMETRIC permission by default', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(moduleJsonPath, JSON.stringify({ module: { requestPermissions: [] } }), 'utf8');

    const config = withSecureStore({ name: 'test', slug: 'test' }, {});
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).toContain('ohos.permission.ACCESS_BIOMETRIC');
  });

  it('still adds ACCESS_BIOMETRIC when iOS-only faceIDPermission is false', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(moduleJsonPath, JSON.stringify({ module: { requestPermissions: [] } }), 'utf8');

    const config = withSecureStore(
      { name: 'test', slug: 'test' },
      { faceIDPermission: false }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).toContain('ohos.permission.ACCESS_BIOMETRIC');
  });

  it('adds ACCESS_BIOMETRIC with custom faceIDPermission and configureAndroidBackup=false', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(moduleJsonPath, JSON.stringify({ module: { requestPermissions: [] } }), 'utf8');

    const config = withSecureStore(
      { name: 'test', slug: 'test' },
      { faceIDPermission: 'Custom biometric reason', configureAndroidBackup: false }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).toContain('ohos.permission.ACCESS_BIOMETRIC');
  });
});

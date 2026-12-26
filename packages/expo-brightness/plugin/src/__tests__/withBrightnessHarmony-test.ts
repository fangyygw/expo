import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withBrightness from 'expo-brightness/app.plugin.js';

describe('withBrightness (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-brightness-harmony-test-'));
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it('compiles cleanly for HarmonyOS without injecting system-only MANAGE_SETTINGS permission', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(
      moduleJsonPath,
      JSON.stringify({ module: { requestPermissions: [] } }),
      'utf8'
    );

    const config = withBrightness({ name: 'test', slug: 'test' });
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).not.toContain('ohos.permission.MANAGE_SETTINGS');
    expect(result.module.requestPermissions).toEqual([]);
  });

  it('preserves existing HarmonyOS permissions and Android WRITE_SETTINGS config', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(
      moduleJsonPath,
      JSON.stringify({
        module: {
          requestPermissions: [{ name: 'ohos.permission.INTERNET' }],
        },
      }),
      'utf8'
    );

    const config = withBrightness({ name: 'test', slug: 'test' });
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = result.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).toEqual(['ohos.permission.INTERNET']);
    expect(config.mods?.android?.manifest).toBeDefined();
  });
});

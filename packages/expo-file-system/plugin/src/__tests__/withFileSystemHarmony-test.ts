import officialPlugin from 'expo-file-system/app.plugin.js';
import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withFileSystem from '../../../app.plugin.js';

describe('withFileSystem (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-file-system-harmony-test-'));
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it('adds ohos.permission.INTERNET to module.json5 when missing', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(
      moduleJsonPath,
      JSON.stringify({ module: { requestPermissions: [] } }),
      'utf8'
    );

    const config = withFileSystem({ name: 'test', slug: 'test' }, {});
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(result.module.requestPermissions).toEqual([{ name: 'ohos.permission.INTERNET' }]);
  });

  it('does not duplicate ohos.permission.INTERNET and preserves existing permissions', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(
      moduleJsonPath,
      JSON.stringify({
        module: {
          requestPermissions: [
            { name: 'ohos.permission.INTERNET' },
            { name: 'ohos.permission.CAMERA' },
          ],
        },
      }),
      'utf8'
    );

    const config = withFileSystem({ name: 'test', slug: 'test' }, {});
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(result.module.requestPermissions).toEqual([
      { name: 'ohos.permission.INTERNET' },
      { name: 'ohos.permission.CAMERA' },
    ]);
  });

  it('preserves Android permission and iOS Info.plist mods untouched', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(moduleJsonPath, JSON.stringify({ module: {} }), 'utf8');

    const official = officialPlugin(
      { name: 'test', slug: 'test' },
      { supportsOpeningDocumentsInPlace: true, enableFileSharing: true }
    );
    const ios=official.mods?.ios?.infoPlist;
    const android=official.mods?.android?.manifest;
    const config = withFileSystem(official);
    expect(config.mods?.ios?.infoPlist).toBe(ios);
    expect(config.mods?.android?.manifest).toBe(android);
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(result.module.requestPermissions).toEqual([{ name: 'ohos.permission.INTERNET' }]);
    expect(config.mods?.ios?.infoPlist).toBeDefined();
    expect(config.mods?.android?.manifest).toBeDefined();
  });
});

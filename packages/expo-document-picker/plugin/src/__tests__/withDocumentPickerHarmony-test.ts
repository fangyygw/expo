import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withDocumentPicker from 'expo-document-picker/app.plugin.js';

describe('withDocumentPicker (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-document-picker-harmony-test-'));
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it('compiles cleanly for HarmonyOS without injecting extra permissions', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(
      moduleJsonPath,
      JSON.stringify({ module: { requestPermissions: [] } }),
      'utf8'
    );

    const config = withDocumentPicker({ name: 'test', slug: 'test' }, {});
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(result.module.requestPermissions).toEqual([]);
  });

  it('preserves existing HarmonyOS permissions and iOS entitlements mod', async () => {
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

    const config = withDocumentPicker(
      {
        name: 'test',
        slug: 'test',
        ios: { usesIcloudStorage: true, bundleIdentifier: 'com.example.docpicker' },
      },
      { iCloudContainerEnvironment: 'Production' }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(result.module.requestPermissions).toEqual([{ name: 'ohos.permission.INTERNET' }]);
    expect(config.mods?.ios?.entitlements).toBeDefined();
  });
});

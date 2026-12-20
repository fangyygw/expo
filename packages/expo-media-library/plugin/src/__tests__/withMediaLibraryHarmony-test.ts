import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withMediaLibrary from '../withMediaLibrary';

describe('withMediaLibrary (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-media-library-harmony-test-'));
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  async function runPlugin(props?: Parameters<typeof withMediaLibrary>[1]): Promise<string[]> {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(
      moduleJsonPath,
      JSON.stringify({ module: { requestPermissions: [] } }),
      'utf8'
    );

    const config = withMediaLibrary({ name: 'test', slug: 'test' }, props);
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const result = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    return result.module.requestPermissions.map((p: { name: string }) => p.name);
  }

  it('adds READ_IMAGEVIDEO and WRITE_IMAGEVIDEO permissions by default without MEDIA_LOCATION', async () => {
    const names = await runPlugin();
    expect(names).toContain('ohos.permission.READ_IMAGEVIDEO');
    expect(names).toContain('ohos.permission.WRITE_IMAGEVIDEO');
    expect(names).not.toContain('ohos.permission.MEDIA_LOCATION');
  });

  it('adds MEDIA_LOCATION when isAccessMediaLocationEnabled is true', async () => {
    const names = await runPlugin({ isAccessMediaLocationEnabled: true });
    expect(names).toContain('ohos.permission.READ_IMAGEVIDEO');
    expect(names).toContain('ohos.permission.WRITE_IMAGEVIDEO');
    expect(names).toContain('ohos.permission.MEDIA_LOCATION');
  });

  it('respects photosPermission: false and savePhotosPermission: false', async () => {
    const names = await runPlugin({
      photosPermission: false,
      savePhotosPermission: false,
    });
    expect(names).not.toContain('ohos.permission.READ_IMAGEVIDEO');
    expect(names).not.toContain('ohos.permission.WRITE_IMAGEVIDEO');
    expect(names).not.toContain('ohos.permission.MEDIA_LOCATION');
  });
});

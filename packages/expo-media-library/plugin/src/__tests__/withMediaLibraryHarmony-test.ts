import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withMediaLibrary from '../../../app.plugin.js';

describe('withMediaLibrary (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-media-library-harmony-test-'));
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  async function runPlugin(
    props?: Parameters<typeof withMediaLibrary>[1],
    requests: Record<string, unknown>[] = []
  ): Promise<string[]> {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.writeFile(
      moduleJsonPath,
      JSON.stringify({ module: { mainElement: 'GalleryAbility', requestPermissions: requests } }),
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

  it('declares user-grant reasons without replacing existing scenes or duplicating requests', async () => {
    const existing = {
      name: 'ohos.permission.READ_IMAGEVIDEO',
      reason: '$string:gallery_read',
      usedScene: { abilities: ['OtherAbility'], when: 'always' },
    };
    const names = await runPlugin({ isAccessMediaLocationEnabled: true }, [
      existing,
      { name: 'ohos.permission.WRITE_IMAGEVIDEO' },
    ]);
    const file = path.join(tempRoot, 'harmony/entry/src/main/module.json5');
    const { requestPermissions } = JSON.parse(await fs.readFile(file, 'utf8')).module;
    expect(new Set(names).size).toBe(names.length);
    expect(requestPermissions).toContainEqual(existing);
    const scene = { abilities: ['GalleryAbility'], when: 'inuse' };
    expect(requestPermissions).toContainEqual({
      name: 'ohos.permission.WRITE_IMAGEVIDEO',
      reason: '$string:expo_media_library_write',
      usedScene: scene,
    });
    expect(requestPermissions).toContainEqual({
      name: 'ohos.permission.MEDIA_LOCATION',
      reason: '$string:expo_media_library_location',
      usedScene: scene,
    });
  });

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

  it('upserts custom photosPermission and savePhotosPermission strings into string.json', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    const stringJsonPath = path.join(
      harmonyRoot,
      'entry/src/main/resources/base/element/string.json'
    );
    await fs.mkdir(path.dirname(stringJsonPath), { recursive: true });
    await fs.writeFile(
      moduleJsonPath,
      JSON.stringify({ module: { mainElement: 'EntryAbility', requestPermissions: [] } }),
      'utf8'
    );
    await fs.writeFile(
      stringJsonPath,
      JSON.stringify({
        string: [
          { name: 'app_name', value: 'GalleryDemo' },
          { name: 'expo_media_library_read', value: 'old value' },
        ],
      }),
      'utf8'
    );

    const config = withMediaLibrary(
      { name: 'GalleryDemo', slug: 'gallery-demo' },
      {
        photosPermission: 'Allow $(PRODUCT_NAME) to read photos',
        savePhotosPermission: 'Allow $(PRODUCT_NAME) to save photos',
      }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const strings = JSON.parse(await fs.readFile(stringJsonPath, 'utf8'));
    expect(strings.string).toEqual(
      expect.arrayContaining([
        { name: 'app_name', value: 'GalleryDemo' },
        { name: 'expo_media_library_read', value: 'Allow GalleryDemo to read photos' },
        { name: 'expo_media_library_write', value: 'Allow GalleryDemo to save photos' },
      ])
    );

    const moduleJson = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(moduleJson.module.requestPermissions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'ohos.permission.READ_IMAGEVIDEO',
          reason: '$string:expo_media_library_read',
        }),
        expect.objectContaining({
          name: 'ohos.permission.WRITE_IMAGEVIDEO',
          reason: '$string:expo_media_library_write',
        }),
      ])
    );
  });
});

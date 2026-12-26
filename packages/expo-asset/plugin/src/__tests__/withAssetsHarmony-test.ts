import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withAssets from '../../../app.plugin.js';
import {
  HARMONY_ASSETS_DIR,
  HARMONY_ASSETS_MANIFEST_FILE,
  resolveHarmonyAssetPlan,
} from '../withAssetsHarmony';

describe('withAssetsHarmony', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-asset-harmony-test-'));
    await fs.mkdir(path.join(tempRoot, 'assets', 'extra'), { recursive: true });
    await fs.writeFile(path.join(tempRoot, 'package.json'), JSON.stringify({ name: 'test-app' }));
    await fs.writeFile(path.join(tempRoot, 'assets', 'app-icon.png'), 'fake-png-1');
    await fs.writeFile(path.join(tempRoot, 'assets', 'data.json'), '{"ok":true}');
    await fs.writeFile(path.join(tempRoot, 'assets', 'Ignored.ttf'), 'fake-font');
    await fs.writeFile(path.join(tempRoot, 'assets', 'extra', 'app-icon.png'), 'fake-png-2');
    await fs.writeFile(path.join(tempRoot, 'assets', 'extra', 'upper.PNG'), 'fake-png-3');
    await fs.writeFile(path.join(tempRoot, 'assets', 'extra', 'unsupported.xyz'), 'nope');
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it('resolves files and directories, skips fonts/unsupported types/subdirs, and deduplicates collisions', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const plan = await resolveHarmonyAssetPlan(
        ['./assets/app-icon.png', './assets', './assets/extra'],
        tempRoot
      );

      expect(plan.files.map((item) => item.outputFile)).toEqual([
        'app-icon.png',
        'data.json',
        'app-icon_1.png',
        'upper.PNG',
      ]);
      expect(plan.manifest).toEqual([
        { name: 'app-icon', basename: 'app-icon.png', file: 'app-icon.png' },
        { name: 'data', basename: 'data.json', file: 'data.json' },
        { name: 'app-icon', basename: 'app-icon.png', file: 'app-icon_1.png' },
        { name: 'upper', basename: 'upper.PNG', file: 'upper.PNG' },
      ]);
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('cleans stale files, copies assets, and writes manifest.json into harmony rawfile/expo-assets', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const assetsDir = path.join(harmonyRoot, HARMONY_ASSETS_DIR);
    await fs.mkdir(assetsDir, { recursive: true });
    await fs.writeFile(path.join(assetsDir, 'stale.png'), 'old-asset');

    const config = withAssets(
      { name: 'test-app', slug: 'test-app' },
      { assets: ['./assets/app-icon.png', './assets/data.json'] }
    );

    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const entries = (await fs.readdir(assetsDir)).sort();
    expect(entries).toEqual(['app-icon.png', 'data.json', HARMONY_ASSETS_MANIFEST_FILE]);

    const manifestRaw = await fs.readFile(path.join(assetsDir, HARMONY_ASSETS_MANIFEST_FILE), 'utf8');
    expect(JSON.parse(manifestRaw)).toEqual([
      { name: 'app-icon', basename: 'app-icon.png', file: 'app-icon.png' },
      { name: 'data', basename: 'data.json', file: 'data.json' },
    ]);

    expect(await fs.readFile(path.join(assetsDir, 'app-icon.png'), 'utf8')).toBe('fake-png-1');
    expect(await fs.readFile(path.join(assetsDir, 'data.json'), 'utf8')).toBe('{"ok":true}');
  });
});

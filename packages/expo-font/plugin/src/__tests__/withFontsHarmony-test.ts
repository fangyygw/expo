import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withFonts from '../../../app.plugin.js';
import {
  HARMONY_FONTS_DIR,
  HARMONY_MANIFEST_FILE,
  resolveHarmonyFontPlan,
} from '../withFontsHarmony';

describe('withFontsHarmony', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-font-harmony-test-'));
    await fs.mkdir(path.join(tempRoot, 'assets', 'fonts'), { recursive: true });
    await fs.mkdir(path.join(tempRoot, 'assets', 'alt'), { recursive: true });
    await fs.writeFile(path.join(tempRoot, 'package.json'), JSON.stringify({ name: 'test-app' }));
    await fs.writeFile(path.join(tempRoot, 'assets', 'fonts', 'AntDesign.ttf'), 'fake-ttf-1');
    await fs.writeFile(path.join(tempRoot, 'assets', 'fonts', 'Brand.otf'), 'fake-otf-1');
    await fs.writeFile(path.join(tempRoot, 'assets', 'fonts', 'WebOnly.woff2'), 'fake-woff2');
    await fs.writeFile(path.join(tempRoot, 'assets', 'alt', 'AntDesign.ttf'), 'fake-ttf-2');
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it('resolves string paths, directories, object definitions, and deduplicates filename collisions', async () => {
    const plan = await resolveHarmonyFontPlan(
      [
        './assets/fonts/AntDesign.ttf',
        './assets/fonts',
        {
          fontFamily: 'Custom Brand',
          fontDefinitions: [{ path: './assets/alt/AntDesign.ttf', weight: 400 }],
        },
      ],
      tempRoot
    );

    expect(plan.files.map((item) => item.outputFile)).toEqual([
      'AntDesign.ttf',
      'Brand.otf',
      'AntDesign_1.ttf',
    ]);
    expect(plan.manifest).toEqual([
      { fontFamily: 'AntDesign', file: 'AntDesign.ttf' },
      { fontFamily: 'Brand', file: 'Brand.otf' },
      { fontFamily: 'Custom Brand', file: 'AntDesign_1.ttf' },
    ]);
  });

  it('copies fonts and writes manifest.json into harmony rawfile/expo-fonts during prebuild', async () => {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const staleDir = path.join(harmonyRoot, HARMONY_FONTS_DIR);
    await fs.mkdir(staleDir, { recursive: true });
    await fs.writeFile(path.join(staleDir, 'Stale.ttf'), 'old-font');

    const config = withFonts(
      { name: 'test-app', slug: 'test-app' },
      {
        fonts: ['./assets/fonts/AntDesign.ttf'],
        harmony: {
          fonts: [
            {
              fontFamily: 'Source Serif 4',
              fontDefinitions: [{ path: './assets/fonts/Brand.otf', weight: 400 }],
            },
          ],
        },
      }
    );

    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const entries = (await fs.readdir(staleDir)).sort();
    expect(entries).toEqual(['AntDesign.ttf', 'Brand.otf', HARMONY_MANIFEST_FILE]);

    const manifestRaw = await fs.readFile(path.join(staleDir, HARMONY_MANIFEST_FILE), 'utf8');
    expect(JSON.parse(manifestRaw)).toEqual([
      { fontFamily: 'AntDesign', file: 'AntDesign.ttf' },
      { fontFamily: 'Source Serif 4', file: 'Brand.otf' },
    ]);

    expect(await fs.readFile(path.join(staleDir, 'AntDesign.ttf'), 'utf8')).toBe('fake-ttf-1');
    expect(await fs.readFile(path.join(staleDir, 'Brand.otf'), 'utf8')).toBe('fake-otf-1');
  });
});

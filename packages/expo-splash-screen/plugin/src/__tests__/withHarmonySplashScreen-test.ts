import { ExpoConfig } from 'expo/config';
import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import {
  HARMONY_SPLASH_COLOR_NAME,
  HARMONY_SPLASH_ICON_NAME,
  withHarmonySplashScreen,
} from '../withHarmonySplashScreen';
import withSplashScreen from '../../../app.plugin.js';

async function createHarmonyProjectFixture(
  rootDir: string,
  extra: { existingColors?: { name: string; value: string }[]; startWindowIcon?: string } = {}
) {
  const harmonyRoot = path.join(rootDir, 'harmony');
  const entryMain = path.join(harmonyRoot, 'entry/src/main');
  await fs.mkdir(path.join(entryMain, 'resources/base/element'), { recursive: true });
  await fs.mkdir(path.join(rootDir, 'assets'), { recursive: true });

  await fs.writeFile(
    path.join(entryMain, 'module.json5'),
    JSON.stringify(
      {
        module: {
          name: 'entry',
          type: 'entry',
          mainElement: 'EntryAbility',
          abilities: [
            {
              name: 'EntryAbility',
              srcEntry: './ets/EntryAbility.ets',
              startWindowIcon: extra.startWindowIcon ?? '$media:app_icon',
              startWindowBackground: '$color:startup',
            },
          ],
        },
      },
      null,
      2
    ) + '\n',
    'utf8'
  );

  if (extra.existingColors) {
    await fs.writeFile(
      path.join(entryMain, 'resources/base/element/color.json'),
      JSON.stringify({ color: extra.existingColors }, null, 2) + '\n',
      'utf8'
    );
  }

  await fs.writeFile(path.join(rootDir, 'assets/splash.png'), Buffer.from('PNG_LIGHT'));
  await fs.writeFile(path.join(rootDir, 'assets/splash-dark.png'), Buffer.from('PNG_DARK'));
  await fs.writeFile(path.join(rootDir, 'assets/harmony-splash.webp'), Buffer.from('WEBP_HARMONY'));

  return harmonyRoot;
}

describe(withHarmonySplashScreen, () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-splash-screen-harmony-test-'));
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it('writes light and dark colors, copies splash icons, and updates module.json5', async () => {
    const harmonyRoot = await createHarmonyProjectFixture(tempRoot, {
      existingColors: [{ name: 'brand_accent', value: '#123456' }],
    });

    let config: ExpoConfig = {
      name: 'splash-test',
      slug: 'splash-test',
      _internal: { projectRoot: tempRoot },
    };

    config = withHarmonySplashScreen(config, {
      backgroundColor: '#f2f2f7',
      image: './assets/splash.png',
      resizeMode: 'contain',
      dark: {
        backgroundColor: '#111827',
        image: './assets/splash-dark.png',
      },
    });

    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const baseColors = JSON.parse(
      await fs.readFile(
        path.join(harmonyRoot, 'entry/src/main/resources/base/element/color.json'),
        'utf8'
      )
    );
    expect(baseColors.color).toEqual([
      { name: 'brand_accent', value: '#123456' },
      { name: HARMONY_SPLASH_COLOR_NAME, value: '#F2F2F7' },
    ]);

    const darkColors = JSON.parse(
      await fs.readFile(
        path.join(harmonyRoot, 'entry/src/main/resources/dark/element/color.json'),
        'utf8'
      )
    );
    expect(darkColors.color).toEqual([{ name: HARMONY_SPLASH_COLOR_NAME, value: '#111827' }]);

    const lightIcon = await fs.readFile(
      path.join(harmonyRoot, `entry/src/main/resources/base/media/${HARMONY_SPLASH_ICON_NAME}.png`)
    );
    expect(lightIcon.toString()).toBe('PNG_LIGHT');

    const darkIcon = await fs.readFile(
      path.join(harmonyRoot, `entry/src/main/resources/dark/media/${HARMONY_SPLASH_ICON_NAME}.png`)
    );
    expect(darkIcon.toString()).toBe('PNG_DARK');

    const moduleJson = JSON.parse(
      await fs.readFile(path.join(harmonyRoot, 'entry/src/main/module.json5'), 'utf8')
    );
    expect(moduleJson.module.abilities[0].startWindowBackground).toBe(
      `$color:${HARMONY_SPLASH_COLOR_NAME}`
    );
    expect(moduleJson.module.abilities[0].startWindowIcon).toBe(
      `$media:${HARMONY_SPLASH_ICON_NAME}`
    );
  });

  it('supports color-only mode and cleans stale splash icons and dark color entries', async () => {
    const harmonyRoot = await createHarmonyProjectFixture(tempRoot, {
      startWindowIcon: `$media:${HARMONY_SPLASH_ICON_NAME}`,
    });

    const staleIconPath = path.join(
      harmonyRoot,
      `entry/src/main/resources/base/media/${HARMONY_SPLASH_ICON_NAME}.png`
    );
    await fs.mkdir(path.dirname(staleIconPath), { recursive: true });
    await fs.writeFile(staleIconPath, 'STALE');

    const staleDarkColorPath = path.join(
      harmonyRoot,
      'entry/src/main/resources/dark/element/color.json'
    );
    await fs.mkdir(path.dirname(staleDarkColorPath), { recursive: true });
    await fs.writeFile(
      staleDarkColorPath,
      JSON.stringify({ color: [{ name: HARMONY_SPLASH_COLOR_NAME, value: '#000000' }] }, null, 2),
      'utf8'
    );

    let config: ExpoConfig = {
      name: 'splash-test',
      slug: 'splash-test',
      _internal: { projectRoot: tempRoot },
    };

    config = withHarmonySplashScreen(config, {
      backgroundColor: '#abcdef',
    });

    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    await expect(fs.access(staleIconPath)).rejects.toThrow();
    await expect(fs.access(staleDarkColorPath)).rejects.toThrow();

    const moduleJson = JSON.parse(
      await fs.readFile(path.join(harmonyRoot, 'entry/src/main/module.json5'), 'utf8')
    );
    expect(moduleJson.module.abilities[0].startWindowBackground).toBe(
      `$color:${HARMONY_SPLASH_COLOR_NAME}`
    );
    expect(moduleJson.module.abilities[0].startWindowIcon).toBe('$media:app_icon');
  });

  it('applies harmony platform overrides through the root withSplashScreen plugin', async () => {
    const harmonyRoot = await createHarmonyProjectFixture(tempRoot);

    let config: ExpoConfig = {
      name: 'splash-test',
      slug: 'splash-test',
      _internal: { projectRoot: tempRoot },
    };

    config = withSplashScreen(config, {
      backgroundColor: '#ffffff',
      image: './assets/splash.png',
      harmony: {
        backgroundColor: '#00aaff',
        image: './assets/harmony-splash.webp',
      },
    });

    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const baseColors = JSON.parse(
      await fs.readFile(
        path.join(harmonyRoot, 'entry/src/main/resources/base/element/color.json'),
        'utf8'
      )
    );
    expect(baseColors.color).toEqual([{ name: HARMONY_SPLASH_COLOR_NAME, value: '#00AAFF' }]);

    const copiedIcon = await fs.readFile(
      path.join(harmonyRoot, `entry/src/main/resources/base/media/${HARMONY_SPLASH_ICON_NAME}.webp`)
    );
    expect(copiedIcon.toString()).toBe('WEBP_HARMONY');
  });

  it('throws a descriptive error for invalid hex colors or missing image files', async () => {
    const harmonyRoot = await createHarmonyProjectFixture(tempRoot);

    let badColorConfig: ExpoConfig = {
      name: 'splash-test',
      slug: 'splash-test',
      _internal: { projectRoot: tempRoot },
    };
    badColorConfig = withHarmonySplashScreen(badColorConfig, {
      backgroundColor: 'not-a-color',
    });

    await expect(
      compileModsAsync(badColorConfig, {
        projectRoot: tempRoot,
        harmonyProjectRoot: harmonyRoot,
        platforms: ['harmony'],
      })
    ).rejects.toThrow(/Invalid HarmonyOS backgroundColor/);

    let missingImageConfig: ExpoConfig = {
      name: 'splash-test',
      slug: 'splash-test',
      _internal: { projectRoot: tempRoot },
    };
    missingImageConfig = withHarmonySplashScreen(missingImageConfig, {
      backgroundColor: '#ffffff',
      image: './assets/does-not-exist.png',
    });

    await expect(
      compileModsAsync(missingImageConfig, {
        projectRoot: tempRoot,
        harmonyProjectRoot: harmonyRoot,
        platforms: ['harmony'],
      })
    ).rejects.toThrow(/splash image file not found/);
  });
});

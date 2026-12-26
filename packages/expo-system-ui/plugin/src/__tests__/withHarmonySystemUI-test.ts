import { ExpoConfig } from 'expo/config';
import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import {
  HARMONY_ROOT_VIEW_BACKGROUND_COLOR_KEY,
  HARMONY_USER_INTERFACE_STYLE_KEY,
  normalizeHarmonyBackgroundColor,
  setHarmonySystemUIMetadata,
} from '../withHarmonySystemUI';
import withSystemUI from '../../../app.plugin.js';

describe(normalizeHarmonyBackgroundColor, () => {
  it('normalizes opaque hex and named colors to #rrggbb', () => {
    expect(normalizeHarmonyBackgroundColor('#1F6FEB')).toBe('#1f6feb');
    expect(normalizeHarmonyBackgroundColor('white')).toBe('#ffffff');
    expect(normalizeHarmonyBackgroundColor('black')).toBe('#000000');
  });

  it('normalizes translucent CSS colors to HarmonyOS #aarrggbb', () => {
    expect(normalizeHarmonyBackgroundColor('rgba(51, 102, 204, 0.5)')).toBe('#803366cc');
    expect(normalizeHarmonyBackgroundColor('transparent')).toBe('#00000000');
  });

  it('throws on invalid background colors', () => {
    expect(() => normalizeHarmonyBackgroundColor('not-a-color')).toThrow(
      /Invalid background color on HarmonyOS/
    );
  });
});

describe(setHarmonySystemUIMetadata, () => {
  it('prefers harmony overrides over top-level config and preserves unrelated metadata', () => {
    const result = setHarmonySystemUIMetadata(
      {
        backgroundColor: '#112233',
        userInterfaceStyle: 'light',
        harmony: {
          backgroundColor: '#1F6FEB',
          userInterfaceStyle: 'dark',
        },
      },
      {
        module: {
          mainElement: 'EntryAbility',
          abilities: [
            {
              name: 'EntryAbility',
              metadata: [{ name: 'custom.key', value: 'keep-me' }],
            },
          ],
        },
      }
    );

    expect(result.module.abilities[0].metadata).toEqual([
      { name: 'custom.key', value: 'keep-me' },
      { name: HARMONY_ROOT_VIEW_BACKGROUND_COLOR_KEY, value: '#1f6feb' },
      { name: HARMONY_USER_INTERFACE_STYLE_KEY, value: 'dark' },
    ]);
  });

  it('throws on invalid userInterfaceStyle', () => {
    expect(() =>
      setHarmonySystemUIMetadata(
        {
          // @ts-expect-error testing invalid value
          userInterfaceStyle: 'sepia',
        },
        { module: { mainElement: 'EntryAbility', abilities: [{ name: 'EntryAbility' }] } }
      )
    ).toThrow(/Invalid userInterfaceStyle/);
  });
});

describe('withSystemUI (HarmonyOS compileModsAsync)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-system-ui-harmony-test-'));
    const entryMain = path.join(tempRoot, 'harmony/entry/src/main');
    await fs.mkdir(entryMain, { recursive: true });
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
              },
            ],
          },
        },
        null,
        2
      ) + '\n',
      'utf8'
    );
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it('writes and cleans up HarmonyOS metadata via module.json5 mod', async () => {
    const moduleJsonPath = path.join(tempRoot, 'harmony/entry/src/main/module.json5');

    let config: ExpoConfig = {
      name: 'system-ui-test',
      slug: 'system-ui-test',
      backgroundColor: '#2E7D32',
      userInterfaceStyle: 'automatic',
      _internal: { projectRoot: tempRoot },
    };
    config = withSystemUI(config);
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      platforms: ['harmony'],
    });

    const written = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(written.module.abilities[0].metadata).toEqual([
      { name: HARMONY_ROOT_VIEW_BACKGROUND_COLOR_KEY, value: '#2e7d32' },
      { name: HARMONY_USER_INTERFACE_STYLE_KEY, value: 'automatic' },
    ]);

    let clearedConfig: ExpoConfig = {
      name: 'system-ui-test',
      slug: 'system-ui-test',
      _internal: { projectRoot: tempRoot },
    };
    clearedConfig = withSystemUI(clearedConfig);
    await compileModsAsync(clearedConfig, {
      projectRoot: tempRoot,
      platforms: ['harmony'],
    });

    const cleared = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(cleared.module.abilities[0].metadata).toBeUndefined();
  });
});

import { ExpoConfig } from 'expo/config';
import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import { INITIAL_ORIENTATION_KEY, setInitialOrientation } from 'expo-screen-orientation/plugin/build/withScreenOrientation';
import withScreenOrientation, { HARMONY_ORIENTATION_LOCK, setHarmonyInitialOrientation } from '../../../app.plugin.js';

describe(setInitialOrientation, () => {
  it(`sets landscape orientation`, () => {
    expect(
      setInitialOrientation({ initialOrientation: 'LANDSCAPE' }, {})[INITIAL_ORIENTATION_KEY]
    ).toBe('UIInterfaceOrientationMaskLandscape');
  });

  it(`throws on invalid orientation`, () => {
    // @ts-ignore
    expect(() => setInitialOrientation({ initialOrientation: 'ERRORMASK' }, {})).toThrow();
  });

  it(`removes initial orientation`, () => {
    expect(
      setInitialOrientation(
        {},
        { [INITIAL_ORIENTATION_KEY]: 'UIInterfaceOrientationMaskLandscape' }
      )[INITIAL_ORIENTATION_KEY]
    ).toBeUndefined();
  });
});

describe(setHarmonyInitialOrientation, () => {
  it('maps every supported initialOrientation onto the main HarmonyOS ability', () => {
    for (const [key, expected] of Object.entries(HARMONY_ORIENTATION_LOCK)) {
      const result = setHarmonyInitialOrientation(
        { initialOrientation: key as keyof typeof HARMONY_ORIENTATION_LOCK },
        {
          module: {
            mainElement: 'EntryAbility',
            abilities: [
              { name: 'OtherAbility' },
              { name: 'EntryAbility', srcEntry: './ets/EntryAbility.ets' },
            ],
          },
        }
      );
      expect(result.module.abilities[0].orientation).toBeUndefined();
      expect(result.module.abilities[1].orientation).toBe(expected);
    }
  });

  it('throws on invalid HarmonyOS orientation', () => {
    expect(() =>
      setHarmonyInitialOrientation(
        // @ts-ignore
        { initialOrientation: 'ERRORMASK' },
        { module: { mainElement: 'EntryAbility', abilities: [{ name: 'EntryAbility' }] } }
      )
    ).toThrow(/Invalid initial orientation/);
  });

  it('removes HarmonyOS ability orientation when initialOrientation is omitted', () => {
    const result = setHarmonyInitialOrientation(
      {},
      {
        module: {
          mainElement: 'EntryAbility',
          abilities: [{ name: 'EntryAbility', orientation: 'landscape' }],
        },
      }
    );
    expect(result.module.abilities[0].orientation).toBeUndefined();
  });
});

describe('withScreenOrientation (HarmonyOS compileModsAsync)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-screen-orientation-harmony-test-'));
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

  it('writes orientation to harmony/entry/src/main/module.json5 and removes it when cleared', async () => {
    const moduleJsonPath = path.join(tempRoot, 'harmony/entry/src/main/module.json5');

    let config: ExpoConfig = {
      name: 'orientation-test',
      slug: 'orientation-test',
    };
    config = withScreenOrientation(config, { initialOrientation: 'LANDSCAPE_LEFT' });
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      platforms: ['harmony'],
    });

    const written = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(written.module.abilities[0].orientation).toBe('landscape_inverted');

    let clearedConfig: ExpoConfig = {
      name: 'orientation-test',
      slug: 'orientation-test',
    };
    clearedConfig = withScreenOrientation(clearedConfig, {});
    await compileModsAsync(clearedConfig, {
      projectRoot: tempRoot,
      platforms: ['harmony'],
    });

    const cleared = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(cleared.module.abilities[0].orientation).toBeUndefined();
  });
});

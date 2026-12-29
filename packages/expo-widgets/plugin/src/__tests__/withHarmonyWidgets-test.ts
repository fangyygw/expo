import { ExpoConfig } from 'expo/config';
import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import {
  buildHarmonyFormsConfig,
  mapFamiliesToHarmonyDimensions,
} from '../harmony/withHarmonyWidgets';
import withWidgets from '../../../app.plugin.js';

describe('withHarmonyWidgets (HarmonyOS)', () => {
  let tempRoot: string;
  let moduleJsonPath: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-widgets-harmony-plugin-test-'));
    const entryMain = path.join(tempRoot, 'harmony/entry/src/main');
    await fs.mkdir(entryMain, { recursive: true });
    moduleJsonPath = path.join(entryMain, 'module.json5');
    await fs.writeFile(
      moduleJsonPath,
      JSON.stringify(
        {
          module: {
            name: 'entry',
            type: 'entry',
            mainElement: 'EntryAbility',
            abilities: [{ name: 'EntryAbility', srcEntry: './ets/EntryAbility.ets' }],
            extensionAbilities: [
              {
                name: 'ExpoTaskExtension',
                type: 'workScheduler',
                srcEntry: './ets/ExpoTaskExtension.ets',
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

  it('maps widget families to HarmonyOS Form Kit dimensions', () => {
    expect(mapFamiliesToHarmonyDimensions(['systemSmall', 'systemLarge'])).toEqual({
      supportDimensions: ['2*2', '4*4'],
      defaultDimension: '2*2',
    });
    expect(mapFamiliesToHarmonyDimensions(['systemSmall', 'systemMedium'])).toEqual({
      supportDimensions: ['2*2', '2*4'],
      defaultDimension: '2*4',
    });
    expect(mapFamiliesToHarmonyDimensions([])).toEqual({
      supportDimensions: ['2*2', '2*4', '4*4'],
      defaultDimension: '2*4',
    });
  });

  it('rejects invalid and duplicate widget names', () => {
    expect(() =>
      buildHarmonyFormsConfig([
        {
          name: '../escape',
          displayName: 'Bad',
          description: 'Bad',
          supportedFamilies: ['systemMedium'],
          contentMarginsDisabled: false,
        },
      ])
    ).toThrow(/Invalid widget name/);

    expect(() =>
      buildHarmonyFormsConfig([
        { name: 'dup-widget', displayName: 'One', description: 'First' },
        { name: 'dup-widget', displayName: 'Two', description: 'Second' },
      ])
    ).toThrow(/Duplicate widget name/);
  });

  it('generates expo_forms.json, copies card sources, and registers ExpoFormExtension idempotently', async () => {
    let config: ExpoConfig = {
      name: 'widgets-test',
      slug: 'widgets-test',
      _internal: { projectRoot: tempRoot },
    };

    const widgetDefs = [
      {
        name: 'example-counter',
        displayName: 'Counter',
        description: 'Sample counter widget',
        supportedFamilies: ['systemSmall' as const, 'systemMedium' as const],
        contentMarginsDisabled: false,
      },
      {
        name: 'example-large',
        displayName: 'Large',
        description: 'Large widget',
        supportedFamilies: ['systemLarge' as const],
        contentMarginsDisabled: false,
      },
    ];

    config = withWidgets(config, { widgets: widgetDefs });
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      platforms: ['harmony'],
    });

    const formsPath = path.join(
      tempRoot,
      'harmony/entry/src/main/resources/base/profile/expo_forms.json'
    );
    const formsJson = JSON.parse(await fs.readFile(formsPath, 'utf8'));
    expect(formsJson.forms).toHaveLength(2);
    expect(formsJson.forms[0]).toMatchObject({
      name: 'example-counter',
      displayName: '$string:expo_widget_example_counter_display_name',
      description: '$string:expo_widget_example_counter_description',
      src: './ets/ExpoCard.ets',
      isDefault: true,
      defaultDimension: '2*4',
      supportDimensions: ['2*2', '2*4'],
    });
    expect(formsJson.forms[1]).toMatchObject({
      name: 'example-large',
      displayName: '$string:expo_widget_example_large_display_name',
      description: '$string:expo_widget_example_large_description',
      isDefault: false,
      defaultDimension: '4*4',
      supportDimensions: ['4*4'],
    });

    const stringJsonPath = path.join(
      tempRoot,
      'harmony/entry/src/main/resources/base/element/string.json'
    );
    const strings = JSON.parse(await fs.readFile(stringJsonPath, 'utf8'));
    expect(strings.string).toEqual(
      expect.arrayContaining([
        { name: 'expo_widget_example_counter_display_name', value: 'Counter' },
        { name: 'expo_widget_example_counter_description', value: 'Sample counter widget' },
        { name: 'expo_widget_example_large_display_name', value: 'Large' },
        { name: 'expo_widget_example_large_description', value: 'Large widget' },
      ])
    );

    const extSrc = await fs.readFile(
      path.join(tempRoot, 'harmony/entry/src/main/ets/ExpoFormExtension.ets'),
      'utf8'
    );
    const cardSrc = await fs.readFile(
      path.join(tempRoot, 'harmony/entry/src/main/ets/ExpoCard.ets'),
      'utf8'
    );
    expect(extSrc).toContain('class ExpoFormExtension');
    expect(cardSrc).toContain('struct ExpoCard');

    const manifest = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(manifest.module.extensionAbilities).toEqual([
      {
        name: 'ExpoTaskExtension',
        type: 'workScheduler',
        srcEntry: './ets/ExpoTaskExtension.ets',
      },
      {
        name: 'ExpoFormExtension',
        type: 'form',
        srcEntry: './ets/ExpoFormExtension.ets',
        exported: true,
        metadata: [{ name: 'ohos.extension.form', resource: '$profile:expo_forms' }],
      },
    ]);

    // Second run should be idempotent (no duplicate ExpoFormExtension).
    let secondConfig: ExpoConfig = {
      name: 'widgets-test',
      slug: 'widgets-test',
      _internal: { projectRoot: tempRoot },
    };
    secondConfig = withWidgets(secondConfig, { widgets: widgetDefs });
    await compileModsAsync(secondConfig, {
      projectRoot: tempRoot,
      platforms: ['harmony'],
    });

    const manifestAfterSecondRun = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(manifestAfterSecondRun.module.extensionAbilities).toHaveLength(2);
  });

  it('does not modify HarmonyOS files when widgets list is empty', async () => {
    let config: ExpoConfig = {
      name: 'widgets-test',
      slug: 'widgets-test',
      _internal: { projectRoot: tempRoot },
    };

    config = withWidgets(config, { widgets: [] });
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      platforms: ['harmony'],
    });

    const manifest = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    expect(manifest.module.extensionAbilities).toEqual([
      {
        name: 'ExpoTaskExtension',
        type: 'workScheduler',
        srcEntry: './ets/ExpoTaskExtension.ets',
      },
    ]);
  });
});

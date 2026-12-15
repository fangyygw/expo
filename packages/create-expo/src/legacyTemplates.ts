import chalk from 'chalk';
import prompts from 'prompts';

import { env } from './utils/env';

export const LEGACY_TEMPLATES = [
  {
    title: 'Default',
    value: 'expo-template-default',
    description: 'includes tools recommended for most app developers',
  },
  {
    title: 'Blank',
    value: 'expo-template-blank',
    description: 'a minimal app as clean as an empty canvas',
  },

  {
    title: 'Blank (TypeScript)',
    value: 'expo-template-blank-typescript',
    description: 'blank app with TypeScript enabled',
  },
  {
    title: 'Navigation (TypeScript)',
    value: 'expo-template-tabs',
    description: 'File-based routing with TypeScript enabled',
  },
  {
    title: 'Blank (Bare)',
    value: 'expo-template-bare-minimum',
    description: 'blank app with the native code exposed (expo prebuild)',
  },
];

export const ALIASES = LEGACY_TEMPLATES.map(({ value }) => value);

export async function promptTemplateAsync(harmony = false) {
  if (env.CI) {
    throw new Error('Cannot prompt for template in CI');
  }

  const { answer } = await prompts({
    type: 'select',
    name: 'answer',
    message: 'Choose a template:',
    choices: harmony
      ? [
          {
            title: 'HarmonyOS · Expo Router',
            value: 'default',
            description: 'TypeScript with native stack navigation',
          },
          { title: 'HarmonyOS · Tabs', value: 'tabs', description: 'TypeScript with two routes' },
          {
            title: 'HarmonyOS · Blank',
            value: 'blank',
            description: 'Minimal JavaScript application',
          },
          {
            title: 'HarmonyOS · Blank (TypeScript)',
            value: 'blank-typescript',
            description: 'Single screen with strict type checking',
          },
          {
            title: 'HarmonyOS · Bare minimum',
            value: 'bare-minimum',
            description: 'Single-file entry and DevEco project',
          },
          {
            title: 'HarmonyOS · Battery',
            value: 'battery',
            description: 'Read the battery level with an Expo module',
          },
        ]
      : LEGACY_TEMPLATES,
  });

  if (!answer) {
    console.log();
    console.log(chalk`Specify the template name, example: {cyan --template expo-template-blank}`);
    console.log();
    process.exit(1);
  }

  return answer;
}

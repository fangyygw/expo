import JsonFile from '@expo/json-file';
import path from 'path';

import { createBaseMod, type ForwardedBaseModOptions } from './createBaseMod';
import { withMod } from './withMod';
import type { ExportedConfig, Mod } from '../Plugin.types';

const files = {
  moduleJson5: 'entry/src/main/module.json5',
  appJson5: 'AppScope/app.json5',
  buildProfile: 'build-profile.json5',
  ohPackage: 'oh-package.json5',
  entryOhPackage: 'entry/oh-package.json5',
};

export type HarmonyFile = Record<string, any>;
export type HarmonyMods = Partial<Record<keyof typeof files, Mod<HarmonyFile>>> & {
  dangerous?: Mod<unknown>;
  finalized?: Mod<unknown>;
};

function intercept(mod: keyof typeof files) {
  return (config: ExportedConfig, action: Mod<HarmonyFile>) =>
    withMod(config, { platform: 'harmony', mod, action });
}

export const withHarmonyModuleJson5 = intercept('moduleJson5');
export const withHarmonyAppJson5 = intercept('appJson5');
export const withHarmonyBuildProfile = intercept('buildProfile');
export const withHarmonyOhPackage = intercept('ohPackage');
export const withHarmonyEntryOhPackage = intercept('entryOhPackage');

export function withHarmonyPermissions(config: ExportedConfig, permissions: string[]) {
  return withHarmonyModuleJson5(config, (config) => {
    const module = (config.modResults.module ??= {});
    const requests: { name: string }[] = (module.requestPermissions ??= []);
    for (const name of permissions) {
      if (typeof name !== 'string' || !name.trim()) throw new Error('Invalid HarmonyOS permission');
      if (!requests.some((request) => request.name === name)) requests.push({ name });
    }
    return config;
  });
}

export function withHarmonyBaseMods(config: ExportedConfig, props: ForwardedBaseModOptions = {}) {
  for (const modName of ['dangerous', 'finalized']) {
    const provider = createBaseMod<unknown>({
      methodName: 'withHarmonyBaseMods',
      platform: 'harmony',
      modName,
      getFilePath: () => '',
      read: () => ({}),
      write: () => {},
    });
    config = provider(config, props);
  }
  for (const [modName, file] of Object.entries(files)) {
    const provider = createBaseMod<HarmonyFile>({
      methodName: 'withHarmonyBaseMods',
      platform: 'harmony',
      modName,
      isIntrospective: true,
      getFilePath: ({ modRequest }) => path.join(modRequest.platformProjectRoot, file),
      async read(filePath, { modRequest }) {
        if (modRequest.ignoreExistingNativeFiles) return {};
        try {
          return await JsonFile.readAsync(filePath, { json5: true });
        } catch (error: any) {
          if (modRequest.introspect && error.code === 'ENOENT') return {};
          throw error;
        }
      },
      async write(filePath, { modRequest, modResults }) {
        if (!modRequest.introspect) await JsonFile.writeAsync(filePath, modResults);
      },
    });
    config = provider(config, props);
  }
  return config;
}

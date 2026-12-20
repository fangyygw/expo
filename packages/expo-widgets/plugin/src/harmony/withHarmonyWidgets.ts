import {
  ConfigPlugin,
  withDangerousMod,
  withHarmonyModuleJson5,
} from 'expo/config-plugins';
import fs from 'fs';
import path from 'path';

import type { WidgetConfig } from '../types/WidgetConfig.type';
import type { WidgetFamily } from '../types/WidgetFamily.type';

export type HarmonyFormEntry = {
  name: string;
  displayName: string;
  description: string;
  src: string;
  uiSyntax: string;
  window: { designWidth: number; autoDesignWidth: boolean };
  colorMode: string;
  isDynamic: boolean;
  isDefault: boolean;
  updateEnabled: boolean;
  updateDuration: number;
  defaultDimension: string;
  supportDimensions: string[];
};

const VALID_WIDGET_NAME = /^[a-zA-Z0-9_.-]+$/;
const EXTENSION_NAME = 'ExpoFormExtension';
const FORM_PROFILE_NAME = 'expo_forms';

export function mapFamiliesToHarmonyDimensions(families?: WidgetFamily[]): {
  supportDimensions: string[];
  defaultDimension: string;
} {
  const dims = new Set<string>();
  for (const family of families ?? []) {
    if (family === 'systemSmall') {
      dims.add('2*2');
    } else if (family === 'systemMedium') {
      dims.add('2*4');
    } else if (family === 'systemLarge' || family === 'systemExtraLarge') {
      dims.add('4*4');
    }
  }
  const supportDimensions = dims.size > 0 ? Array.from(dims) : ['2*2', '2*4', '4*4'];
  const defaultDimension = supportDimensions.includes('2*4')
    ? '2*4'
    : (supportDimensions[0] ?? '2*4');
  return { supportDimensions, defaultDimension };
}

export function buildHarmonyFormsConfig(widgets: WidgetConfig[]): { forms: HarmonyFormEntry[] } {
  const forms: HarmonyFormEntry[] = widgets.map((widget, index) => {
    if (!widget.name || !VALID_WIDGET_NAME.test(widget.name) || widget.name.includes('..')) {
      throw new Error(`Invalid widget name for HarmonyOS: "${String(widget.name)}"`);
    }
    const families = widget.ios?.supportedFamilies ?? widget.supportedFamilies;
    const { supportDimensions, defaultDimension } = mapFamiliesToHarmonyDimensions(families);
    return {
      name: widget.name,
      displayName: '$string:app_name',
      description: '$string:app_name',
      src: './ets/ExpoCard.ets',
      uiSyntax: 'arkts',
      window: { designWidth: 720, autoDesignWidth: true },
      colorMode: 'auto',
      isDynamic: true,
      isDefault: index === 0,
      updateEnabled: true,
      updateDuration: 1,
      defaultDimension,
      supportDimensions,
    };
  });
  return { forms };
}

function getHarmonyEntrySourceDir(): string {
  // Works both from plugin/src/harmony/ (ts-jest) and plugin/build/harmony/ (compiled JS).
  return path.resolve(__dirname, '../../../harmony/entry');
}

function copyIfChanged(srcPath: string, destPath: string): void {
  const content = fs.readFileSync(srcPath);
  if (fs.existsSync(destPath)) {
    const existing = fs.readFileSync(destPath);
    if (Buffer.compare(content, existing) === 0) {
      return;
    }
  }
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, content);
}

const withHarmonyWidgets: ConfigPlugin<{ widgets: WidgetConfig[] }> = (config, { widgets }) => {
  if (!widgets || widgets.length === 0) {
    return config;
  }

  // Validate widget definitions eagerly during config evaluation.
  const formsConfig = buildHarmonyFormsConfig(widgets);

  config = withDangerousMod(config, [
    'harmony',
    async (modConfig) => {
      const harmonyRoot = modConfig.modRequest.platformProjectRoot;
      const etsDir = path.join(harmonyRoot, 'entry/src/main/ets');
      const profileDir = path.join(harmonyRoot, 'entry/src/main/resources/base/profile');
      const sourceDir = getHarmonyEntrySourceDir();

      for (const file of ['ExpoFormExtension.ets', 'ExpoCard.ets']) {
        const src = path.join(sourceDir, file);
        if (fs.existsSync(src)) {
          copyIfChanged(src, path.join(etsDir, file));
        }
      }

      fs.mkdirSync(profileDir, { recursive: true });
      fs.writeFileSync(
        path.join(profileDir, `${FORM_PROFILE_NAME}.json`),
        JSON.stringify(formsConfig, null, 2) + '\n',
        'utf8'
      );

      return modConfig;
    },
  ]);

  return withHarmonyModuleJson5(config, (modConfig) => {
    const moduleConfig = (modConfig.modResults.module ??= {});
    const extensionAbilities: Record<string, any>[] = (moduleConfig.extensionAbilities ??= []);
    const formAbility = {
      name: EXTENSION_NAME,
      type: 'form',
      srcEntry: './ets/ExpoFormExtension.ets',
      exported: true,
      metadata: [{ name: 'ohos.extension.form', resource: `$profile:${FORM_PROFILE_NAME}` }],
    };

    const existingIndex = extensionAbilities.findIndex((item) => item.name === EXTENSION_NAME);
    if (existingIndex >= 0) {
      extensionAbilities[existingIndex] = formAbility;
    } else {
      extensionAbilities.push(formAbility);
    }

    return modConfig;
  });
};

export default withHarmonyWidgets;

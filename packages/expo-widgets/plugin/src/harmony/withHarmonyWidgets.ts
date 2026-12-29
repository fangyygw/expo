import {
  ConfigPlugin,
  withDangerousMod,
  withHarmonyModuleJson5,
} from 'expo/config-plugins';
import fs from 'fs';
import path from 'path';

export type WidgetFamily =
  | 'systemSmall'
  | 'systemMedium'
  | 'systemLarge'
  | 'systemExtraLarge'
  | 'accessoryCircular'
  | 'accessoryRectangular'
  | 'accessoryInline';

export type WidgetConfig = {
  name: string;
  displayName?: string;
  description?: string;
  supportedFamilies?: WidgetFamily[];
  contentMarginsDisabled?: boolean;
  ios?: {
    supportedFamilies?: WidgetFamily[];
  };
};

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

function stringKeyForWidget(name: string, field: 'display_name' | 'description'): string {
  return `expo_widget_${name.replace(/[^a-zA-Z0-9_]/g, '_')}_${field}`;
}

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
  const seenNames = new Set<string>();
  const forms: HarmonyFormEntry[] = widgets.map((widget, index) => {
    if (!widget.name || !VALID_WIDGET_NAME.test(widget.name) || widget.name.includes('..')) {
      throw new Error(`Invalid widget name for HarmonyOS: "${String(widget.name)}"`);
    }
    if (seenNames.has(widget.name)) {
      throw new Error(`Duplicate widget name for HarmonyOS: "${widget.name}"`);
    }
    seenNames.add(widget.name);
    const families = widget.ios?.supportedFamilies ?? widget.supportedFamilies;
    const { supportDimensions, defaultDimension } = mapFamiliesToHarmonyDimensions(families);
    const displayKey = widget.displayName
      ? `$string:${stringKeyForWidget(widget.name, 'display_name')}`
      : '$string:app_name';
    const descriptionKey = widget.description
      ? `$string:${stringKeyForWidget(widget.name, 'description')}`
      : '$string:app_name';
    return {
      name: widget.name,
      displayName: displayKey,
      description: descriptionKey,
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

function upsertHarmonyStrings(harmonyRoot: string, entries: { name: string; value: string }[]): void {
  if (entries.length === 0) return;
  const stringJsonPath = path.join(
    harmonyRoot,
    'entry/src/main/resources/base/element/string.json'
  );
  fs.mkdirSync(path.dirname(stringJsonPath), { recursive: true });
  let parsed: { string?: { name: string; value: string }[] } = {};
  if (fs.existsSync(stringJsonPath)) {
    parsed = JSON.parse(fs.readFileSync(stringJsonPath, 'utf8'));
  }
  const list = Array.isArray(parsed.string) ? parsed.string : [];
  for (const entry of entries) {
    const existing = list.find((item) => item.name === entry.name);
    if (existing) {
      existing.value = entry.value;
    } else {
      list.push(entry);
    }
  }
  parsed.string = list;
  fs.writeFileSync(stringJsonPath, JSON.stringify(parsed, null, 2) + '\n', 'utf8');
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
  const stringEntries: { name: string; value: string }[] = [];
  for (const widget of widgets) {
    if (widget.displayName) {
      stringEntries.push({
        name: stringKeyForWidget(widget.name, 'display_name'),
        value: widget.displayName,
      });
    }
    if (widget.description) {
      stringEntries.push({
        name: stringKeyForWidget(widget.name, 'description'),
        value: widget.description,
      });
    }
  }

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
      upsertHarmonyStrings(harmonyRoot, stringEntries);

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

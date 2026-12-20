// @ts-ignore: uses flow
import normalizeColor from '@react-native/normalize-colors';
import assert from 'assert';
import { ExpoConfig } from 'expo/config';
import { ConfigPlugin, type HarmonyFile, withHarmonyModuleJson5 } from 'expo/config-plugins';

export const HARMONY_ROOT_VIEW_BACKGROUND_COLOR_KEY = 'expo.harmony.rootViewBackgroundColor';
export const HARMONY_USER_INTERFACE_STYLE_KEY = 'expo.harmony.userInterfaceStyle';

type HarmonySystemUIConfig = Pick<ExpoConfig, 'backgroundColor' | 'userInterfaceStyle'> & {
  harmony?: {
    backgroundColor?: string;
    userInterfaceStyle?: ExpoConfig['userInterfaceStyle'];
  };
};

type HarmonyMetadataEntry = {
  name: string;
  value?: string;
  resource?: string;
};

export function getHarmonyRootViewBackgroundColor(config: HarmonySystemUIConfig): string | null {
  return config.harmony?.backgroundColor || config.backgroundColor || null;
}

export function getHarmonyUserInterfaceStyle(
  config: HarmonySystemUIConfig
): ExpoConfig['userInterfaceStyle'] | undefined {
  const userInterfaceStyle = config.harmony?.userInterfaceStyle ?? config.userInterfaceStyle;

  assert(
    !userInterfaceStyle || ['automatic', 'light', 'dark'].includes(userInterfaceStyle),
    `expo-system-ui: Invalid userInterfaceStyle: "${userInterfaceStyle}"`
  );

  return userInterfaceStyle;
}

export function normalizeHarmonyBackgroundColor(backgroundColor: string): string {
  const normalized = normalizeColor(backgroundColor);
  if (normalized == null) {
    throw new Error(`Invalid background color on HarmonyOS: "${backgroundColor}"`);
  }
  const rgba = normalized >>> 0;
  const rgb = (rgba >>> 8).toString(16).padStart(6, '0');
  const alpha = rgba & 0xff;
  return alpha === 0xff ? `#${rgb}` : `#${alpha.toString(16).padStart(2, '0')}${rgb}`;
}

function upsertMetadata(
  ability: Record<string, any>,
  name: string,
  value: string | null | undefined
): void {
  const existing: HarmonyMetadataEntry[] = Array.isArray(ability.metadata)
    ? ability.metadata.filter((entry: HarmonyMetadataEntry) => entry?.name !== name)
    : [];

  if (value != null) {
    existing.push({ name, value });
  }

  if (existing.length > 0) {
    ability.metadata = existing;
  } else {
    delete ability.metadata;
  }
}

export function setHarmonySystemUIMetadata(
  config: HarmonySystemUIConfig,
  moduleJson5: HarmonyFile
): HarmonyFile {
  const backgroundColor = getHarmonyRootViewBackgroundColor(config);
  const userInterfaceStyle = getHarmonyUserInterfaceStyle(config);
  const normalizedColor = backgroundColor
    ? normalizeHarmonyBackgroundColor(backgroundColor)
    : null;

  const moduleSection = moduleJson5.module;
  const abilities: Record<string, any>[] | undefined = Array.isArray(moduleSection?.abilities)
    ? moduleSection.abilities
    : undefined;
  const targetAbility =
    abilities?.find((ability) => ability?.name === moduleSection?.mainElement) ?? abilities?.[0];

  if (!targetAbility) {
    return moduleJson5;
  }

  upsertMetadata(targetAbility, HARMONY_ROOT_VIEW_BACKGROUND_COLOR_KEY, normalizedColor);
  upsertMetadata(targetAbility, HARMONY_USER_INTERFACE_STYLE_KEY, userInterfaceStyle);

  return moduleJson5;
}

export const withHarmonySystemUI: ConfigPlugin = (config) => {
  return withHarmonyModuleJson5(config, (modConfig) => {
    modConfig.modResults = setHarmonySystemUIMetadata(
      modConfig as HarmonySystemUIConfig,
      modConfig.modResults
    );
    return modConfig;
  });
};

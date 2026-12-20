import {
  ConfigPlugin,
  withDangerousMod,
  withHarmonyModuleJson5,
  withPlugins,
} from 'expo/config-plugins';
import fs from 'fs';
import path from 'path';

import { getHarmonySplashConfig } from './getHarmonySplashConfig';
import { HarmonySplashConfig, Props } from './types';

export const HARMONY_SPLASH_COLOR_NAME = 'expo_splash_background';
export const HARMONY_SPLASH_ICON_NAME = 'expo_splash_icon';

const HARMONY_RESOURCES_DIR = 'entry/src/main/resources';
const SUPPORTED_IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);
const HEX_COLOR_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

type HarmonyColorEntry = {
  name: string;
  value: string;
};

type HarmonyColorResourceFile = {
  color?: HarmonyColorEntry[];
};

export function normalizeHarmonyColor(color: string, label = 'backgroundColor'): string {
  const trimmed = color.trim();
  if (!HEX_COLOR_PATTERN.test(trimmed)) {
    throw new Error(
      `[expo-splash-screen] Invalid HarmonyOS ${label} "${color}". Expected a hex color (#RGB, #ARGB, #RRGGBB, or #AARRGGBB).`
    );
  }
  return trimmed.toUpperCase();
}

async function readColorResourceFile(filePath: string): Promise<HarmonyColorEntry[]> {
  try {
    const raw = await fs.promises.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as HarmonyColorResourceFile;
    return Array.isArray(parsed.color) ? parsed.color : [];
  } catch (error: any) {
    if (error?.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

async function upsertHarmonyColorResource(
  filePath: string,
  name: string,
  value: string | undefined
): Promise<void> {
  const existing = await readColorResourceFile(filePath);
  const filtered = existing.filter((entry) => entry.name !== name);

  if (value === undefined) {
    if (filtered.length === existing.length) {
      return;
    }
    if (filtered.length === 0) {
      await fs.promises.rm(filePath, { force: true });
      return;
    }
    await fs.promises.writeFile(
      filePath,
      JSON.stringify({ color: filtered }, null, 2) + '\n',
      'utf8'
    );
    return;
  }

  await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
  const next: HarmonyColorEntry[] = [...filtered, { name, value }];
  await fs.promises.writeFile(filePath, JSON.stringify({ color: next }, null, 2) + '\n', 'utf8');
}

async function clearSplashMediaIcons(mediaDir: string): Promise<void> {
  let entries: string[];
  try {
    entries = await fs.promises.readdir(mediaDir);
  } catch (error: any) {
    if (error?.code === 'ENOENT') {
      return;
    }
    throw error;
  }

  await Promise.all(
    entries
      .filter((entry) => path.parse(entry).name === HARMONY_SPLASH_ICON_NAME)
      .map((entry) => fs.promises.rm(path.join(mediaDir, entry), { force: true }))
  );
}

async function copySplashMediaIcon(
  projectRoot: string,
  imagePath: string,
  mediaDir: string
): Promise<void> {
  const resolvedSource = path.isAbsolute(imagePath)
    ? imagePath
    : path.resolve(projectRoot, imagePath);
  const ext = path.extname(resolvedSource).toLowerCase();

  if (!SUPPORTED_IMAGE_EXTENSIONS.has(ext)) {
    throw new Error(
      `[expo-splash-screen] Unsupported HarmonyOS splash image extension "${ext || '(none)'}" for "${imagePath}". Expected one of: ${[...SUPPORTED_IMAGE_EXTENSIONS].join(', ')}.`
    );
  }

  try {
    await fs.promises.access(resolvedSource);
  } catch {
    throw new Error(
      `[expo-splash-screen] HarmonyOS splash image file not found: "${imagePath}" (resolved to "${resolvedSource}").`
    );
  }

  await fs.promises.mkdir(mediaDir, { recursive: true });
  await fs.promises.copyFile(resolvedSource, path.join(mediaDir, `${HARMONY_SPLASH_ICON_NAME}${ext}`));
}

export async function applyHarmonySplashResourcesAsync(
  splash: HarmonySplashConfig,
  projectRoot: string,
  harmonyProjectRoot: string
): Promise<void> {
  const resourcesRoot = path.join(harmonyProjectRoot, HARMONY_RESOURCES_DIR);
  const baseColorFile = path.join(resourcesRoot, 'base/element/color.json');
  const darkColorFile = path.join(resourcesRoot, 'dark/element/color.json');
  const baseMediaDir = path.join(resourcesRoot, 'base/media');
  const darkMediaDir = path.join(resourcesRoot, 'dark/media');

  const lightColor = normalizeHarmonyColor(splash.backgroundColor, 'backgroundColor');
  const darkColor = splash.dark?.backgroundColor
    ? normalizeHarmonyColor(splash.dark.backgroundColor, 'dark.backgroundColor')
    : undefined;

  await upsertHarmonyColorResource(baseColorFile, HARMONY_SPLASH_COLOR_NAME, lightColor);
  await upsertHarmonyColorResource(darkColorFile, HARMONY_SPLASH_COLOR_NAME, darkColor);

  await clearSplashMediaIcons(baseMediaDir);
  await clearSplashMediaIcons(darkMediaDir);

  if (splash.image) {
    await copySplashMediaIcon(projectRoot, splash.image, baseMediaDir);
    if (splash.dark?.image) {
      await copySplashMediaIcon(projectRoot, splash.dark.image, darkMediaDir);
    }
  }
}

const withHarmonySplashResources: ConfigPlugin<HarmonySplashConfig> = (config, splash) => {
  return withDangerousMod(config, [
    'harmony',
    async (modConfig) => {
      await applyHarmonySplashResourcesAsync(
        splash,
        modConfig.modRequest.projectRoot,
        modConfig.modRequest.platformProjectRoot
      );
      return modConfig;
    },
  ]);
};

const withHarmonySplashModuleJson5: ConfigPlugin<HarmonySplashConfig> = (config, splash) => {
  return withHarmonyModuleJson5(config, (modConfig) => {
    const moduleConfig = (modConfig.modResults.module ??= {});
    const abilities = moduleConfig.abilities;
    if (!Array.isArray(abilities) || abilities.length === 0) {
      return modConfig;
    }

    const mainElement = moduleConfig.mainElement;
    const mainAbility =
      abilities.find((ability: Record<string, any>) => ability?.name === mainElement) ??
      abilities[0];

    if (mainAbility && typeof mainAbility === 'object') {
      mainAbility.startWindowBackground = `$color:${HARMONY_SPLASH_COLOR_NAME}`;
      if (splash.image) {
        mainAbility.startWindowIcon = `$media:${HARMONY_SPLASH_ICON_NAME}`;
      } else if (mainAbility.startWindowIcon === `$media:${HARMONY_SPLASH_ICON_NAME}`) {
        mainAbility.startWindowIcon = '$media:app_icon';
      }
    }

    return modConfig;
  });
};

export const withHarmonySplashScreen: ConfigPlugin<Props> = (config, props) => {
  const splash = getHarmonySplashConfig(props);

  return withPlugins(config, [
    [withHarmonySplashResources, splash],
    [withHarmonySplashModuleJson5, splash],
  ]);
};

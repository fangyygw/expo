import { WarningAggregator } from 'expo/config-plugins';
import fs from 'fs/promises';
import path from 'path';

export const IMAGE_TYPES = ['.png', '.jpg', '.gif'];
export const FONT_TYPES = ['.otf', '.ttf'];
export const MEDIA_TYPES = ['.mp4', '.mp3', '.lottie', '.riv'];
export const MODEL_TYPES = ['.glb'];
export const ACCEPTED_TYPES = [
  '.json',
  '.db',
  ...IMAGE_TYPES,
  ...MEDIA_TYPES,
  ...FONT_TYPES,
  ...MODEL_TYPES,
];

export async function resolveAssetPaths(assets: string[], projectRoot: string) {
  const promises = assets.map(async (p) => {
    const resolvedPath = path.resolve(projectRoot, p);
    const stat = await fs.stat(resolvedPath);
    if (stat.isDirectory()) {
      const dir = await fs.readdir(resolvedPath);
      return dir.map((file) => path.join(resolvedPath, file));
    }
    return [resolvedPath];
  });
  return (await Promise.all(promises)).flat();
}

export function validateAssets(assets: string[], platform: 'harmony') {
  return assets.filter((asset) => {
    const rawExt = path.extname(asset);
    const ext = rawExt.toLowerCase();
    const accepted = ACCEPTED_TYPES.includes(ext);
    const isFont = FONT_TYPES.includes(ext);

    if (!accepted) {
      WarningAggregator.addWarningForPlatform(
        platform,
        'expo-asset',
        `\`${ext}\` is not a supported asset type`
      );
      return;
    }

    if (isFont) {
      WarningAggregator.addWarningForPlatform(
        platform,
        'expo-asset',
        `Fonts are not supported with the \`expo-asset\` plugin. Use \`expo-font\` instead. Ignoring ${asset}`
      );
      return;
    }
    return asset;
  });
}

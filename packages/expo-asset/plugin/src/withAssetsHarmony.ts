import { type ConfigPlugin, withDangerousMod } from 'expo/config-plugins';
import fs from 'fs/promises';
import path from 'path';

import { resolveAssetPaths, validateAssets } from './utils';

export const HARMONY_ASSETS_DIR = 'entry/src/main/resources/rawfile/expo-assets';
export const HARMONY_ASSETS_MANIFEST_FILE = 'manifest.json';

export type HarmonyAssetManifestEntry = {
  name: string;
  basename: string;
  file: string;
};

export type HarmonyAssetBundlePlan = {
  files: { sourcePath: string; outputFile: string }[];
  manifest: HarmonyAssetManifestEntry[];
};

export async function resolveHarmonyAssetPlan(
  assets: string[],
  projectRoot: string
): Promise<HarmonyAssetBundlePlan> {
  const resolved = await resolveAssetPaths(assets, projectRoot);
  const filePaths: string[] = [];

  for (const asset of resolved) {
    const stat = await fs.stat(asset);
    if (stat.isFile()) {
      filePaths.push(asset);
    }
  }

  const validAssets = validateAssets(filePaths, 'harmony');
  const outputBySource = new Map<string, string>();
  const usedFileNames = new Set<string>();
  const files: { sourcePath: string; outputFile: string }[] = [];
  const manifest: HarmonyAssetManifestEntry[] = [];

  for (const sourcePath of validAssets) {
    if (outputBySource.has(sourcePath)) {
      continue;
    }

    const parsed = path.parse(sourcePath);
    let candidateName = parsed.base;
    let suffix = 1;
    while (usedFileNames.has(candidateName.toLowerCase())) {
      candidateName = `${parsed.name}_${suffix++}${parsed.ext}`;
    }

    const outputFile = candidateName;
    usedFileNames.add(outputFile.toLowerCase());
    outputBySource.set(sourcePath, outputFile);
    files.push({ sourcePath, outputFile });
    manifest.push({
      name: parsed.name,
      basename: parsed.base,
      file: outputFile,
    });
  }

  return { files, manifest };
}

export const withAssetsHarmony: ConfigPlugin<string[]> = (config, assets) => {
  return withDangerousMod(config, [
    'harmony',
    async (config) => {
      const assetsDir = path.join(config.modRequest.platformProjectRoot, HARMONY_ASSETS_DIR);
      const { files, manifest } = await resolveHarmonyAssetPlan(
        assets,
        config.modRequest.projectRoot
      );

      await fs.rm(assetsDir, { recursive: true, force: true });
      await fs.mkdir(assetsDir, { recursive: true });

      await Promise.all(
        files.map(({ sourcePath, outputFile }) =>
          fs.copyFile(sourcePath, path.join(assetsDir, outputFile))
        )
      );

      await fs.writeFile(
        path.join(assetsDir, HARMONY_ASSETS_MANIFEST_FILE),
        JSON.stringify(manifest, null, 2) + '\n',
        'utf8'
      );

      return config;
    },
  ]);
};

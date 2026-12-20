import { type ConfigPlugin, withDangerousMod } from 'expo/config-plugins';
import fs from 'fs/promises';
import path from 'path';

import { resolveFontPaths } from './utils';
import type { Font } from './withFonts';

export const HARMONY_FONTS_DIR = 'entry/src/main/resources/rawfile/expo-fonts';
export const HARMONY_MANIFEST_FILE = 'manifest.json';

export type HarmonyFontManifestEntry = {
  fontFamily: string;
  file: string;
};

export type HarmonyFontBundlePlan = {
  files: { sourcePath: string; outputFile: string }[];
  manifest: HarmonyFontManifestEntry[];
};

function isSupportedHarmonyFont(filePath: string): boolean {
  const ext = path.extname(filePath).toLowerCase();
  return ext === '.ttf' || ext === '.otf';
}

export async function resolveHarmonyFontPlan(
  fonts: Font[],
  projectRoot: string
): Promise<HarmonyFontBundlePlan> {
  const candidates: { fontFamily: string; sourcePath: string }[] = [];

  for (const item of fonts) {
    if (typeof item === 'string') {
      const resolved = await resolveFontPaths([item], projectRoot);
      for (const asset of resolved) {
        if (!isSupportedHarmonyFont(asset)) {
          continue;
        }
        candidates.push({
          fontFamily: path.parse(asset).name,
          sourcePath: asset,
        });
      }
      continue;
    }

    const family = item.fontFamily.trim();
    if (!family) {
      continue;
    }
    const defPaths = item.fontDefinitions.map((definition) => definition.path);
    const resolved = await resolveFontPaths(defPaths, projectRoot);
    for (const asset of resolved) {
      if (!isSupportedHarmonyFont(asset)) {
        continue;
      }
      candidates.push({
        fontFamily: family,
        sourcePath: asset,
      });
    }
  }

  const outputBySource = new Map<string, string>();
  const usedFileNames = new Set<string>();
  const files: { sourcePath: string; outputFile: string }[] = [];
  const manifest: HarmonyFontManifestEntry[] = [];
  const seenManifestKeys = new Set<string>();

  for (const { fontFamily, sourcePath } of candidates) {
    let outputFile = outputBySource.get(sourcePath);
    if (!outputFile) {
      const parsed = path.parse(sourcePath);
      let candidateName = parsed.base;
      let suffix = 1;
      while (usedFileNames.has(candidateName.toLowerCase())) {
        candidateName = `${parsed.name}_${suffix++}${parsed.ext}`;
      }
      outputFile = candidateName;
      usedFileNames.add(outputFile.toLowerCase());
      outputBySource.set(sourcePath, outputFile);
      files.push({ sourcePath, outputFile });
    }

    const manifestKey = `${fontFamily}\0${outputFile}`;
    if (!seenManifestKeys.has(manifestKey)) {
      seenManifestKeys.add(manifestKey);
      manifest.push({ fontFamily, file: outputFile });
    }
  }

  return { files, manifest };
}

export const withFontsHarmony: ConfigPlugin<Font[]> = (config, fonts) => {
  return withDangerousMod(config, [
    'harmony',
    async (config) => {
      const fontsDir = path.join(config.modRequest.platformProjectRoot, HARMONY_FONTS_DIR);
      const { files, manifest } = await resolveHarmonyFontPlan(
        fonts,
        config.modRequest.projectRoot
      );

      await fs.rm(fontsDir, { recursive: true, force: true });
      await fs.mkdir(fontsDir, { recursive: true });

      await Promise.all(
        files.map(({ sourcePath, outputFile }) =>
          fs.copyFile(sourcePath, path.join(fontsDir, outputFile))
        )
      );

      await fs.writeFile(
        path.join(fontsDir, HARMONY_MANIFEST_FILE),
        JSON.stringify(manifest, null, 2) + '\n',
        'utf8'
      );

      return config;
    },
  ]);
};

import { type ConfigPlugin } from 'expo/config-plugins';
import type { Font } from './withFonts';
export declare const HARMONY_FONTS_DIR = "entry/src/main/resources/rawfile/expo-fonts";
export declare const HARMONY_MANIFEST_FILE = "manifest.json";
export type HarmonyFontManifestEntry = {
    fontFamily: string;
    file: string;
};
export type HarmonyFontBundlePlan = {
    files: {
        sourcePath: string;
        outputFile: string;
    }[];
    manifest: HarmonyFontManifestEntry[];
};
export declare function resolveHarmonyFontPlan(fonts: Font[], projectRoot: string): Promise<HarmonyFontBundlePlan>;
export declare const withFontsHarmony: ConfigPlugin<Font[]>;

import { type ConfigPlugin } from 'expo/config-plugins';
export declare const HARMONY_ASSETS_DIR = "entry/src/main/resources/rawfile/expo-assets";
export declare const HARMONY_ASSETS_MANIFEST_FILE = "manifest.json";
export type HarmonyAssetManifestEntry = {
    name: string;
    basename: string;
    file: string;
};
export type HarmonyAssetBundlePlan = {
    files: {
        sourcePath: string;
        outputFile: string;
    }[];
    manifest: HarmonyAssetManifestEntry[];
};
export declare function resolveHarmonyAssetPlan(assets: string[], projectRoot: string): Promise<HarmonyAssetBundlePlan>;
export declare const withAssetsHarmony: ConfigPlugin<string[]>;

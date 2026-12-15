import { type ForwardedBaseModOptions } from './createBaseMod';
import type { ExportedConfig, Mod } from '../Plugin.types';
declare const files: {
    moduleJson5: string;
    appJson5: string;
    buildProfile: string;
    ohPackage: string;
    entryOhPackage: string;
};
export type HarmonyFile = Record<string, any>;
export type HarmonyMods = Partial<Record<keyof typeof files, Mod<HarmonyFile>>> & {
    dangerous?: Mod<unknown>;
    finalized?: Mod<unknown>;
};
export declare const withHarmonyModuleJson5: (config: ExportedConfig, action: Mod<HarmonyFile>) => ExportedConfig;
export declare const withHarmonyAppJson5: (config: ExportedConfig, action: Mod<HarmonyFile>) => ExportedConfig;
export declare const withHarmonyBuildProfile: (config: ExportedConfig, action: Mod<HarmonyFile>) => ExportedConfig;
export declare const withHarmonyOhPackage: (config: ExportedConfig, action: Mod<HarmonyFile>) => ExportedConfig;
export declare const withHarmonyEntryOhPackage: (config: ExportedConfig, action: Mod<HarmonyFile>) => ExportedConfig;
export declare function withHarmonyPermissions(config: ExportedConfig, permissions: string[]): ExportedConfig;
export declare function withHarmonyBaseMods(config: ExportedConfig, props?: ForwardedBaseModOptions): ExportedConfig;
export {};

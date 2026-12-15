import { getConfig } from '@expo/config';
import { type ModPlatform } from '@expo/config-plugins';
export declare function getPrebuildConfigAsync(projectRoot: string, props: {
    bundleIdentifier?: string;
    packageName?: string;
    platforms: ModPlatform[];
}): Promise<ReturnType<typeof getConfig>>;
export declare function compileHarmonyModsAsync(projectRoot: string, harmonyProjectRoot: string): Promise<import("@expo/config-plugins").ExportedConfig>;

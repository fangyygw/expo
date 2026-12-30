import type { ConfigT } from '@expo/metro/metro-config';
type Resolver = NonNullable<ConfigT['resolver']['resolveRequest']>;
export declare function getHarmonyAliases(projectRoot: string, names: string[]): Record<string, string>;
export declare function createHarmonyResolver(projectRoot: string, resolve: Resolver, harmonyAliases?: Record<string, string>, companions?: CompanionIndex): Resolver;
type CompanionIndex = {
    root: string;
    modules: Record<string, {
        source?: string;
        dir: string;
        files: string[];
        exports?: Record<string, string>;
    }>;
};
export declare function withCompanionFiles(resolve: Resolver, index: CompanionIndex, appRoot?: string): Resolver;
export {};

import type { ModuleDescriptor, ModuleDescriptorHarmony, PackageRevision } from '../types';
export declare function resolveModuleAsync(packageName: string, revision: PackageRevision): Promise<ModuleDescriptorHarmony | null>;
export declare function resolveExtraBuildDependenciesAsync(): Promise<null>;
export declare function generateHarmonyProviderAsync(modules: ModuleDescriptor[], target: string): Promise<void>;

import fs from 'fs';
import path from 'path';

import type { PackageRevision, SupportedPlatform } from '../types';
import { discoverExpoModuleConfigAsync } from '../ExpoModuleConfig';
import { scanDependenciesRecursively } from './resolution';
import { scanDependenciesFromRNProjectConfig } from './rncliLocal';
import { scanDependenciesInSearchPath } from './scanning';
import {
  type DependencyResolution,
  type ResolutionResult,
  DependencyResolutionSource,
} from './types';
import { filterMapResolutionResult, mergeResolutionResults } from './utils';
import { resolveExpoModule } from '../autolinking/findModules';
import type { AutolinkingOptions } from '../commands/autolinkingOptions';
import { createAutolinkingOptionsLoader } from '../commands/autolinkingOptions';
import { createMemoizer, type Memoizer } from '../memoize';
import { getSupportPackageForPlatform } from '../platforms';
import type { RNConfigReactNativeProjectConfig } from '../reactNativeConfig';
import { resolveReactNativeModule } from '../reactNativeConfig';
import { loadConfigAsync } from '../reactNativeConfig/config';

export interface CachedDependenciesSearchOptions {
  includeNames: Set<string>;
  excludeNames: Set<string>;
  searchPaths: string[];
}

export interface CachedDependenciesLinker {
  memoizer: Memoizer;
  getAppRoot?(): Promise<string>;
  getOptionsForPlatform(
    platform: SupportedPlatform,
    extraInclude?: string[]
  ): Promise<CachedDependenciesSearchOptions>;
  loadReactNativeProjectConfig(): Promise<RNConfigReactNativeProjectConfig | null>;
  scanDependenciesFromRNProjectConfig(): Promise<ResolutionResult>;
  scanDependenciesRecursively(): Promise<ResolutionResult>;
  scanDependenciesInSearchPath(searchPath: string): Promise<ResolutionResult>;
}

export function makeCachedDependenciesLinker(params: {
  projectRoot: string;
}): CachedDependenciesLinker {
  const memoizer = createMemoizer();

  const autolinkingOptionsLoader = createAutolinkingOptionsLoader({
    projectRoot: params.projectRoot,
  });

  let appRoot: Promise<string> | undefined;
  const getAppRoot = () => appRoot || (appRoot = autolinkingOptionsLoader.getAppRoot());

  const dependenciesResultBySearchPath = new Map<string, Promise<ResolutionResult>>();
  let reactNativeProjectConfig: Promise<RNConfigReactNativeProjectConfig | null> | undefined;
  let reactNativeProjectConfigDependencies: Promise<ResolutionResult> | undefined;
  let recursiveDependencies: Promise<ResolutionResult> | undefined;

  return {
    memoizer,
    getAppRoot,
    async getOptionsForPlatform(platform, extraInclude) {
      const options = await autolinkingOptionsLoader.getPlatformOptions(platform);
      return makeCachedDependenciesSearchOptions(options, extraInclude);
    },
    async loadReactNativeProjectConfig() {
      if (reactNativeProjectConfig === undefined) {
        reactNativeProjectConfig = memoizer.call(
          loadConfigAsync,
          await getAppRoot()
        ) as Promise<RNConfigReactNativeProjectConfig | null>;
      }
      return reactNativeProjectConfig;
    },
    async scanDependenciesFromRNProjectConfig() {
      if (reactNativeProjectConfigDependencies === undefined) {
        reactNativeProjectConfigDependencies = memoizer.withMemoizer(async () => {
          return await scanDependenciesFromRNProjectConfig(
            await getAppRoot(),
            await this.loadReactNativeProjectConfig()
          );
        });
      }
      return reactNativeProjectConfigDependencies;
    },
    async scanDependenciesRecursively() {
      if (recursiveDependencies === undefined) {
        recursiveDependencies = memoizer.withMemoizer(async () => {
          return scanDependenciesRecursively(await getAppRoot());
        });
      }
      return recursiveDependencies;
    },
    async scanDependenciesInSearchPath(searchPath: string) {
      let result = dependenciesResultBySearchPath.get(searchPath);
      if (!result) {
        dependenciesResultBySearchPath.set(
          searchPath,
          (result = memoizer.withMemoizer(scanDependenciesInSearchPath, searchPath))
        );
      }
      return result;
    },
  };
}

export async function isNativeModuleAsync(
  resolution: DependencyResolution,
  reactNativeProjectConfig: RNConfigReactNativeProjectConfig | null,
  platform: SupportedPlatform,
  excludeNames: Set<string>
) {
  const [reactNativeModule, expoModule] = await Promise.all([
    resolveReactNativeModule(resolution, reactNativeProjectConfig, platform, excludeNames),
    resolveExpoModule(resolution, platform, excludeNames),
  ]);
  return !!reactNativeModule || !!expoModule;
}

export async function scanDependencyResolutionsForPlatform(
  linker: CachedDependenciesLinker,
  platform: SupportedPlatform,
  extraInclude?: string[]
): Promise<ResolutionResult> {
  const opts = await linker.getOptionsForPlatform(platform, extraInclude);
  const reactNativeProjectConfig = await linker.loadReactNativeProjectConfig();

  const resolutions = mergeResolutionResults(
    await Promise.all([
      linker.scanDependenciesFromRNProjectConfig(),
      ...opts.searchPaths.map((searchPath) => {
        return linker.scanDependenciesInSearchPath(searchPath);
      }),
      linker.scanDependenciesRecursively(),
    ])
  );

  return await linker.memoizer.withMemoizer(async () => {
    const dependencies = await filterMapResolutionResult(resolutions, async (resolution) => {
      if (opts.excludeNames.has(resolution.name)) {
        return null;
      } else if (opts.includeNames.has(resolution.name)) {
        return resolution;
      } else if (resolution.source === DependencyResolutionSource.RN_CLI_LOCAL) {
        // If the dependency was resolved frpom the React Native project config, we'll only
        // attempt to resolve it as a React Native module
        const reactNativeModuleDesc = await resolveReactNativeModule(
          resolution,
          reactNativeProjectConfig,
          platform,
          opts.excludeNames
        );
        if (!reactNativeModuleDesc) {
          return null;
        }
      } else {
        const isNativeModule = await isNativeModuleAsync(
          resolution,
          reactNativeProjectConfig,
          platform,
          opts.excludeNames
        );
        if (!isNativeModule) {
          return null;
        }
      }
      return resolution;
    });

    // OOT platforms (tvos/macos/harmony) ship their react-native fork as a separately-named package
    // Include it in the sticky output so the module resolver can deduplicate and redirect to it
    const supportPackage = getSupportPackageForPlatform(platform);
    if (supportPackage && supportPackage !== 'react-native') {
      const supportResolution = resolutions[supportPackage];
      if (supportResolution) {
        dependencies[supportPackage] = { ...supportResolution, name: supportPackage };
      } else if (platform === 'harmony' && linker.getAppRoot) {
        const appRoot = await linker.getAppRoot();
        const companionSupport = resolveHarmonyCompanionSupportPackage(appRoot, supportPackage);
        if (companionSupport) {
          dependencies[supportPackage] = companionSupport;
        }
      }
    }

    if (platform === 'harmony' && linker.getAppRoot) {
      const appRoot = await linker.getAppRoot();
      const companionModules = await resolveHarmonyCompanionDependencies(
        appRoot,
        opts.excludeNames
      );
      for (const [name, dep] of Object.entries(companionModules)) {
        if (dep && !dependencies[name]) {
          dependencies[name] = dep;
        }
      }
    }

    return dependencies;
  });
}

function loadHarmonyCompanionIndex(appRoot: string): {
  root?: string;
  modules?: Record<string, { name: string; dir: string; version: string; native?: boolean }>;
} | null {
  try {
    const entry = require.resolve('expo/harmony/companion-index.cjs', { paths: [appRoot] });
    return require(entry)(appRoot) ?? null;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'MODULE_NOT_FOUND' || code === 'ERR_PACKAGE_PATH_NOT_EXPORTED') return null;
    throw error;
  }
}

function resolveHarmonyCompanionSupportPackage(
  appRoot: string,
  supportPackage: string
): DependencyResolution | null {
  const index = loadHarmonyCompanionIndex(appRoot);
  const roots = [index?.root, path.join(appRoot, '.expo/node_modules')].filter(
    (dir): dir is string => typeof dir === 'string' && dir.length > 0
  );
  for (const base of roots) {
    try {
      const pkgPath = require.resolve(`${supportPackage}/package.json`, { paths: [base] });
      const pkgDir = path.dirname(pkgPath);
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      return {
        source: DependencyResolutionSource.RECURSIVE_RESOLUTION,
        name: supportPackage,
        version: typeof pkg.version === 'string' ? pkg.version : '',
        path: pkgDir,
        originPath: pkgDir,
        duplicates: null,
        depth: 0,
      };
    } catch {
      // continue searching
    }
  }
  return null;
}

async function resolveHarmonyCompanionDependencies(
  appRoot: string,
  excludeNames: Set<string>
): Promise<ResolutionResult> {
  const index = loadHarmonyCompanionIndex(appRoot);
  if (!index?.modules) return {};
  const result: ResolutionResult = {};
  for (const [name, record] of Object.entries(index.modules)) {
    if (!record.native || excludeNames.has(name)) continue;
    const config = await discoverExpoModuleConfigAsync(record.dir);
    if (!config?.supportsPlatform('harmony')) continue;
    result[name] = {
      source: DependencyResolutionSource.RECURSIVE_RESOLUTION,
      name,
      version: record.version,
      path: record.dir,
      originPath: record.dir,
      duplicates: null,
      depth: 0,
    };
  }
  return result;
}

export async function scanExpoModuleResolutionsForPlatform(
  linker: CachedDependenciesLinker,
  platform: SupportedPlatform,
  extraInclude?: string[]
): Promise<Record<string, PackageRevision>> {
  const { excludeNames, searchPaths } = await linker.getOptionsForPlatform(platform, extraInclude);
  const resolutions = mergeResolutionResults(
    await Promise.all(
      [
        ...searchPaths.map((searchPath) => {
          return linker.scanDependenciesInSearchPath(searchPath);
        }),
        linker.scanDependenciesRecursively(),
      ].filter((x) => x != null)
    )
  );
  return await linker.memoizer.withMemoizer(async () => {
    const modules = await filterMapResolutionResult(resolutions, async (resolution) => {
      return !excludeNames.has(resolution.name)
        ? await resolveExpoModule(resolution, platform, excludeNames)
        : null;
    });
    if (platform === 'harmony' && linker.getAppRoot) {
      const appRoot = await linker.getAppRoot();
      const index = loadHarmonyCompanionIndex(appRoot);
      if (index?.modules) {
        for (const [name, record] of Object.entries(index.modules)) {
          if (!record.native || excludeNames.has(name)) continue;
          if (modules[record.name]) {
            if (!modules[name]) {
              modules[name] = { ...modules[record.name]!, name };
            }
            delete modules[record.name];
            continue;
          }
          if (modules[name]) continue;
          const config = await discoverExpoModuleConfigAsync(record.dir);
          if (!config?.supportsPlatform('harmony')) continue;
          modules[name] = {
            name,
            path: record.dir,
            version: record.version,
            config,
            duplicates: [],
          };
        }
      }
    }
    return modules;
  });
}

const makeCachedDependenciesSearchOptions = (
  options: AutolinkingOptions,
  extraInclude?: string[]
) => ({
  excludeNames: new Set(options.exclude),
  includeNames: new Set(extraInclude ? [...options.include, ...extraInclude] : options.include),
  searchPaths:
    options.nativeModulesDir && fs.existsSync(options.nativeModulesDir)
      ? [options.nativeModulesDir, ...(options.searchPaths ?? [])]
      : (options.searchPaths ?? []),
});

"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.makeCachedDependenciesLinker = makeCachedDependenciesLinker;
exports.isNativeModuleAsync = isNativeModuleAsync;
exports.scanDependencyResolutionsForPlatform = scanDependencyResolutionsForPlatform;
exports.scanExpoModuleResolutionsForPlatform = scanExpoModuleResolutionsForPlatform;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const ExpoModuleConfig_1 = require("../ExpoModuleConfig");
const resolution_1 = require("./resolution");
const rncliLocal_1 = require("./rncliLocal");
const scanning_1 = require("./scanning");
const types_1 = require("./types");
const utils_1 = require("./utils");
const findModules_1 = require("../autolinking/findModules");
const autolinkingOptions_1 = require("../commands/autolinkingOptions");
const memoize_1 = require("../memoize");
const platforms_1 = require("../platforms");
const reactNativeConfig_1 = require("../reactNativeConfig");
const config_1 = require("../reactNativeConfig/config");
function makeCachedDependenciesLinker(params) {
    const memoizer = (0, memoize_1.createMemoizer)();
    const autolinkingOptionsLoader = (0, autolinkingOptions_1.createAutolinkingOptionsLoader)({
        projectRoot: params.projectRoot,
    });
    let appRoot;
    const getAppRoot = () => appRoot || (appRoot = autolinkingOptionsLoader.getAppRoot());
    const dependenciesResultBySearchPath = new Map();
    let reactNativeProjectConfig;
    let reactNativeProjectConfigDependencies;
    let recursiveDependencies;
    return {
        memoizer,
        getAppRoot,
        async getOptionsForPlatform(platform, extraInclude) {
            const options = await autolinkingOptionsLoader.getPlatformOptions(platform);
            return makeCachedDependenciesSearchOptions(options, extraInclude);
        },
        async loadReactNativeProjectConfig() {
            if (reactNativeProjectConfig === undefined) {
                reactNativeProjectConfig = memoizer.call(config_1.loadConfigAsync, await getAppRoot());
            }
            return reactNativeProjectConfig;
        },
        async scanDependenciesFromRNProjectConfig() {
            if (reactNativeProjectConfigDependencies === undefined) {
                reactNativeProjectConfigDependencies = memoizer.withMemoizer(async () => {
                    return await (0, rncliLocal_1.scanDependenciesFromRNProjectConfig)(await getAppRoot(), await this.loadReactNativeProjectConfig());
                });
            }
            return reactNativeProjectConfigDependencies;
        },
        async scanDependenciesRecursively() {
            if (recursiveDependencies === undefined) {
                recursiveDependencies = memoizer.withMemoizer(async () => {
                    return (0, resolution_1.scanDependenciesRecursively)(await getAppRoot());
                });
            }
            return recursiveDependencies;
        },
        async scanDependenciesInSearchPath(searchPath) {
            let result = dependenciesResultBySearchPath.get(searchPath);
            if (!result) {
                dependenciesResultBySearchPath.set(searchPath, (result = memoizer.withMemoizer(scanning_1.scanDependenciesInSearchPath, searchPath)));
            }
            return result;
        },
    };
}
async function isNativeModuleAsync(resolution, reactNativeProjectConfig, platform, excludeNames) {
    const [reactNativeModule, expoModule] = await Promise.all([
        (0, reactNativeConfig_1.resolveReactNativeModule)(resolution, reactNativeProjectConfig, platform, excludeNames),
        (0, findModules_1.resolveExpoModule)(resolution, platform, excludeNames),
    ]);
    return !!reactNativeModule || !!expoModule;
}
async function scanDependencyResolutionsForPlatform(linker, platform, extraInclude) {
    const opts = await linker.getOptionsForPlatform(platform, extraInclude);
    const reactNativeProjectConfig = await linker.loadReactNativeProjectConfig();
    const resolutions = (0, utils_1.mergeResolutionResults)(await Promise.all([
        linker.scanDependenciesFromRNProjectConfig(),
        ...opts.searchPaths.map((searchPath) => {
            return linker.scanDependenciesInSearchPath(searchPath);
        }),
        linker.scanDependenciesRecursively(),
    ]));
    return await linker.memoizer.withMemoizer(async () => {
        const dependencies = await (0, utils_1.filterMapResolutionResult)(resolutions, async (resolution) => {
            if (opts.excludeNames.has(resolution.name)) {
                return null;
            }
            else if (opts.includeNames.has(resolution.name)) {
                return resolution;
            }
            else if (resolution.source === types_1.DependencyResolutionSource.RN_CLI_LOCAL) {
                // If the dependency was resolved frpom the React Native project config, we'll only
                // attempt to resolve it as a React Native module
                const reactNativeModuleDesc = await (0, reactNativeConfig_1.resolveReactNativeModule)(resolution, reactNativeProjectConfig, platform, opts.excludeNames);
                if (!reactNativeModuleDesc) {
                    return null;
                }
            }
            else {
                const isNativeModule = await isNativeModuleAsync(resolution, reactNativeProjectConfig, platform, opts.excludeNames);
                if (!isNativeModule) {
                    return null;
                }
            }
            return resolution;
        });
        // OOT platforms (tvos/macos/harmony) ship their react-native fork as a separately-named package
        // Include it in the sticky output so the module resolver can deduplicate and redirect to it
        const supportPackage = (0, platforms_1.getSupportPackageForPlatform)(platform);
        if (supportPackage && supportPackage !== 'react-native') {
            const supportResolution = resolutions[supportPackage];
            if (supportResolution) {
                dependencies[supportPackage] = { ...supportResolution, name: supportPackage };
            }
            else if (platform === 'harmony' && linker.getAppRoot) {
                const appRoot = await linker.getAppRoot();
                const companionSupport = resolveHarmonyCompanionSupportPackage(appRoot, supportPackage);
                if (companionSupport) {
                    dependencies[supportPackage] = companionSupport;
                }
            }
        }
        if (platform === 'harmony' && linker.getAppRoot) {
            const appRoot = await linker.getAppRoot();
            const companionModules = await resolveHarmonyCompanionDependencies(appRoot, opts.excludeNames);
            for (const [name, dep] of Object.entries(companionModules)) {
                if (dep && !dependencies[name]) {
                    dependencies[name] = dep;
                }
            }
        }
        return dependencies;
    });
}
function loadHarmonyCompanionIndex(appRoot) {
    try {
        const entry = require.resolve('expo/harmony/companion-index.cjs', { paths: [appRoot] });
        return require(entry)(appRoot) ?? null;
    }
    catch (error) {
        const code = error.code;
        if (code === 'MODULE_NOT_FOUND' || code === 'ERR_PACKAGE_PATH_NOT_EXPORTED')
            return null;
        throw error;
    }
}
function resolveHarmonyCompanionSupportPackage(appRoot, supportPackage) {
    const index = loadHarmonyCompanionIndex(appRoot);
    const roots = [index?.root, path_1.default.join(appRoot, '.expo/node_modules')].filter((dir) => typeof dir === 'string' && dir.length > 0);
    for (const base of roots) {
        try {
            const pkgPath = require.resolve(`${supportPackage}/package.json`, { paths: [base] });
            const pkgDir = path_1.default.dirname(pkgPath);
            const pkg = JSON.parse(fs_1.default.readFileSync(pkgPath, 'utf8'));
            return {
                source: types_1.DependencyResolutionSource.RECURSIVE_RESOLUTION,
                name: supportPackage,
                version: typeof pkg.version === 'string' ? pkg.version : '',
                path: pkgDir,
                originPath: pkgDir,
                duplicates: null,
                depth: 0,
            };
        }
        catch {
            // continue searching
        }
    }
    return null;
}
async function resolveHarmonyCompanionDependencies(appRoot, excludeNames) {
    const index = loadHarmonyCompanionIndex(appRoot);
    if (!index?.modules)
        return {};
    const result = {};
    for (const [name, record] of Object.entries(index.modules)) {
        if (!record.native || excludeNames.has(name))
            continue;
        const config = await (0, ExpoModuleConfig_1.discoverExpoModuleConfigAsync)(record.dir);
        if (!config?.supportsPlatform('harmony'))
            continue;
        result[name] = {
            source: types_1.DependencyResolutionSource.RECURSIVE_RESOLUTION,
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
async function scanExpoModuleResolutionsForPlatform(linker, platform, extraInclude) {
    const { excludeNames, searchPaths } = await linker.getOptionsForPlatform(platform, extraInclude);
    const resolutions = (0, utils_1.mergeResolutionResults)(await Promise.all([
        ...searchPaths.map((searchPath) => {
            return linker.scanDependenciesInSearchPath(searchPath);
        }),
        linker.scanDependenciesRecursively(),
    ].filter((x) => x != null)));
    return await linker.memoizer.withMemoizer(async () => {
        const modules = await (0, utils_1.filterMapResolutionResult)(resolutions, async (resolution) => {
            return !excludeNames.has(resolution.name)
                ? await (0, findModules_1.resolveExpoModule)(resolution, platform, excludeNames)
                : null;
        });
        if (platform === 'harmony' && linker.getAppRoot) {
            const appRoot = await linker.getAppRoot();
            const index = loadHarmonyCompanionIndex(appRoot);
            if (index?.modules) {
                for (const [name, record] of Object.entries(index.modules)) {
                    if (!record.native || excludeNames.has(name))
                        continue;
                    if (modules[record.name]) {
                        if (!modules[name]) {
                            modules[name] = { ...modules[record.name], name };
                        }
                        delete modules[record.name];
                        continue;
                    }
                    if (modules[name])
                        continue;
                    const config = await (0, ExpoModuleConfig_1.discoverExpoModuleConfigAsync)(record.dir);
                    if (!config?.supportsPlatform('harmony'))
                        continue;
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
const makeCachedDependenciesSearchOptions = (options, extraInclude) => ({
    excludeNames: new Set(options.exclude),
    includeNames: new Set(extraInclude ? [...options.include, ...extraInclude] : options.include),
    searchPaths: options.nativeModulesDir && fs_1.default.existsSync(options.nativeModulesDir)
        ? [options.nativeModulesDir, ...(options.searchPaths ?? [])]
        : (options.searchPaths ?? []),
});
//# sourceMappingURL=CachedDependenciesLinker.js.map
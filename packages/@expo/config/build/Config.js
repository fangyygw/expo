"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPlatformsFromConfig = getPlatformsFromConfig;
exports.getConfig = getConfig;
exports.getPackageJson = getPackageJson;
exports.getConfigFilePaths = getConfigFilePaths;
exports.modifyConfigAsync = modifyConfigAsync;
exports.getWebOutputPath = getWebOutputPath;
exports.getNameFromConfig = getNameFromConfig;
exports.getDefaultTarget = getDefaultTarget;
exports.getProjectConfigDescription = getProjectConfigDescription;
exports.getProjectConfigDescriptionWithPaths = getProjectConfigDescriptionWithPaths;
const json_file_1 = __importDefault(require("@expo/json-file"));
const require_utils_1 = require("@expo/require-utils");
const glob_1 = require("glob");
const path_1 = __importDefault(require("path"));
const semver_1 = __importDefault(require("semver"));
const slugify_1 = __importDefault(require("slugify"));
const util_1 = require("util");
const getConfig_1 = require("./getConfig");
const getExpoSDKVersion_1 = require("./getExpoSDKVersion");
const mergeConfig_1 = require("./mergeConfig");
const withConfigPlugins_1 = require("./plugins/withConfigPlugins");
const withInternal_1 = require("./plugins/withInternal");
const resolvePackageJson_1 = require("./resolvePackageJson");
let hasWarnedAboutRootConfig = false;
/**
 * If a config has an `expo` object then that will be used as the config.
 * This method reduces out other top level values if an `expo` object exists.
 *
 * @param config Input config object to reduce
 */
function reduceExpoObject(config) {
    if (!config)
        return config || null;
    if (config.expo && !hasWarnedAboutRootConfig) {
        const keys = Object.keys(config).filter((key) => key !== 'expo');
        if (keys.length) {
            hasWarnedAboutRootConfig = true;
            const ansiYellow = (str) => `\u001B[33m${str}\u001B[0m`;
            const ansiGray = (str) => `\u001B[90m${str}\u001B[0m`;
            const ansiBold = (str) => `\u001B[1m${str}\u001B[22m`;
            const plural = keys.length > 1;
            console.warn(ansiYellow(ansiBold('Warning: ') +
                `Root-level ${ansiBold(`"expo"`)} object found. Ignoring extra key${plural ? 's' : ''} in Expo config: ${keys
                    .map((key) => `"${key}"`)
                    .join(', ')}\n` +
                ansiGray(`Learn more: https://expo.fyi/root-expo-object`)));
        }
    }
    const { mods, ...expo } = config.expo ?? config;
    return {
        expo,
        mods,
    };
}
/**
 * Get all platforms that a project is currently capable of running.
 *
 * @param projectRoot
 * @param exp
 */
function getSupportedPlatforms(projectRoot, exp) {
    const platforms = [];
    if ((0, require_utils_1.resolveFrom)(projectRoot, 'react-native/package.json')) {
        platforms.push('ios', 'android');
    }
    if ((0, require_utils_1.resolveFrom)(projectRoot, 'react-dom/package.json')) {
        platforms.push('web');
    }
    if ((0, require_utils_1.resolveFrom)(projectRoot, '@react-native-oh/react-native-harmony/package.json') ||
        (0, require_utils_1.resolveFrom)(projectRoot, 'expo/harmony/companion-index.cjs')) {
        platforms.push('harmony');
    }
    if (exp.experiments?.outOfTreePlatforms) {
        if ((0, require_utils_1.resolveFrom)(projectRoot, 'react-native-tvos/package.json')) {
            platforms.push('tvos');
        }
        if ((0, require_utils_1.resolveFrom)(projectRoot, 'react-native-macos/package.json')) {
            platforms.push('macos');
        }
    }
    return platforms;
}
/**
 * Resolves the platforms a project targets, as configured or detected.
 *
 * @param projectRoot
 * @param exp
 */
function getPlatformsFromConfig(projectRoot, exp) {
    let platforms = exp?.platforms ?? getSupportedPlatforms(projectRoot, exp);
    // TODO(@kitten): Update when XDL schema is modified
    if (!exp.experiments?.outOfTreePlatforms) {
        platforms = platforms.filter((platform) => platform === 'android' || platform === 'ios' || platform === 'web' || platform === 'harmony');
    }
    return platforms;
}
/**
 * Evaluate the config for an Expo project.
 * If a function is exported from the `app.config.js` then a partial config will be passed as an argument.
 * The partial config is composed from any existing app.json, and certain fields from the `package.json` like name and description.
 *
 * If options.isPublicConfig is true, the Expo config will include only public-facing options (omitting private keys).
 * The resulting config should be suitable for hosting or embedding in a publicly readable location.
 *
 * **Example**
 * ```js
 * module.exports = function({ config }) {
 *   // mutate the config before returning it.
 *   config.slug = 'new slug'
 *   return { expo: config };
 * }
 * ```
 *
 * **Supports**
 * - `app.config.ts`
 * - `app.config.js`
 * - `app.config.json`
 * - `app.json`
 *
 * @param projectRoot the root folder containing all of your application code
 * @param options enforce criteria for a project config
 */
function getConfig(projectRoot, options = {}) {
    const paths = getConfigFilePaths(projectRoot);
    const rawStaticConfig = paths.staticConfigPath ? (0, getConfig_1.getStaticConfig)(paths.staticConfigPath) : null;
    // For legacy reasons, always return an object.
    const rootConfig = (rawStaticConfig || {});
    const staticConfig = reduceExpoObject(rawStaticConfig) || {};
    // Can only change the package.json location if an app.json or app.config.json exists
    const [packageJson, packageJsonPath] = getPackageJsonAndPath(projectRoot);
    function fillAndReturnConfig(config, dynamicConfigObjectType, mayHaveUnusedStaticConfig = false) {
        const configWithDefaultValues = {
            ...ensureConfigHasDefaultValues({
                projectRoot,
                exp: config.expo || {},
                pkg: packageJson,
                skipSDKVersionRequirement: options.skipSDKVersionRequirement,
                paths,
                packageJsonPath,
            }),
            mods: config.mods,
            dynamicConfigObjectType,
            rootConfig,
            dynamicConfigPath: paths.dynamicConfigPath,
            staticConfigPath: paths.staticConfigPath,
            hasUnusedStaticConfig: !!paths.staticConfigPath && !!paths.dynamicConfigPath && mayHaveUnusedStaticConfig,
        };
        if (options.isModdedConfig) {
            // @ts-ignore: Add the mods back to the object.
            configWithDefaultValues.exp.mods = config.mods ?? null;
        }
        // Apply static json plugins, should be done after _internal
        configWithDefaultValues.exp = (0, withConfigPlugins_1.withConfigPlugins)(configWithDefaultValues.exp, !!options.skipPlugins);
        if (!options.isModdedConfig) {
            // @ts-ignore: Delete mods added by static plugins when they won't have a chance to be evaluated
            delete configWithDefaultValues.exp.mods;
        }
        if (options.isPublicConfig) {
            // TODD(EvanBacon): Drop plugins array after it's been resolved.
            // Remove internal values with references to user's file paths from the public config.
            delete configWithDefaultValues.exp._internal;
            // hooks no longer exists in the typescript type but should still be removed
            if ('hooks' in configWithDefaultValues.exp) {
                delete configWithDefaultValues.exp.hooks;
            }
            if (configWithDefaultValues.exp.ios?.config) {
                delete configWithDefaultValues.exp.ios.config;
            }
            if (configWithDefaultValues.exp.android?.config) {
                delete configWithDefaultValues.exp.android.config;
            }
            delete configWithDefaultValues.exp.updates?.codeSigningCertificate;
            delete configWithDefaultValues.exp.updates?.codeSigningMetadata;
        }
        return configWithDefaultValues;
    }
    // Fill in the static config
    function getContextConfig(config) {
        return ensureConfigHasDefaultValues({
            projectRoot,
            exp: config.expo || {},
            pkg: packageJson,
            skipSDKVersionRequirement: true,
            paths,
            packageJsonPath,
        }).exp;
    }
    if (paths.dynamicConfigPath) {
        // No app.config.json or app.json but app.config.js
        const { exportedObjectType, config: rawDynamicConfig, mayHaveUnusedStaticConfig, } = (0, getConfig_1.getDynamicConfig)(paths.dynamicConfigPath, {
            projectRoot,
            staticConfigPath: paths.staticConfigPath,
            packageJsonPath,
            config: getContextConfig(staticConfig),
        });
        // Allow for the app.config.js to `export default null;`
        // Use `dynamicConfigPath` to detect if a dynamic config exists.
        const dynamicConfig = reduceExpoObject(rawDynamicConfig) || {};
        return fillAndReturnConfig(dynamicConfig, exportedObjectType, mayHaveUnusedStaticConfig);
    }
    // No app.config.js but json or no config
    return fillAndReturnConfig(staticConfig || {}, null);
}
function getPackageJson(projectRoot) {
    const [pkg] = getPackageJsonAndPath(projectRoot);
    return pkg;
}
function getPackageJsonAndPath(projectRoot) {
    const packageJsonPath = (0, resolvePackageJson_1.getRootPackageJsonPath)(projectRoot);
    return [json_file_1.default.read(packageJsonPath), packageJsonPath];
}
/**
 * Get the static and dynamic config paths for a project. Also accounts for custom paths.
 *
 * @param projectRoot
 */
function getConfigFilePaths(projectRoot) {
    return {
        dynamicConfigPath: getDynamicConfigFilePath(projectRoot),
        staticConfigPath: getStaticConfigFilePath(projectRoot),
    };
}
const DYNAMIC_CONFIG_EXTS = ['.ts', '.mts', '.cts', '.mjs', '.cjs', '.js'];
function getDynamicConfigFilePath(projectRoot) {
    return (0, require_utils_1.resolveFrom)(projectRoot, './app.config', { extensions: DYNAMIC_CONFIG_EXTS });
}
function getStaticConfigFilePath(projectRoot) {
    return (0, require_utils_1.resolveFrom)(projectRoot, './app.config.json') ?? (0, require_utils_1.resolveFrom)(projectRoot, './app.json');
}
/**
 * Attempt to modify an Expo project config.
 * This will only fully work if the project is using static configs only.
 * Otherwise 'warn' | 'fail' will return with a message about why the config couldn't be updated.
 * The potentially modified config object will be returned for testing purposes.
 *
 * @param projectRoot
 * @param modifications modifications to make to an existing config
 * @param readOptions options for reading the current config file
 * @param writeOptions If true, the static config file will not be rewritten
 */
async function modifyConfigAsync(projectRoot, modifications, readOptions = {}, writeOptions = {}) {
    const config = getConfig(projectRoot, readOptions);
    const isDryRun = writeOptions.dryRun;
    // Create or modify the static config, when not using dynamic config
    if (!config.dynamicConfigPath) {
        const outputConfig = mergeConfigModifications(config, modifications);
        if (!isDryRun) {
            const configPath = config.staticConfigPath ?? path_1.default.join(projectRoot, 'app.json');
            await json_file_1.default.writeAsync(configPath, outputConfig, { json5: false });
        }
        return { type: 'success', config: outputConfig.expo ?? outputConfig };
    }
    // Attempt to write to a function-like dynamic config, when used with a static config
    if (config.staticConfigPath &&
        config.dynamicConfigObjectType === 'function' &&
        !Object.hasOwn(modifications, 'plugins') // We don't know what plugins are in dynamic configs
    ) {
        const outputConfig = mergeConfigModifications(config, modifications);
        if (isDryRun) {
            return {
                type: 'warn',
                message: `Cannot verify config modifications in dry-run mode for config at: ${path_1.default.relative(projectRoot, config.dynamicConfigPath)}`,
                config: null,
            };
        }
        // Attempt to write the static config with the config modifications
        await json_file_1.default.writeAsync(config.staticConfigPath, outputConfig, { json5: false });
        // Verify that the dynamic config is using the static config
        const newConfig = getConfig(projectRoot, readOptions);
        const newConfighasModifications = hasConfigModifications(modifications, newConfig.exp);
        if (newConfighasModifications) {
            return {
                type: 'success',
                config: newConfig.exp,
            };
        }
        // Rollback the changes when the reloaded config did not include the modifications
        await json_file_1.default.writeAsync(config.staticConfigPath, config.rootConfig, { json5: false });
    }
    // We cannot automatically write to a dynamic config
    return {
        type: 'warn',
        message: `Cannot automatically write to dynamic config at: ${path_1.default.relative(projectRoot, config.dynamicConfigPath)}`,
        config: null,
    };
}
/**
 * Append the source items to the target array, then remove duplicate entries, keeping the first
 * occurrence. Used only for `updates`, whose arrays are sets: `eas update:configure` sends the
 * existing `updates` object back with a new `url`, and the default merge would write each existing
 * entry twice. Other arrays keep the default merge, because plugins can depend on it.
 */
function mergeArraysWithoutDuplicates(target, source) {
    const result = [];
    for (const item of [...target, ...source]) {
        if (!result.some((existing) => (0, util_1.isDeepStrictEqual)(existing, item))) {
            result.push(item);
        }
    }
    return result;
}
/**
 * Merge the config modifications, using an optional possible top-level `expo` object.
 * Note, changes in the plugins are merged differently to avoid duplicate entries.
 */
function mergeConfigModifications(config, { plugins, ...modifications }) {
    const baseConfig = config.rootConfig.expo || config.rootConfig;
    const modifiedExpoConfig = (0, mergeConfig_1.mergeConfig)(baseConfig, modifications);
    if (isPlainObject(modifications.updates)) {
        modifiedExpoConfig.updates = (0, mergeConfig_1.mergeConfig)(isPlainObject(baseConfig.updates) ? baseConfig.updates : {}, modifications.updates, mergeArraysWithoutDuplicates);
    }
    if (plugins?.length) {
        // When adding plugins, ensure the config has a plugin list
        if (!modifiedExpoConfig.plugins) {
            modifiedExpoConfig.plugins = [];
        }
        // Create a plugin lookup map
        const existingPlugins = Object.fromEntries(modifiedExpoConfig.plugins.map((definition) => typeof definition === 'string' ? [definition, undefined] : definition));
        for (const plugin of plugins) {
            // Unpack the plugin definition, using either the short (string) or normal (array) notation
            const [pluginName, pluginProps] = Array.isArray(plugin) ? plugin : [plugin];
            // Abort if the plugin definition is empty
            if (!pluginName)
                continue;
            // Add the plugin if it doesn't exist yet, including its properties
            if (!Object.hasOwn(existingPlugins, pluginName)) {
                modifiedExpoConfig.plugins.push(plugin);
                continue;
            }
            // If the plugin has properties, and it exists, merge the properties
            if (pluginProps) {
                modifiedExpoConfig.plugins = modifiedExpoConfig.plugins.map((existingPlugin) => {
                    const [existingPluginName] = Array.isArray(existingPlugin)
                        ? existingPlugin
                        : [existingPlugin];
                    // Do not modify other plugins
                    if (existingPluginName !== pluginName) {
                        return existingPlugin;
                    }
                    // Add the props to the existing plugin entry
                    if (typeof existingPlugin === 'string') {
                        return [existingPlugin, pluginProps];
                    }
                    // Merge the props to the existing plugin properties
                    if (Array.isArray(existingPlugin) && existingPlugin[0]) {
                        return [existingPlugin[0], (0, mergeConfig_1.mergeConfig)(existingPlugin[1] ?? {}, pluginProps)];
                    }
                    return existingPlugin;
                });
                continue;
            }
            // If the same plugin exists with properties, and the modification does not contain properties, ignore
        }
    }
    const finalizedConfig = !config.rootConfig.expo
        ? modifiedExpoConfig
        : { ...config.rootConfig, expo: modifiedExpoConfig };
    return finalizedConfig;
}
function isPlainObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
/**
 * `updates` arrays are merged as sets (see `mergeArraysWithoutDuplicates`), so they are compared
 * as sets. Arrays everywhere else are compared item by item, in order.
 */
function hasConfigModifications(modifications, config) {
    const { updates, ...otherModifications } = modifications;
    if (!isMatchingObject(otherModifications, config)) {
        return false;
    }
    if (!('updates' in modifications)) {
        return true;
    }
    if (!isPlainObject(updates)) {
        return isMatchingObject({ updates }, config);
    }
    return isPlainObject(config.updates) && isMatchingObject(updates, config.updates, true);
}
function isMatchingObject(expectedValues, actualValues, matchArraysAsSets = false) {
    for (const key in expectedValues) {
        if (!Object.hasOwn(expectedValues, key)) {
            continue;
        }
        if (matchArraysAsSets && Array.isArray(expectedValues[key])) {
            if (!isMatchingArray(expectedValues[key], actualValues[key])) {
                return false;
            }
        }
        else if (typeof expectedValues[key] === 'object' && actualValues[key] !== null) {
            if (!isMatchingObject(expectedValues[key], actualValues[key], matchArraysAsSets)) {
                return false;
            }
        }
        else {
            if (expectedValues[key] !== actualValues[key]) {
                return false;
            }
        }
    }
    return true;
}
/**
 * An expected array matches when each of its items is in the actual array, regardless of order or
 * repeated items.
 */
function isMatchingArray(expectedItems, actualItems) {
    if (!Array.isArray(actualItems)) {
        return false;
    }
    return expectedItems.every((expected) => actualItems.some((actual) => typeof expected === 'object' && expected !== null
        ? typeof actual === 'object' && actual !== null && isMatchingObject(expected, actual, true)
        : expected === actual));
}
function ensureConfigHasDefaultValues({ projectRoot, exp, pkg, paths, packageJsonPath, skipSDKVersionRequirement = false, }) {
    if (!exp) {
        exp = {};
    }
    exp = (0, withInternal_1.withInternal)(exp, {
        projectRoot,
        ...(paths ?? {}),
        packageJsonPath,
    });
    // Defaults for package.json fields
    const pkgName = typeof pkg.name === 'string' ? pkg.name : path_1.default.basename(projectRoot);
    const pkgVersion = typeof pkg.version === 'string' ? pkg.version : '1.0.0';
    const pkgWithDefaults = { ...pkg, name: pkgName, version: pkgVersion };
    // Defaults for app.json/app.config.js fields
    const name = exp.name ?? pkgName;
    const slug = exp.slug ?? (0, slugify_1.default)(name.toLowerCase());
    const version = exp.version ?? pkgVersion;
    let description = exp.description;
    if (!description && typeof pkg.description === 'string') {
        description = pkg.description;
    }
    const expWithDefaults = { ...exp, name, slug, version, description };
    let sdkVersion;
    try {
        sdkVersion = (0, getExpoSDKVersion_1.getExpoSDKVersion)(projectRoot, expWithDefaults);
    }
    catch (error) {
        if (!skipSDKVersionRequirement)
            throw error;
    }
    // TODO(@kitten): Remove once platforms are updated in XDL schema
    const platforms = getPlatformsFromConfig(projectRoot, exp);
    return {
        exp: { ...expWithDefaults, sdkVersion, platforms },
        pkg: pkgWithDefaults,
    };
}
const DEFAULT_BUILD_PATH = `web-build`;
function getWebOutputPath(config = {}) {
    if (process.env.WEBPACK_BUILD_OUTPUT_PATH) {
        return process.env.WEBPACK_BUILD_OUTPUT_PATH;
    }
    const expo = config.expo || config || {};
    return expo?.web?.build?.output || DEFAULT_BUILD_PATH;
}
function getNameFromConfig(exp = {}) {
    // For RN CLI support
    const appManifest = exp.expo || exp;
    const { web = {} } = appManifest;
    // rn-cli apps use a displayName value as well.
    const appName = exp.displayName || appManifest.displayName || appManifest.name;
    const webName = web.name || appName;
    return {
        appName,
        webName,
    };
}
function getDefaultTarget(projectRoot, exp) {
    exp ??= getConfig(projectRoot, { skipSDKVersionRequirement: true }).exp;
    // before SDK 37, always default to managed to preserve previous behavior
    if (exp.sdkVersion && exp.sdkVersion !== 'UNVERSIONED' && semver_1.default.lt(exp.sdkVersion, '37.0.0')) {
        return 'managed';
    }
    return isBareWorkflowProject(projectRoot) ? 'bare' : 'managed';
}
function isBareWorkflowProject(projectRoot) {
    const [pkg] = getPackageJsonAndPath(projectRoot);
    // TODO: Drop this
    if (pkg.dependencies && pkg.dependencies.expokit) {
        return false;
    }
    const xcodeprojFiles = (0, glob_1.sync)('ios/**/*.xcodeproj', {
        absolute: true,
        cwd: projectRoot,
    });
    if (xcodeprojFiles.length) {
        return true;
    }
    const gradleFiles = (0, glob_1.sync)('android/**/*.gradle', {
        absolute: true,
        cwd: projectRoot,
    });
    if (gradleFiles.length) {
        return true;
    }
    return false;
}
/**
 * Return a useful name describing the project config.
 * - dynamic: app.config.js
 * - static: app.json
 * - custom path app config relative to root folder
 * - both: app.config.js or app.json
 */
function getProjectConfigDescription(projectRoot) {
    const paths = getConfigFilePaths(projectRoot);
    return getProjectConfigDescriptionWithPaths(projectRoot, paths);
}
/**
 * Returns a string describing the configurations used for the given project root.
 * Will return null if no config is found.
 *
 * @param projectRoot
 * @param projectConfig
 */
function getProjectConfigDescriptionWithPaths(projectRoot, projectConfig) {
    if (projectConfig.dynamicConfigPath) {
        const relativeDynamicConfigPath = path_1.default.relative(projectRoot, projectConfig.dynamicConfigPath);
        if (projectConfig.staticConfigPath) {
            return `${relativeDynamicConfigPath} or ${path_1.default.relative(projectRoot, projectConfig.staticConfigPath)}`;
        }
        return relativeDynamicConfigPath;
    }
    else if (projectConfig.staticConfigPath) {
        return path_1.default.relative(projectRoot, projectConfig.staticConfigPath);
    }
    // If a config doesn't exist, our tooling will generate a static app.json
    return 'app.json';
}
__exportStar(require("./Config.types"), exports);
//# sourceMappingURL=Config.js.map
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.pluginFileName = void 0;
exports.resolvePluginForModule = resolvePluginForModule;
exports.moduleNameIsDirectFileReference = moduleNameIsDirectFileReference;
exports.moduleNameIsPackageReference = moduleNameIsPackageReference;
exports.normalizeStaticPlugin = normalizeStaticPlugin;
exports.assertInternalProjectRoot = assertInternalProjectRoot;
exports.resolveConfigPluginFunction = resolveConfigPluginFunction;
exports.resolveConfigPluginFunctionWithInfo = resolveConfigPluginFunctionWithInfo;
exports.resolveConfigPluginExport = resolveConfigPluginExport;
const require_utils_1 = require("@expo/require-utils");
const assert_1 = __importDefault(require("assert"));
const errors_1 = require("./errors");
// Re-exported for back-compat with external consumers.
exports.pluginFileName = 'app.plugin.js';
// `.js` first keeps the published-artifact case at one stat.
const pluginExtensions = ['.js', '.cjs', '.mjs', '.ts', '.cts', '.mts'];
/**
 * Resolve the config plugin from a node module or package.
 * If the module or package does not include a config plugin, this function throws a `PluginError`.
 * The resolution is done in following order:
 *   1. Is the reference a relative file path or an import specifier with file path? e.g. `./file.js`, `pkg/file.js` or `@org/pkg/file.js`?
 *     - Resolve the config plugin as-is
 *   2. If the reference a module? e.g. `expo-font`
 *     - Resolve the root `app.plugin.{js,cjs,mjs,ts,cts,mts}` file within the module
 *   3. Does the module have a valid config plugin in the `main` field?
 *     - Resolve the `main` entry point as config plugin
 */
function isHarmonyPluginRoot(projectRoot) {
    const envRoot = process.env.EXPO_HARMONY_PLUGIN_ROOT;
    if (!envRoot)
        return false;
    if (envRoot === projectRoot)
        return true;
    try {
        const fs = require('node:fs');
        return fs.realpathSync(envRoot) === fs.realpathSync(projectRoot);
    }
    catch {
        return false;
    }
}
function resolvePluginForModule(projectRoot, pluginReference) {
    if (moduleNameIsDirectFileReference(pluginReference)) {
        const pluginScriptFile = (0, require_utils_1.resolveFrom)(projectRoot, pluginReference, {
            extensions: pluginExtensions,
        });
        if (pluginScriptFile) {
            return { isPluginFile: false, filePath: pluginScriptFile };
        }
    }
    else if (moduleNameIsPackageReference(pluginReference)) {
        // Only the isolated Harmony mod compiler can substitute a module's plugin.
        if (isHarmonyPluginRoot(projectRoot)) {
            const companion = (0, require_utils_1.resolveFrom)(projectRoot, 'expo/harmony/companion-index.cjs');
            const item = companion && require(companion)(projectRoot)?.modules[pluginReference];
            if (item?.plugin)
                return {
                    isPluginFile: true,
                    filePath: require('node:path').join(item.dir, exports.pluginFileName),
                };
        }
        const pluginPackageFile = (0, require_utils_1.resolveFrom)(projectRoot, `${pluginReference}/app.plugin`, {
            extensions: pluginExtensions,
        });
        if (pluginPackageFile) {
            return { isPluginFile: true, filePath: pluginPackageFile };
        }
        // Skip the extension/index probes — Node's resolver (step 4) handles `main`.
        const packageMainEntry = (0, require_utils_1.resolveFrom)(projectRoot, pluginReference, { extensions: [] });
        if (packageMainEntry) {
            return { isPluginFile: false, filePath: packageMainEntry };
        }
    }
    throw new errors_1.PluginError(`Failed to resolve plugin for module "${pluginReference}" relative to "${projectRoot}". Do you have node modules installed?`, 'PLUGIN_NOT_FOUND');
}
// TODO: Test windows
function pathIsFilePath(name) {
    // Matches lines starting with: . / ~/
    return !!name.match(/^(\.|~\/|\/)/g);
}
function moduleNameIsDirectFileReference(name) {
    if (pathIsFilePath(name)) {
        return true;
    }
    const slashCount = name.split('/')?.length;
    // Orgs (like @expo/config ) should have more than one slash to be a direct file.
    if (name.startsWith('@')) {
        return slashCount > 2;
    }
    // Regular packages should be considered direct reference if they have more than one slash.
    return slashCount > 1;
}
function moduleNameIsPackageReference(name) {
    const slashCount = name.split('/')?.length;
    return name.startsWith('@') ? slashCount === 2 : slashCount === 1;
}
function normalizeStaticPlugin(plugin) {
    if (Array.isArray(plugin)) {
        (0, assert_1.default)(plugin.length > 0 && plugin.length < 3, `Wrong number of arguments provided for static config plugin, expected either 1 or 2, got ${plugin.length}`);
        return plugin;
    }
    return [plugin, undefined];
}
function assertInternalProjectRoot(projectRoot) {
    (0, assert_1.default)(projectRoot, `Unexpected: Config \`_internal.projectRoot\` isn't defined by expo-cli, this is a bug.`);
}
// Resolve the module function and assert type
function resolveConfigPluginFunction(projectRoot, pluginReference) {
    const { plugin } = resolveConfigPluginFunctionWithInfo(projectRoot, pluginReference);
    return plugin;
}
function hasHarmonyOnlyCompanionPlugin(projectRoot, pluginReference) {
    try {
        const catalogPath = (0, require_utils_1.resolveFrom)(projectRoot, 'expo/harmony/catalog.json');
        if (catalogPath) {
            const catalog = JSON.parse(require('node:fs').readFileSync(catalogPath, 'utf8'));
            if (catalog?.modules?.[pluginReference]?.plugin) {
                return true;
            }
        }
        const companion = (0, require_utils_1.resolveFrom)(projectRoot, 'expo/harmony/companion-index.cjs');
        if (companion) {
            const index = require(companion)(projectRoot);
            if (index?.modules?.[pluginReference]?.plugin) {
                return true;
            }
        }
    }
    catch {
        return false;
    }
    return false;
}
// Resolve the module function and assert type
function resolveConfigPluginFunctionWithInfo(projectRoot, pluginReference) {
    const { filePath: pluginFile, isPluginFile } = resolvePluginForModule(projectRoot, pluginReference);
    if (!isPluginFile &&
        moduleNameIsPackageReference(pluginReference) &&
        !isHarmonyPluginRoot(projectRoot) &&
        hasHarmonyOnlyCompanionPlugin(projectRoot, pluginReference)) {
        const noopPlugin = (config) => config;
        return { plugin: noopPlugin, pluginFile, pluginReference, isPluginFile };
    }
    let result;
    try {
        result = (0, require_utils_1.loadModuleSync)(pluginFile);
    }
    catch (error) {
        let message = error instanceof Error ? error.message : String(error);
        // Don't clobber `loadModuleSync`'s code-framed error
        if (!isPluginFile && !moduleNameIsDirectFileReference(pluginReference)) {
            message += `\n\nNo "app.plugin.{js,cjs,mjs,ts,cts,mts}" file was found in "${pluginReference}", so the package's main entry was loaded instead. Config plugins are typically exported from an "${exports.pluginFileName}" file in the package root.\nLearn more: https://docs.expo.dev/guides/config-plugins/`;
        }
        const pluginError = new errors_1.PluginError(message, 'INVALID_PLUGIN_IMPORT');
        if (error instanceof Error && error.stack) {
            pluginError.stack = error.stack;
        }
        throw pluginError;
    }
    const plugin = resolveConfigPluginExport({
        plugin: result,
        pluginFile,
        pluginReference,
        isPluginFile,
    });
    return { plugin, pluginFile, pluginReference, isPluginFile };
}
/**
 * - Resolve the exported contents of an Expo config (be it default or module.exports)
 * - Assert no promise exports
 * - Return config type
 * - Serialize config
 *
 * @param props.plugin plugin results
 * @param props.pluginFile plugin file path
 * @param props.pluginReference the string used to reference the plugin
 * @param props.isPluginFile is file path from the app.plugin.js module root
 */
function resolveConfigPluginExport({ plugin, pluginFile, pluginReference, isPluginFile, }) {
    if (plugin.default != null) {
        plugin = plugin.default;
    }
    if (typeof plugin !== 'function') {
        const learnMoreLink = `Learn more: https://docs.expo.dev/guides/config-plugins/`;
        // If the plugin reference is a node module, and that node module does not export a function then it probably doesn't have a config plugin.
        if (!isPluginFile && !moduleNameIsDirectFileReference(pluginReference)) {
            throw new errors_1.PluginError(`Package "${pluginReference}" does not contain a valid config plugin. Module must export a function from file: ${pluginFile}\n${learnMoreLink}`, 'INVALID_PLUGIN_TYPE');
        }
        throw new errors_1.PluginError(`Plugin "${pluginReference}" must export a function from file: ${pluginFile}. ${learnMoreLink}`, 'INVALID_PLUGIN_TYPE');
    }
    return plugin;
}
//# sourceMappingURL=plugin-resolver.js.map
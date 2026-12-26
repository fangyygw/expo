"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPrebuildConfigAsync = getPrebuildConfigAsync;
exports.compileHarmonyModsAsync = compileHarmonyModsAsync;
const config_1 = require("@expo/config");
const node_path_1 = __importDefault(require("node:path"));
const config_plugins_1 = require("@expo/config-plugins");
const getAutolinkedPackages_1 = require("./getAutolinkedPackages");
const withDefaultPlugins_1 = require("./plugins/withDefaultPlugins");
async function getPrebuildConfigAsync(projectRoot, props) {
    const autolinkedModules = await (0, getAutolinkedPackages_1.getAutolinkedPackagesAsync)(projectRoot, props.platforms);
    return getPrebuildConfig(projectRoot, {
        ...props,
        autolinkedModules,
    });
}
async function compileHarmonyModsAsync(projectRoot, harmonyProjectRoot) {
    const { exp } = await getPrebuildConfigAsync(projectRoot, { platforms: ['harmony'] });
    return (0, config_plugins_1.compileModsAsync)(exp, { projectRoot, harmonyProjectRoot, platforms: ['harmony'] });
}
function getPrebuildConfig(projectRoot, { platforms, bundleIdentifier, packageName, autolinkedModules, }) {
    // let config: ExpoConfig;
    let { exp: config, ...rest } = (0, config_1.getConfig)(projectRoot, {
        skipSDKVersionRequirement: true,
        isModdedConfig: true,
    });
    if (autolinkedModules) {
        if (!config._internal) {
            config._internal = {};
        }
        config._internal.autolinkedModules = autolinkedModules;
    }
    if (platforms.includes('harmony')) {
        // The original npm packages do not advertise a Harmony platform. Use the
        // companion graph for auto plugins. Explicit run-once plugins take priority.
        if (process.env.EXPO_HARMONY_PLUGIN_ROOT === projectRoot) {
            let reader;
            try {
                reader = require.resolve('expo/harmony/companion-index.cjs', { paths: [projectRoot] });
            }
            catch (error) {
                if (error.code !== 'MODULE_NOT_FOUND')
                    throw error;
            }
            const index = reader && require(reader)(projectRoot);
            if (index) {
                for (const name of (0, withDefaultPlugins_1.getLegacyExpoPlugins)()) {
                    const mod = index.modules[name];
                    if (!mod?.plugin || !mod.native)
                        continue;
                    // Restricted permissions (e.g. full media-library access) must be opted into.
                    const metadata = require(node_path_1.default.join(mod.dir, 'expo-module.config.json'));
                    if (!metadata.harmony?.permissions?.length)
                        continue;
                    config = (0, config_plugins_1.withStaticPlugin)(config, { plugin: name });
                }
                // Camera's HAR supplies the localized strings. Fill in the metadata
                // after the plugins run, without bringing back permissions opted out of.
                const mods = config.mods?.harmony;
                const apply = mods?.moduleJson5;
                if (index.modules['expo-camera'] && mods && apply) {
                    mods.moduleJson5 = async (props) => {
                        const result = await apply(props);
                        const module = result.modResults.module;
                        for (const item of module?.requestPermissions ?? []) {
                            if (item.name !== 'ohos.permission.CAMERA' &&
                                item.name !== 'ohos.permission.MICROPHONE')
                                continue;
                            item.reason ??=
                                item.name === 'ohos.permission.CAMERA'
                                    ? '$string:expo_camera'
                                    : '$string:expo_microphone';
                            item.usedScene ??= {
                                abilities: [module.mainElement ?? module.abilities?.[0]?.name ?? 'EntryAbility'],
                                when: 'inuse',
                            };
                        }
                        return result;
                    };
                }
            }
        }
        const permissions = config.harmony?.permissions;
        if (permissions?.length)
            config = (0, config_plugins_1.withHarmonyPermissions)(config, permissions);
        if (platforms.length === 1)
            return { exp: config, ...rest };
    }
    // Add all built-in plugins first because they should take
    // priority over the unversioned plugins.
    config = (0, withDefaultPlugins_1.withVersionedExpoSDKPlugins)(config);
    config = (0, withDefaultPlugins_1.withLegacyExpoPlugins)(config);
    if (platforms.includes('ios')) {
        if (!config.ios)
            config.ios = {};
        config.ios.bundleIdentifier =
            bundleIdentifier ?? config.ios.bundleIdentifier ?? `com.placeholder.appid`;
        // Add all built-in plugins
        config = (0, withDefaultPlugins_1.withIosExpoPlugins)(config, {
            bundleIdentifier: config.ios.bundleIdentifier,
        });
    }
    if (platforms.includes('android')) {
        if (!config.android)
            config.android = {};
        config.android.package = packageName ?? config.android.package ?? `com.placeholder.appid`;
        // Add all built-in plugins
        config = (0, withDefaultPlugins_1.withAndroidExpoPlugins)(config, {
            package: config.android.package,
            projectRoot,
        });
    }
    return { exp: config, ...rest };
}
//# sourceMappingURL=getPrebuildConfig.js.map
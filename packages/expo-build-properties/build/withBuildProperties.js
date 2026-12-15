"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withBuildProperties = void 0;
const config_plugins_1 = require("expo/config-plugins");
const android_1 = require("./android");
const ios_1 = require("./ios");
const iosSceneSupport_1 = require("./iosSceneSupport");
const pluginConfig_1 = require("./pluginConfig");
/**
 * Config plugin allowing customizing native Android and iOS build properties for managed apps.
 * @param config Expo config for application.
 * @param props Configuration for the build properties plugin.
 */
const withBuildProperties = (config, props) => {
    const projectRoot = config._internal?.projectRoot;
    const pluginConfig = (0, pluginConfig_1.validateConfig)(props || {}, projectRoot);
    if (pluginConfig.harmony) {
        const { compatibleSdkVersion, targetSdkVersion } = pluginConfig.harmony;
        config = (0, config_plugins_1.withHarmonyBuildProfile)(config, (mod) => {
            for (const product of mod.modResults.app.products) {
                if (compatibleSdkVersion)
                    product.compatibleSdkVersion = compatibleSdkVersion;
                if (targetSdkVersion)
                    product.targetSdkVersion = targetSdkVersion;
                const api = (version) => Number(version?.match(/\((\d+)\)$/)?.[1]);
                if (api(product.compatibleSdkVersion) > api(product.targetSdkVersion)) {
                    throw new Error('HarmonyOS compatibleSdkVersion exceeds targetSdkVersion');
                }
            }
            return mod;
        });
    }
    config = (0, android_1.withAndroidBuildProperties)(config, pluginConfig);
    config = (0, android_1.withAndroidProguardRules)(config, pluginConfig);
    config = (0, android_1.withAndroidCleartextTraffic)(config, pluginConfig);
    config = (0, android_1.withAndroidSettingsGradle)(config, pluginConfig);
    config = (0, android_1.withAndroidQueries)(config, pluginConfig);
    // Assuming `withBuildProperties` could be called multiple times from different config-plugins,
    // the `withAndroidProguardRules` always appends new rules by default.
    // That is not ideal if we leave generated contents from previous prebuild there.
    // The `withAndroidPurgeProguardRulesOnce` is for this purpose and it would only run once in prebuilding phase.
    //
    // plugins order matter: the later one would run first
    config = (0, android_1.withAndroidPurgeProguardRulesOnce)(config);
    config = (0, android_1.withAndroidDayNightTheme)(config, pluginConfig);
    config = (0, android_1.withAndroidPrecompiledHeaders)(config, pluginConfig);
    config = (0, ios_1.withIosBuildProperties)(config, pluginConfig);
    config = (0, ios_1.withIosDeploymentTarget)(config, pluginConfig);
    config = (0, ios_1.withIosInfoPlist)(config, pluginConfig);
    config = (0, iosSceneSupport_1.withIosSceneSupport)(config, pluginConfig);
    return config;
};
exports.withBuildProperties = withBuildProperties;
exports.default = exports.withBuildProperties;

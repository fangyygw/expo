"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withUpdates = exports.Config = void 0;
exports.applyRuntimeVersionFromConfigAsync = applyRuntimeVersionFromConfigAsync;
exports.applyRuntimeVersionFromConfigForProjectRootAsync = applyRuntimeVersionFromConfigForProjectRootAsync;
exports.setUpdatesConfigAsync = setUpdatesConfigAsync;
exports.setVersionsConfigAsync = setVersionsConfigAsync;
const BuildProperties_1 = require("./BuildProperties");
const Manifest_1 = require("./Manifest");
const Resources_1 = require("./Resources");
const Strings_1 = require("./Strings");
const android_plugins_1 = require("../plugins/android-plugins");
const withPlugins_1 = require("../plugins/withPlugins");
const Updates_1 = require("../utils/Updates");
const warnings_1 = require("../utils/warnings");
var Config;
(function (Config) {
    Config["ENABLED"] = "expo.modules.updates.ENABLED";
    Config["CHECK_ON_LAUNCH"] = "expo.modules.updates.EXPO_UPDATES_CHECK_ON_LAUNCH";
    Config["LAUNCH_WAIT_MS"] = "expo.modules.updates.EXPO_UPDATES_LAUNCH_WAIT_MS";
    Config["RUNTIME_VERSION"] = "expo.modules.updates.EXPO_RUNTIME_VERSION";
    Config["UPDATE_URL"] = "expo.modules.updates.EXPO_UPDATE_URL";
    Config["UPDATES_CONFIGURATION_REQUEST_HEADERS_KEY"] = "expo.modules.updates.UPDATES_CONFIGURATION_REQUEST_HEADERS_KEY";
    Config["UPDATES_HAS_EMBEDDED_UPDATE"] = "expo.modules.updates.HAS_EMBEDDED_UPDATE";
    Config["CODE_SIGNING_CERTIFICATE"] = "expo.modules.updates.CODE_SIGNING_CERTIFICATE";
    Config["CODE_SIGNING_METADATA"] = "expo.modules.updates.CODE_SIGNING_METADATA";
    Config["DISABLE_ANTI_BRICKING_MEASURES"] = "expo.modules.updates.DISABLE_ANTI_BRICKING_MEASURES";
    Config["BSDIFF_PATCH_SUPPORT"] = "expo.modules.updates.ENABLE_BSDIFF_PATCH_SUPPORT";
})(Config || (exports.Config = Config = {}));
// when making changes to this config plugin, ensure the same changes are also made in eas-cli and build-tools
// Also ensure the docs are up-to-date: https://docs.expo.dev/bare/installing-updates/
const withUpdates = (config) => {
    return (0, withPlugins_1.withPlugins)(config, [
        withUpdatesManifest,
        withRuntimeVersionResource,
        withUpdatesNativeDebugGradleProps,
    ]);
};
exports.withUpdates = withUpdates;
/**
 * A config-plugin to update `android/gradle.properties` from the `updates.useNativeDebug` in expo config
 */
const withUpdatesNativeDebugGradleProps = (0, BuildProperties_1.createBuildGradlePropsConfigPlugin)([
    {
        propName: 'EX_UPDATES_NATIVE_DEBUG',
        propValueGetter: (config) => (config?.updates?.useNativeDebug === true ? 'true' : undefined),
    },
], 'withUpdatesNativeDebugGradleProps');
const withUpdatesManifest = (config) => {
    return (0, android_plugins_1.withAndroidManifest)(config, async (config) => {
        const projectRoot = config.modRequest.projectRoot;
        const expoUpdatesPackageVersion = (0, Updates_1.getExpoUpdatesPackageVersion)(projectRoot);
        config.modResults = await setUpdatesConfigAsync(projectRoot, config, config.modResults, expoUpdatesPackageVersion);
        return config;
    });
};
const withRuntimeVersionResource = (0, android_plugins_1.createStringsXmlPlugin)(applyRuntimeVersionFromConfigAsync, 'withRuntimeVersionResource');
async function applyRuntimeVersionFromConfigAsync(config, stringsJSON) {
    const projectRoot = config.modRequest.projectRoot;
    return await applyRuntimeVersionFromConfigForProjectRootAsync(projectRoot, config, stringsJSON);
}
async function applyRuntimeVersionFromConfigForProjectRootAsync(projectRoot, config, stringsJSON) {
    const runtimeVersion = await (0, Updates_1.getRuntimeVersionNullableAsync)(projectRoot, config, 'android');
    if (runtimeVersion) {
        return (0, Strings_1.setStringItem)([(0, Resources_1.buildResourceItem)({ name: 'expo_runtime_version', value: runtimeVersion })], stringsJSON);
    }
    return (0, Strings_1.removeStringItem)('expo_runtime_version', stringsJSON);
}
async function setUpdatesConfigAsync(projectRoot, config, androidManifest, expoUpdatesPackageVersion) {
    const mainApplication = (0, Manifest_1.getMainApplicationOrThrow)(androidManifest);
    (0, Manifest_1.addMetaDataItemToMainApplication)(mainApplication, Config.ENABLED, String((0, Updates_1.getUpdatesEnabled)(config)));
    const checkOnLaunch = (0, Updates_1.getUpdatesCheckOnLaunch)(config, expoUpdatesPackageVersion);
    (0, Manifest_1.addMetaDataItemToMainApplication)(mainApplication, Config.CHECK_ON_LAUNCH, checkOnLaunch);
    const timeout = (0, Updates_1.getUpdatesTimeout)(config);
    (0, Manifest_1.addMetaDataItemToMainApplication)(mainApplication, Config.LAUNCH_WAIT_MS, String(timeout));
    const useEmbeddedUpdate = (0, Updates_1.getUpdatesUseEmbeddedUpdate)(config);
    if (useEmbeddedUpdate) {
        (0, Manifest_1.removeMetaDataItemFromMainApplication)(mainApplication, Config.UPDATES_HAS_EMBEDDED_UPDATE);
    }
    else {
        // TODO: is there a better place for this validation?
        if (timeout === 0 && checkOnLaunch !== 'ALWAYS') {
            (0, warnings_1.addWarningAndroid)('updates.useEmbeddedUpdate', `updates.checkOnLaunch should be set to "ON_LOAD" and updates.fallbackToCacheTimeout should be set to a non-zero value when updates.useEmbeddedUpdate is set to false. This is because an update must be fetched on the initial launch, when no embedded update is available.`);
        }
        (0, Manifest_1.addMetaDataItemToMainApplication)(mainApplication, Config.UPDATES_HAS_EMBEDDED_UPDATE, 'false');
    }
    const updateUrl = (0, Updates_1.getUpdateUrl)(config);
    if (updateUrl) {
        (0, Manifest_1.addMetaDataItemToMainApplication)(mainApplication, Config.UPDATE_URL, updateUrl);
    }
    else {
        (0, Manifest_1.removeMetaDataItemFromMainApplication)(mainApplication, Config.UPDATE_URL);
    }
    const codeSigningCertificate = (0, Updates_1.getUpdatesCodeSigningCertificate)(projectRoot, config);
    if (codeSigningCertificate) {
        (0, Manifest_1.addMetaDataItemToMainApplication)(mainApplication, Config.CODE_SIGNING_CERTIFICATE, codeSigningCertificate);
    }
    else {
        (0, Manifest_1.removeMetaDataItemFromMainApplication)(mainApplication, Config.CODE_SIGNING_CERTIFICATE);
    }
    const codeSigningMetadata = (0, Updates_1.getUpdatesCodeSigningMetadataStringified)(config);
    if (codeSigningMetadata) {
        (0, Manifest_1.addMetaDataItemToMainApplication)(mainApplication, Config.CODE_SIGNING_METADATA, codeSigningMetadata);
    }
    else {
        (0, Manifest_1.removeMetaDataItemFromMainApplication)(mainApplication, Config.CODE_SIGNING_METADATA);
    }
    const requestHeaders = (0, Updates_1.getUpdatesRequestHeadersStringified)(config);
    if (requestHeaders) {
        (0, Manifest_1.addMetaDataItemToMainApplication)(mainApplication, Config.UPDATES_CONFIGURATION_REQUEST_HEADERS_KEY, requestHeaders);
    }
    else {
        (0, Manifest_1.removeMetaDataItemFromMainApplication)(mainApplication, Config.UPDATES_CONFIGURATION_REQUEST_HEADERS_KEY);
    }
    const disableAntiBrickingMeasures = (0, Updates_1.getDisableAntiBrickingMeasures)(config);
    if (disableAntiBrickingMeasures) {
        (0, Manifest_1.addMetaDataItemToMainApplication)(mainApplication, Config.DISABLE_ANTI_BRICKING_MEASURES, 'true');
    }
    else {
        (0, Manifest_1.removeMetaDataItemFromMainApplication)(mainApplication, Config.DISABLE_ANTI_BRICKING_MEASURES);
    }
    (0, Manifest_1.addMetaDataItemToMainApplication)(mainApplication, Config.BSDIFF_PATCH_SUPPORT, (0, Updates_1.getUpdatesBsdiffPatchSupportEnabled)(config) ? 'true' : 'false');
    return await setVersionsConfigAsync(projectRoot, config, androidManifest);
}
async function setVersionsConfigAsync(projectRoot, config, androidManifest) {
    const mainApplication = (0, Manifest_1.getMainApplicationOrThrow)(androidManifest);
    const runtimeVersion = await (0, Updates_1.getRuntimeVersionNullableAsync)(projectRoot, config, 'android');
    if (!runtimeVersion && (0, Manifest_1.findMetaDataItem)(mainApplication, Config.RUNTIME_VERSION) > -1) {
        throw new Error('A runtime version is set in your AndroidManifest.xml, but is missing from your Expo app config (app.json/app.config.js). Either set runtimeVersion in your Expo app config or remove expo.modules.updates.EXPO_RUNTIME_VERSION from your AndroidManifest.xml.');
    }
    if (runtimeVersion) {
        (0, Manifest_1.removeMetaDataItemFromMainApplication)(mainApplication, 'expo.modules.updates.EXPO_SDK_VERSION');
        (0, Manifest_1.addMetaDataItemToMainApplication)(mainApplication, Config.RUNTIME_VERSION, '@string/expo_runtime_version');
    }
    else {
        (0, Manifest_1.removeMetaDataItemFromMainApplication)(mainApplication, Config.RUNTIME_VERSION);
        (0, Manifest_1.removeMetaDataItemFromMainApplication)(mainApplication, 'expo.modules.updates.EXPO_SDK_VERSION');
    }
    return androidManifest;
}
//# sourceMappingURL=Updates.js.map
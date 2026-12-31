"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withUpdatesNativeDebugPodfileProps = exports.withUpdates = exports.Config = void 0;
exports.setUpdatesConfigAsync = setUpdatesConfigAsync;
exports.setVersionsConfigAsync = setVersionsConfigAsync;
const BuildProperties_1 = require("./BuildProperties");
const ios_plugins_1 = require("../plugins/ios-plugins");
const withPlugins_1 = require("../plugins/withPlugins");
const Updates_1 = require("../utils/Updates");
const warnings_1 = require("../utils/warnings");
var Config;
(function (Config) {
    Config["ENABLED"] = "EXUpdatesEnabled";
    Config["CHECK_ON_LAUNCH"] = "EXUpdatesCheckOnLaunch";
    Config["LAUNCH_WAIT_MS"] = "EXUpdatesLaunchWaitMs";
    Config["RUNTIME_VERSION"] = "EXUpdatesRuntimeVersion";
    Config["UPDATE_URL"] = "EXUpdatesURL";
    Config["UPDATES_CONFIGURATION_REQUEST_HEADERS_KEY"] = "EXUpdatesRequestHeaders";
    Config["UPDATES_HAS_EMBEDDED_UPDATE"] = "EXUpdatesHasEmbeddedUpdate";
    Config["CODE_SIGNING_CERTIFICATE"] = "EXUpdatesCodeSigningCertificate";
    Config["CODE_SIGNING_METADATA"] = "EXUpdatesCodeSigningMetadata";
    Config["DISABLE_ANTI_BRICKING_MEASURES"] = "EXUpdatesDisableAntiBrickingMeasures";
    Config["ENABLE_BSDIFF_PATCH_SUPPORT"] = "EXUpdatesEnableBsdiffPatchSupport";
})(Config || (exports.Config = Config = {}));
// when making changes to this config plugin, ensure the same changes are also made in eas-cli and build-tools
// Also ensure the docs are up-to-date: https://docs.expo.dev/bare/installing-updates/
const withUpdates = (config) => {
    return (0, withPlugins_1.withPlugins)(config, [withUpdatesPlist, exports.withUpdatesNativeDebugPodfileProps]);
};
exports.withUpdates = withUpdates;
/**
 * A config-plugin to update `ios/Podfile.properties.json` from the `updates.useNativeDebug` in expo config
 */
exports.withUpdatesNativeDebugPodfileProps = (0, BuildProperties_1.createBuildPodfilePropsConfigPlugin)([
    {
        propName: 'updatesNativeDebug',
        propValueGetter: (config) => (config?.updates?.useNativeDebug === true ? 'true' : undefined),
    },
], 'withUpdatesNativeDebugPodfileProps');
const withUpdatesPlist = (config) => {
    return (0, ios_plugins_1.withExpoPlist)(config, async (config) => {
        const projectRoot = config.modRequest.projectRoot;
        const expoUpdatesPackageVersion = (0, Updates_1.getExpoUpdatesPackageVersion)(projectRoot);
        config.modResults = await setUpdatesConfigAsync(projectRoot, config, config.modResults, expoUpdatesPackageVersion);
        return config;
    });
};
async function setUpdatesConfigAsync(projectRoot, config, expoPlist, expoUpdatesPackageVersion) {
    const checkOnLaunch = (0, Updates_1.getUpdatesCheckOnLaunch)(config, expoUpdatesPackageVersion);
    const timeout = (0, Updates_1.getUpdatesTimeout)(config);
    const useEmbeddedUpdate = (0, Updates_1.getUpdatesUseEmbeddedUpdate)(config);
    // TODO: is there a better place for this validation?
    if (!useEmbeddedUpdate && timeout === 0 && checkOnLaunch !== 'ALWAYS') {
        (0, warnings_1.addWarningIOS)('updates.useEmbeddedUpdate', `updates.checkOnLaunch should be set to "ON_LOAD" and updates.fallbackToCacheTimeout should be set to a non-zero value when updates.useEmbeddedUpdate is set to false. This is because an update must be fetched on the initial launch, when no embedded update is available.`);
    }
    const newExpoPlist = {
        ...expoPlist,
        [Config.ENABLED]: (0, Updates_1.getUpdatesEnabled)(config),
        [Config.CHECK_ON_LAUNCH]: checkOnLaunch,
        [Config.LAUNCH_WAIT_MS]: timeout,
    };
    // The native config name is "has embedded update", but we want to expose
    // this to the user as "use embedded update", since this is more accurate.
    // The field does not disable actually building and embedding the update,
    // only whether it is actually used.
    if (useEmbeddedUpdate) {
        delete newExpoPlist[Config.UPDATES_HAS_EMBEDDED_UPDATE];
    }
    else {
        newExpoPlist[Config.UPDATES_HAS_EMBEDDED_UPDATE] = false;
    }
    const updateUrl = (0, Updates_1.getUpdateUrl)(config);
    if (updateUrl) {
        newExpoPlist[Config.UPDATE_URL] = updateUrl;
    }
    else {
        delete newExpoPlist[Config.UPDATE_URL];
    }
    const codeSigningCertificate = (0, Updates_1.getUpdatesCodeSigningCertificate)(projectRoot, config);
    if (codeSigningCertificate) {
        newExpoPlist[Config.CODE_SIGNING_CERTIFICATE] = codeSigningCertificate;
    }
    else {
        delete newExpoPlist[Config.CODE_SIGNING_CERTIFICATE];
    }
    const codeSigningMetadata = (0, Updates_1.getUpdatesCodeSigningMetadata)(config);
    if (codeSigningMetadata) {
        newExpoPlist[Config.CODE_SIGNING_METADATA] = codeSigningMetadata;
    }
    else {
        delete newExpoPlist[Config.CODE_SIGNING_METADATA];
    }
    const requestHeaders = (0, Updates_1.getUpdatesRequestHeaders)(config);
    if (requestHeaders) {
        newExpoPlist[Config.UPDATES_CONFIGURATION_REQUEST_HEADERS_KEY] = requestHeaders;
    }
    else {
        delete newExpoPlist[Config.UPDATES_CONFIGURATION_REQUEST_HEADERS_KEY];
    }
    const disableAntiBrickingMeasures = (0, Updates_1.getDisableAntiBrickingMeasures)(config);
    if (disableAntiBrickingMeasures) {
        newExpoPlist[Config.DISABLE_ANTI_BRICKING_MEASURES] = disableAntiBrickingMeasures;
    }
    else {
        delete newExpoPlist[Config.DISABLE_ANTI_BRICKING_MEASURES];
    }
    newExpoPlist[Config.ENABLE_BSDIFF_PATCH_SUPPORT] = (0, Updates_1.getUpdatesBsdiffPatchSupportEnabled)(config);
    return await setVersionsConfigAsync(projectRoot, config, newExpoPlist);
}
async function setVersionsConfigAsync(projectRoot, config, expoPlist) {
    const newExpoPlist = { ...expoPlist };
    const runtimeVersion = await (0, Updates_1.getRuntimeVersionNullableAsync)(projectRoot, config, 'ios');
    if (!runtimeVersion && expoPlist[Config.RUNTIME_VERSION]) {
        throw new Error('A runtime version is set in your Expo.plist, but is missing from your Expo app config (app.json/app.config.js). Set runtimeVersion in your Expo app config or remove EXUpdatesRuntimeVersion from your Expo.plist.');
    }
    if (runtimeVersion) {
        delete newExpoPlist['EXUpdatesSDKVersion'];
        newExpoPlist[Config.RUNTIME_VERSION] = runtimeVersion;
    }
    else {
        delete newExpoPlist['EXUpdatesSDKVersion'];
        delete newExpoPlist[Config.RUNTIME_VERSION];
    }
    return newExpoPlist;
}
//# sourceMappingURL=Updates.js.map
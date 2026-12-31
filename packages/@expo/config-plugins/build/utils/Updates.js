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
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FINGERPRINT_RUNTIME_VERSION_SENTINEL = void 0;
exports.getExpoUpdatesPackageVersion = getExpoUpdatesPackageVersion;
exports.getUpdateUrl = getUpdateUrl;
exports.getAppVersion = getAppVersion;
exports.getNativeVersion = getNativeVersion;
exports.getRuntimeVersionNullableAsync = getRuntimeVersionNullableAsync;
exports.getRuntimeVersionAsync = getRuntimeVersionAsync;
exports.resolveRuntimeVersionPolicyAsync = resolveRuntimeVersionPolicyAsync;
exports.getSDKVersion = getSDKVersion;
exports.getUpdatesEnabled = getUpdatesEnabled;
exports.getUpdatesUseEmbeddedUpdate = getUpdatesUseEmbeddedUpdate;
exports.getUpdatesBsdiffPatchSupportEnabled = getUpdatesBsdiffPatchSupportEnabled;
exports.getUpdatesTimeout = getUpdatesTimeout;
exports.getUpdatesCheckOnLaunch = getUpdatesCheckOnLaunch;
exports.getUpdatesCodeSigningCertificate = getUpdatesCodeSigningCertificate;
exports.getUpdatesCodeSigningMetadata = getUpdatesCodeSigningMetadata;
exports.getUpdatesCodeSigningMetadataStringified = getUpdatesCodeSigningMetadataStringified;
exports.getUpdatesRequestHeaders = getUpdatesRequestHeaders;
exports.getUpdatesRequestHeadersStringified = getUpdatesRequestHeadersStringified;
exports.getDisableAntiBrickingMeasures = getDisableAntiBrickingMeasures;
const require_utils_1 = require("@expo/require-utils");
const sdk_runtime_versions_1 = require("@expo/sdk-runtime-versions");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const semver_1 = __importDefault(require("semver"));
const env_1 = require("./env");
const AndroidVersion = __importStar(require("../android/Version"));
const IOSVersion = __importStar(require("../ios/Version"));
exports.FINGERPRINT_RUNTIME_VERSION_SENTINEL = 'file:fingerprint';
function getExpoUpdatesPackageVersion(projectRoot) {
    const expoUpdatesPackageJsonPath = (0, require_utils_1.resolveFrom)(projectRoot, 'expo-updates/package.json');
    if (!expoUpdatesPackageJsonPath) {
        return null;
    }
    const packageJson = JSON.parse(fs_1.default.readFileSync(expoUpdatesPackageJsonPath, 'utf8'));
    return packageJson.version;
}
function getUpdateUrl(config) {
    return config.updates?.url ?? null;
}
function getAppVersion(config, platform) {
    if (platform === 'ios' && config.ios?.version) {
        return config.ios.version;
    }
    if (platform === 'android' && config.android?.version) {
        return config.android.version;
    }
    return config.version ?? '1.0.0';
}
function getNativeVersion(config, platform) {
    switch (platform) {
        case 'ios': {
            const version = IOSVersion.getVersion(config);
            const buildNumber = IOSVersion.getBuildNumber(config);
            return `${version}(${buildNumber})`;
        }
        case 'android': {
            const version = AndroidVersion.getVersionName(config) ?? '1.0.0';
            const versionCode = AndroidVersion.getVersionCode(config);
            return `${version}(${versionCode})`;
        }
        case 'harmony': {
            const version = config.version ?? '1.0.0';
            const versionCode = config.harmony?.versionCode ?? 1;
            return `${version}(${versionCode})`;
        }
        default: {
            throw new Error(`"${platform}" is not a supported platform. Choose either "ios", "android", or "harmony".`);
        }
    }
}
async function getRuntimeVersionNullableAsync(...[projectRoot, config, platform]) {
    try {
        return await getRuntimeVersionAsync(projectRoot, config, platform);
    }
    catch (e) {
        if (env_1.env.EXPO_DEBUG) {
            console.log(e);
        }
        return null;
    }
}
async function getRuntimeVersionAsync(projectRoot, config, platform) {
    const runtimeVersion = config[platform]?.runtimeVersion ?? config.runtimeVersion;
    if (!runtimeVersion) {
        return null;
    }
    if (typeof runtimeVersion === 'string') {
        if (runtimeVersion === exports.FINGERPRINT_RUNTIME_VERSION_SENTINEL) {
            throw new Error(`${exports.FINGERPRINT_RUNTIME_VERSION_SENTINEL} is a reserved value for runtime version. To use a fingerprint runtime version, use the "fingerprint" runtime version policy.`);
        }
        return runtimeVersion;
    }
    else if (!runtimeVersion.policy) {
        throw new Error(`"${runtimeVersion}" is not a valid runtime version. Only a string or a runtime version policy is supported.`);
    }
    else if (runtimeVersion.policy === 'fingerprint') {
        return exports.FINGERPRINT_RUNTIME_VERSION_SENTINEL;
    }
    else {
        return await resolveRuntimeVersionPolicyAsync(runtimeVersion.policy, config, platform);
    }
}
async function resolveRuntimeVersionPolicyAsync(policy, config, platform) {
    if (policy === 'appVersion') {
        return getAppVersion(config, platform);
    }
    else if (policy === 'nativeVersion') {
        return getNativeVersion(config, platform);
    }
    else if (policy === 'sdkVersion') {
        if (!config.sdkVersion) {
            throw new Error("An SDK version must be defined when using the 'sdkVersion' runtime policy.");
        }
        return (0, sdk_runtime_versions_1.getRuntimeVersionForSDKVersion)(config.sdkVersion);
    }
    else {
        // fingerprint is resolvable only at build time (not in config plugin).
        throw new Error(`"${policy}" is not a valid runtime version policy type.`);
    }
}
function getSDKVersion(config) {
    return typeof config.sdkVersion === 'string' ? config.sdkVersion : null;
}
function getUpdatesEnabled(config) {
    // allow override of enabled property
    if (config.updates?.enabled !== undefined) {
        return config.updates.enabled;
    }
    return getUpdateUrl(config) !== null;
}
function getUpdatesUseEmbeddedUpdate(config) {
    if (config.updates?.useEmbeddedUpdate !== undefined) {
        return config.updates.useEmbeddedUpdate;
    }
    return true;
}
function getUpdatesBsdiffPatchSupportEnabled(config) {
    if (config.updates?.enableBsdiffPatchSupport !== undefined) {
        return config.updates.enableBsdiffPatchSupport;
    }
    return true;
}
function getUpdatesTimeout(config) {
    return config.updates?.fallbackToCacheTimeout ?? 0;
}
function getUpdatesCheckOnLaunch(config, expoUpdatesPackageVersion) {
    if (config.updates?.checkAutomatically === 'ON_ERROR_RECOVERY') {
        // native 'ERROR_RECOVERY_ONLY' option was only introduced in 0.11.x
        if (expoUpdatesPackageVersion && semver_1.default.gte(expoUpdatesPackageVersion, '0.11.0')) {
            return 'ERROR_RECOVERY_ONLY';
        }
        return 'NEVER';
    }
    else if (config.updates?.checkAutomatically === 'ON_LOAD') {
        return 'ALWAYS';
    }
    else if (config.updates?.checkAutomatically === 'WIFI_ONLY') {
        return 'WIFI_ONLY';
    }
    else if (config.updates?.checkAutomatically === 'NEVER') {
        return 'NEVER';
    }
    return 'ALWAYS';
}
function getUpdatesCodeSigningCertificate(projectRoot, config) {
    const codeSigningCertificatePath = config.updates?.codeSigningCertificate;
    if (!codeSigningCertificatePath) {
        return undefined;
    }
    const finalPath = path_1.default.join(projectRoot, codeSigningCertificatePath);
    if (!fs_1.default.existsSync(finalPath)) {
        throw new Error(`File not found at \`updates.codeSigningCertificate\` path: ${finalPath}`);
    }
    return fs_1.default.readFileSync(finalPath, 'utf8');
}
function getUpdatesCodeSigningMetadata(config) {
    return config.updates?.codeSigningMetadata;
}
function getUpdatesCodeSigningMetadataStringified(config) {
    const metadata = getUpdatesCodeSigningMetadata(config);
    if (!metadata) {
        return undefined;
    }
    return JSON.stringify(metadata);
}
function getUpdatesRequestHeaders(config) {
    return config.updates?.requestHeaders;
}
function getUpdatesRequestHeadersStringified(config) {
    const metadata = getUpdatesRequestHeaders(config);
    if (!metadata) {
        return undefined;
    }
    return JSON.stringify(metadata);
}
function getDisableAntiBrickingMeasures(config) {
    return config.updates?.disableAntiBrickingMeasures;
}
//# sourceMappingURL=Updates.js.map
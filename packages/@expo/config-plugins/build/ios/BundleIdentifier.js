"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.withBundleIdentifier = void 0;
exports.getBundleIdentifier = getBundleIdentifier;
exports.setBundleIdentifier = setBundleIdentifier;
exports.getBundleIdentifierFromPbxproj = getBundleIdentifierFromPbxproj;
exports.updateBundleIdentifierForPbxproj = updateBundleIdentifierForPbxproj;
exports.setBundleIdentifierForPbxproj = setBundleIdentifierForPbxproj;
exports.resetAllPlistBundleIdentifiers = resetAllPlistBundleIdentifiers;
exports.resetPlistBundleIdentifier = resetPlistBundleIdentifier;
const plist_1 = __importDefault(require("@expo/plist"));
const assert_1 = __importDefault(require("assert"));
const fs_1 = __importDefault(require("fs"));
const xcode_1 = __importDefault(require("xcode"));
const Paths_1 = require("./Paths");
const Target_1 = require("./Target");
const Xcodeproj_1 = require("./utils/Xcodeproj");
const string_1 = require("./utils/string");
const ios_plugins_1 = require("../plugins/ios-plugins");
const withBundleIdentifier = (config, { bundleIdentifier }) => {
    return (0, ios_plugins_1.withXcodeProject)(config, async (config) => {
        const bundleId = bundleIdentifier ?? config.ios?.bundleIdentifier;
        // Should never happen.
        (0, assert_1.default)(bundleId, '`bundleIdentifier` must be defined in the app config (`ios.bundleIdentifier`) or passed to the plugin `withBundleIdentifier`.');
        config.modResults = updateBundleIdentifierForPbxprojObject(config.modResults, bundleId, false);
        return config;
    });
};
exports.withBundleIdentifier = withBundleIdentifier;
function getBundleIdentifier(config) {
    return config.ios?.bundleIdentifier ?? null;
}
/**
 * In Turtle v1 we set the bundleIdentifier directly on Info.plist rather
 * than in pbxproj
 */
function setBundleIdentifier(config, infoPlist) {
    const bundleIdentifier = getBundleIdentifier(config);
    if (!bundleIdentifier) {
        return infoPlist;
    }
    return {
        ...infoPlist,
        CFBundleIdentifier: bundleIdentifier,
    };
}
/**
 * Gets the bundle identifier defined in the Xcode project found in the project directory.
 *
 * A bundle identifier is stored as a value in XCBuildConfiguration entry.
 * Those entries exist for every pair (build target, build configuration).
 * Unless target name is passed, the first target defined in the pbxproj is used
 * (to keep compatibility with the inaccurate legacy implementation of this function).
 * The build configuration is usually 'Release' or 'Debug'. However, it could be any arbitrary string.
 * Defaults to 'Release'.
 *
 * @param {string} projectRoot Path to project root containing the ios directory
 * @param {string} targetName Target name
 * @param {string} buildConfiguration Build configuration. Defaults to 'Release'.
 * @returns {string | null} bundle identifier of the Xcode project or null if the project is not configured
 */
function getBundleIdentifierFromPbxproj(projectRoot, { targetName, buildConfiguration = 'Release', } = {}) {
    let pbxprojPath;
    try {
        pbxprojPath = (0, Paths_1.getPBXProjectPath)(projectRoot);
    }
    catch {
        return null;
    }
    const project = xcode_1.default.project(pbxprojPath);
    project.parseSync();
    const xcBuildConfiguration = (0, Target_1.getXCBuildConfigurationFromPbxproj)(project, {
        targetName,
        buildConfiguration,
    });
    if (!xcBuildConfiguration) {
        return null;
    }
    return getProductBundleIdentifierFromBuildConfiguration(xcBuildConfiguration);
}
function getProductBundleIdentifierFromBuildConfiguration(xcBuildConfiguration) {
    const bundleIdentifierRaw = xcBuildConfiguration.buildSettings.PRODUCT_BUNDLE_IDENTIFIER;
    if (bundleIdentifierRaw) {
        const bundleIdentifier = (0, string_1.trimQuotes)(bundleIdentifierRaw);
        return (0, Xcodeproj_1.resolveXcodeBuildSetting)(bundleIdentifier, (setting) => xcBuildConfiguration.buildSettings[setting]);
    }
    else {
        return null;
    }
}
/**
 * Updates the bundle identifier for a given pbxproj
 *
 * @param {string} pbxprojPath Path to pbxproj file
 * @param {string} bundleIdentifier Bundle identifier to set in the pbxproj
 * @param {boolean} [updateProductName=true]  Whether to update PRODUCT_NAME
 */
function updateBundleIdentifierForPbxproj(pbxprojPath, bundleIdentifier, updateProductName = true) {
    const project = xcode_1.default.project(pbxprojPath);
    project.parseSync();
    fs_1.default.writeFileSync(pbxprojPath, updateBundleIdentifierForPbxprojObject(project, bundleIdentifier, updateProductName).writeSync());
}
/**
 * Updates the bundle identifier for a given pbxproj
 *
 * @param {string} project pbxproj file
 * @param {string} bundleIdentifier Bundle identifier to set in the pbxproj
 * @param {boolean} [updateProductName=true]  Whether to update PRODUCT_NAME
 */
function updateBundleIdentifierForPbxprojObject(project, bundleIdentifier, updateProductName = true) {
    const [, nativeTarget] = (0, Target_1.findFirstNativeTarget)(project);
    (0, Xcodeproj_1.getBuildConfigurationsForListId)(project, nativeTarget.buildConfigurationList).forEach(([, item]) => {
        if (item.buildSettings.PRODUCT_BUNDLE_IDENTIFIER === bundleIdentifier) {
            return;
        }
        item.buildSettings.PRODUCT_BUNDLE_IDENTIFIER = `"${bundleIdentifier}"`;
        if (updateProductName) {
            const productName = bundleIdentifier.split('.').pop();
            if (!productName?.includes('$')) {
                item.buildSettings.PRODUCT_NAME = productName;
            }
        }
    });
    return project;
}
/**
 * Updates the bundle identifier for pbx projects inside the ios directory of the given project root
 *
 * @param {string} projectRoot Path to project root containing the ios directory
 * @param {string} bundleIdentifier Desired bundle identifier
 * @param {boolean} [updateProductName=true]  Whether to update PRODUCT_NAME
 */
function setBundleIdentifierForPbxproj(projectRoot, bundleIdentifier, updateProductName = true) {
    // Get all pbx projects in the ${projectRoot}/ios directory
    let pbxprojPaths = [];
    try {
        pbxprojPaths = (0, Paths_1.getAllPBXProjectPaths)(projectRoot);
    }
    catch { }
    for (const pbxprojPath of pbxprojPaths) {
        updateBundleIdentifierForPbxproj(pbxprojPath, bundleIdentifier, updateProductName);
    }
}
/**
 * Reset bundle identifier field in Info.plist to use PRODUCT_BUNDLE_IDENTIFIER, as recommended by Apple.
 */
const defaultBundleId = '$(PRODUCT_BUNDLE_IDENTIFIER)';
function resetAllPlistBundleIdentifiers(projectRoot) {
    const infoPlistPaths = (0, Paths_1.getAllInfoPlistPaths)(projectRoot);
    for (const plistPath of infoPlistPaths) {
        resetPlistBundleIdentifier(plistPath);
    }
}
function resetPlistBundleIdentifier(plistPath) {
    const rawPlist = fs_1.default.readFileSync(plistPath, 'utf8');
    const plistObject = plist_1.default.parse(rawPlist);
    if (plistObject.CFBundleIdentifier) {
        if (plistObject.CFBundleIdentifier === defaultBundleId)
            return;
        // attempt to match default Info.plist format
        const format = { pretty: true, indent: `\t` };
        const xml = plist_1.default.build({
            ...plistObject,
            CFBundleIdentifier: defaultBundleId,
        }, format);
        if (xml !== rawPlist) {
            fs_1.default.writeFileSync(plistPath, xml);
        }
    }
}
//# sourceMappingURL=BundleIdentifier.js.map
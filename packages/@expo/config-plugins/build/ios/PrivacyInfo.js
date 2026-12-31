"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.withPrivacyInfo = withPrivacyInfo;
exports.setPrivacyInfo = setPrivacyInfo;
exports.mergePrivacyInfo = mergePrivacyInfo;
const plist_1 = __importDefault(require("@expo/plist"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const Xcodeproj_1 = require("./utils/Xcodeproj");
const ios_plugins_1 = require("../plugins/ios-plugins");
function withPrivacyInfo(config) {
    const privacyManifests = config.ios?.privacyManifests;
    if (!privacyManifests) {
        return config;
    }
    return (0, ios_plugins_1.withXcodeProject)(config, (projectConfig) => {
        return setPrivacyInfo(projectConfig, privacyManifests);
    });
}
function setPrivacyInfo(projectConfig, privacyManifests) {
    const { projectRoot, platformProjectRoot } = projectConfig.modRequest;
    const projectName = (0, Xcodeproj_1.getProjectName)(projectRoot);
    const privacyFilePath = path_1.default.join(platformProjectRoot, projectName, 'PrivacyInfo.xcprivacy');
    const existingFileContent = getFileContents(privacyFilePath);
    const parsedContent = existingFileContent ? plist_1.default.parse(existingFileContent) : {};
    const mergedContent = mergePrivacyInfo(parsedContent, privacyManifests);
    const contents = plist_1.default.build(mergedContent);
    ensureFileExists(privacyFilePath, contents);
    if (!projectConfig.modResults.hasFile(privacyFilePath)) {
        projectConfig.modResults = (0, Xcodeproj_1.addResourceFileToGroup)({
            filepath: path_1.default.join(projectName, 'PrivacyInfo.xcprivacy'),
            groupName: projectName,
            project: projectConfig.modResults,
            isBuildFile: true,
            verbose: true,
        });
    }
    return projectConfig;
}
function getFileContents(filePath) {
    if (!fs_1.default.existsSync(filePath)) {
        return null;
    }
    return fs_1.default.readFileSync(filePath, { encoding: 'utf8' });
}
function ensureFileExists(filePath, contents) {
    if (!fs_1.default.existsSync(path_1.default.dirname(filePath))) {
        fs_1.default.mkdirSync(path_1.default.dirname(filePath), { recursive: true });
    }
    fs_1.default.writeFileSync(filePath, contents);
}
function mergePrivacyInfo(existing, privacyManifests) {
    let { NSPrivacyAccessedAPITypes = [], NSPrivacyCollectedDataTypes = [], NSPrivacyTracking = false, NSPrivacyTrackingDomains = [], } = structuredClone(existing);
    // tracking is a boolean, so we can just overwrite it
    NSPrivacyTracking = privacyManifests.NSPrivacyTracking ?? existing.NSPrivacyTracking ?? false;
    // merge the api types – for each type ensure the key is in the array, and if it is add the reason if it's not there
    privacyManifests.NSPrivacyAccessedAPITypes?.forEach((newType) => {
        const existingType = NSPrivacyAccessedAPITypes.find((t) => t.NSPrivacyAccessedAPIType === newType.NSPrivacyAccessedAPIType);
        if (!existingType) {
            NSPrivacyAccessedAPITypes.push(newType);
        }
        else {
            existingType.NSPrivacyAccessedAPITypeReasons = [
                ...new Set(existingType?.NSPrivacyAccessedAPITypeReasons?.concat(...newType.NSPrivacyAccessedAPITypeReasons)),
            ];
        }
    });
    // merge the collected data types – for each type ensure the key is in the array, and if it is add the purposes if it's not there
    privacyManifests.NSPrivacyCollectedDataTypes?.forEach((newType) => {
        const existingType = NSPrivacyCollectedDataTypes.find((t) => t.NSPrivacyCollectedDataType === newType.NSPrivacyCollectedDataType);
        if (!existingType) {
            NSPrivacyCollectedDataTypes.push(newType);
        }
        else {
            existingType.NSPrivacyCollectedDataTypePurposes = [
                ...new Set(existingType?.NSPrivacyCollectedDataTypePurposes?.concat(...newType.NSPrivacyCollectedDataTypePurposes)),
            ];
        }
    });
    // merge the tracking domains
    NSPrivacyTrackingDomains = [
        ...new Set(NSPrivacyTrackingDomains.concat(privacyManifests.NSPrivacyTrackingDomains ?? [])),
    ];
    return {
        NSPrivacyAccessedAPITypes,
        NSPrivacyCollectedDataTypes,
        NSPrivacyTracking,
        NSPrivacyTrackingDomains,
    };
}
//# sourceMappingURL=PrivacyInfo.js.map
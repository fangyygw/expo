"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.withDevelopmentTeam = void 0;
exports.getDevelopmentTeam = getDevelopmentTeam;
exports.setDevelopmentTeamForBuildConfiguration = setDevelopmentTeamForBuildConfiguration;
exports.updateDevelopmentTeamForPbxproj = updateDevelopmentTeamForPbxproj;
exports.setDevelopmentTeamForPbxproj = setDevelopmentTeamForPbxproj;
const node_fs_1 = __importDefault(require("node:fs"));
const xcode_1 = __importDefault(require("xcode"));
const Paths_1 = require("./Paths");
const Target_1 = require("./Target");
const Xcodeproj_1 = require("./utils/Xcodeproj");
const string_1 = require("./utils/string");
const ios_plugins_1 = require("../plugins/ios-plugins");
/**
 * Set the Apple development team ID for all build configurations using the first native target.
 */
const withDevelopmentTeam = (config, { appleTeamId } = {}) => {
    return (0, ios_plugins_1.withXcodeProject)(config, (config) => {
        const teamId = appleTeamId ?? getDevelopmentTeam(config);
        if (teamId) {
            config.modResults = updateDevelopmentTeamForPbxproj(config.modResults, teamId);
        }
        return config;
    });
};
exports.withDevelopmentTeam = withDevelopmentTeam;
/** Get the Apple development team ID from Expo config, if defined */
function getDevelopmentTeam(config) {
    return config.ios?.appleTeamId ?? null;
}
/** Set the Apple development team ID for an XCBuildConfiguration object */
function setDevelopmentTeamForBuildConfiguration(xcBuildConfiguration, developmentTeam) {
    if (developmentTeam) {
        xcBuildConfiguration.buildSettings.DEVELOPMENT_TEAM = (0, string_1.trimQuotes)(developmentTeam);
    }
    else {
        delete xcBuildConfiguration.buildSettings.DEVELOPMENT_TEAM;
    }
}
/**
 * Update the Apple development team ID for all XCBuildConfiguration entries, in all native targets.
 *
 * A development team is stored as a value in XCBuildConfiguration entry.
 * Those entries exist for every pair (build target, build configuration).
 * Unless target name is passed, the first target defined in the pbxproj is used
 * (to keep compatibility with the inaccurate legacy implementation of this function).
 */
function updateDevelopmentTeamForPbxproj(project, appleTeamId) {
    const nativeTargets = (0, Target_1.getNativeTargets)(project);
    nativeTargets.forEach(([, nativeTarget]) => {
        (0, Xcodeproj_1.getBuildConfigurationsForListId)(project, nativeTarget.buildConfigurationList).forEach(([, buildConfig]) => setDevelopmentTeamForBuildConfiguration(buildConfig, appleTeamId));
    });
    return project;
}
/**
 * Updates the Apple development team ID for pbx projects inside the ios directory of the given project root
 *
 * @param {string} projectRoot Path to project root containing the ios directory
 * @param {[string]} appleTeamId Desired Apple development team ID
 */
function setDevelopmentTeamForPbxproj(projectRoot, appleTeamId) {
    // Get all pbx projects in the ${projectRoot}/ios directory
    const pbxprojPaths = (0, Paths_1.getAllPBXProjectPaths)(projectRoot);
    for (const pbxprojPath of pbxprojPaths) {
        let project = xcode_1.default.project(pbxprojPath);
        project.parseSync();
        project = updateDevelopmentTeamForPbxproj(project, appleTeamId);
        node_fs_1.default.writeFileSync(pbxprojPath, project.writeSync());
    }
}
//# sourceMappingURL=DevelopmentTeam.js.map
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withDeploymentTargetPodfileProps = exports.withDeploymentTarget = void 0;
exports.getDeploymentTarget = getDeploymentTarget;
exports.setDeploymentTargetForBuildConfiguration = setDeploymentTargetForBuildConfiguration;
exports.updateDeploymentTargetForPbxproj = updateDeploymentTargetForPbxproj;
const BuildProperties_1 = require("./BuildProperties");
const Target_1 = require("./Target");
const ios_plugins_1 = require("../plugins/ios-plugins");
const Xcodeproj_1 = require("./utils/Xcodeproj");
/**
 * Set the iOS deployment target for all build configurations in the main application target.
 */
const withDeploymentTarget = (config) => {
    return (0, ios_plugins_1.withXcodeProject)(config, (config) => {
        const deploymentTarget = getDeploymentTarget(config);
        if (deploymentTarget) {
            config.modResults = updateDeploymentTargetForPbxproj(config.modResults, deploymentTarget);
        }
        return config;
    });
};
exports.withDeploymentTarget = withDeploymentTarget;
/**
 * A config-plugin to update `ios/Podfile.properties.json` with the deployment target
 */
exports.withDeploymentTargetPodfileProps = (0, BuildProperties_1.createBuildPodfilePropsConfigPlugin)([
    {
        propName: 'ios.deploymentTarget',
        propValueGetter: (config) => config.ios?.deploymentTarget ?? null,
    },
], 'withDeploymentTargetPodfileProps');
/** Get the iOS deployment target from Expo config, if defined */
function getDeploymentTarget(config) {
    return config.ios?.deploymentTarget ?? null;
}
/** Set the iOS deployment target for an XCBuildConfiguration object */
function setDeploymentTargetForBuildConfiguration(xcBuildConfiguration, deploymentTarget) {
    if (deploymentTarget) {
        xcBuildConfiguration.buildSettings.IPHONEOS_DEPLOYMENT_TARGET = deploymentTarget;
    }
}
/**
 * Update the iOS deployment target for all XCBuildConfiguration entries in the main application target.
 */
function updateDeploymentTargetForPbxproj(project, deploymentTarget) {
    const [, mainTarget] = (0, Target_1.findFirstNativeTarget)(project);
    (0, Xcodeproj_1.getBuildConfigurationsForListId)(project, mainTarget.buildConfigurationList).forEach(([, buildConfig]) => setDeploymentTargetForBuildConfiguration(buildConfig, deploymentTarget));
    return project;
}
//# sourceMappingURL=DeploymentTarget.js.map
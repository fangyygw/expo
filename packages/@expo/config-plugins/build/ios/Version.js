"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withBuildNumber = exports.withVersion = void 0;
exports.getVersion = getVersion;
exports.setVersion = setVersion;
exports.getBuildNumber = getBuildNumber;
exports.setBuildNumber = setBuildNumber;
const ios_plugins_1 = require("../plugins/ios-plugins");
exports.withVersion = (0, ios_plugins_1.createInfoPlistPluginWithPropertyGuard)(setVersion, {
    infoPlistProperty: 'CFBundleShortVersionString',
    expoConfigProperty: 'version | ios.version',
    expoPropertyGetter: getVersion,
}, 'withVersion');
exports.withBuildNumber = (0, ios_plugins_1.createInfoPlistPluginWithPropertyGuard)(setBuildNumber, {
    infoPlistProperty: 'CFBundleVersion',
    expoConfigProperty: 'ios.buildNumber',
}, 'withBuildNumber');
function getVersion(config) {
    return config.ios?.version || config.version || '1.0.0';
}
function setVersion(config, infoPlist) {
    return {
        ...infoPlist,
        CFBundleShortVersionString: getVersion(config),
    };
}
function getBuildNumber(config) {
    return config.ios?.buildNumber ? config.ios.buildNumber : '1';
}
function setBuildNumber(config, infoPlist) {
    return {
        ...infoPlist,
        CFBundleVersion: getBuildNumber(config),
    };
}
//# sourceMappingURL=Version.js.map
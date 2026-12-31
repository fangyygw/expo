"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LANDSCAPE_ORIENTATIONS = exports.PORTRAIT_ORIENTATIONS = exports.withOrientation = void 0;
exports.getOrientation = getOrientation;
exports.setOrientation = setOrientation;
const ios_plugins_1 = require("../plugins/ios-plugins");
exports.withOrientation = (0, ios_plugins_1.createInfoPlistPluginWithPropertyGuard)(setOrientation, {
    infoPlistProperty: 'UISupportedInterfaceOrientations',
    expoConfigProperty: 'orientation',
}, 'withOrientation');
function getOrientation(config) {
    return config.orientation ?? null;
}
exports.PORTRAIT_ORIENTATIONS = [
    'UIInterfaceOrientationPortrait',
    'UIInterfaceOrientationPortraitUpsideDown',
];
exports.LANDSCAPE_ORIENTATIONS = [
    'UIInterfaceOrientationLandscapeLeft',
    'UIInterfaceOrientationLandscapeRight',
];
function getUISupportedInterfaceOrientations(orientation) {
    if (orientation === 'portrait') {
        return exports.PORTRAIT_ORIENTATIONS;
    }
    else if (orientation === 'landscape') {
        return exports.LANDSCAPE_ORIENTATIONS;
    }
    else {
        return [...exports.PORTRAIT_ORIENTATIONS, ...exports.LANDSCAPE_ORIENTATIONS];
    }
}
function setOrientation(config, infoPlist) {
    const orientation = getOrientation(config);
    return {
        ...infoPlist,
        UISupportedInterfaceOrientations: getUISupportedInterfaceOrientations(orientation),
    };
}
//# sourceMappingURL=Orientation.js.map
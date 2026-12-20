"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HARMONY_ORIENTATION_LOCK = exports.INITIAL_ORIENTATION_KEY = void 0;
exports.setInitialOrientation = setInitialOrientation;
exports.setHarmonyInitialOrientation = setHarmonyInitialOrientation;
const assert_1 = __importDefault(require("assert"));
const config_plugins_1 = require("expo/config-plugins");
const pkg = require('../../package.json');
// This value must match the `EXDefaultScreenOrientationMask` string used in `expo-screen-orientation/ios/EXScreenOrientation/EXScreenOrientationViewController.m` (do not change).
exports.INITIAL_ORIENTATION_KEY = 'EXDefaultScreenOrientationMask';
const OrientationLock = {
    DEFAULT: 'UIInterfaceOrientationMaskAllButUpsideDown',
    ALL: 'UIInterfaceOrientationMaskAll',
    PORTRAIT: 'UIInterfaceOrientationMaskPortrait',
    PORTRAIT_UP: 'UIInterfaceOrientationMaskPortrait',
    PORTRAIT_DOWN: 'UIInterfaceOrientationMaskPortraitUpsideDown',
    LANDSCAPE: 'UIInterfaceOrientationMaskLandscape',
    LANDSCAPE_LEFT: 'UIInterfaceOrientationMaskLandscapeLeft',
    LANDSCAPE_RIGHT: 'UIInterfaceOrientationMaskLandscapeRight',
};
exports.HARMONY_ORIENTATION_LOCK = {
    DEFAULT: 'unspecified',
    ALL: 'auto_rotation',
    PORTRAIT: 'auto_rotation_portrait',
    PORTRAIT_UP: 'portrait',
    PORTRAIT_DOWN: 'portrait_inverted',
    LANDSCAPE: 'auto_rotation_landscape',
    LANDSCAPE_LEFT: 'landscape_inverted',
    LANDSCAPE_RIGHT: 'landscape',
};
const withScreenOrientationViewController = (config, { initialOrientation } = {}) => {
    config = (0, config_plugins_1.withInfoPlist)(config, (config) => {
        const extendedConfig = {
            ...config,
            initialOrientation,
        };
        config.modResults = setInitialOrientation(extendedConfig, config.modResults);
        return config;
    });
    config = (0, config_plugins_1.withHarmonyModuleJson5)(config, (config) => {
        const extendedConfig = {
            ...config,
            initialOrientation,
        };
        config.modResults = setHarmonyInitialOrientation(extendedConfig, config.modResults);
        return config;
    });
    return config;
};
function setInitialOrientation(config, infoPlist) {
    const initialOrientation = config.initialOrientation;
    if (!initialOrientation) {
        delete infoPlist[exports.INITIAL_ORIENTATION_KEY];
        return infoPlist;
    }
    (0, assert_1.default)(initialOrientation in OrientationLock, `Invalid initial orientation "${initialOrientation}" expected one of: ${Object.keys(OrientationLock).join(', ')}`);
    infoPlist[exports.INITIAL_ORIENTATION_KEY] = OrientationLock[initialOrientation];
    return infoPlist;
}
function setHarmonyInitialOrientation(config, moduleJson5) {
    const initialOrientation = config.initialOrientation;
    const moduleSection = moduleJson5.module;
    const abilities = Array.isArray(moduleSection?.abilities)
        ? moduleSection.abilities
        : undefined;
    const targetAbility = abilities?.find((ability) => ability?.name === moduleSection?.mainElement) ?? abilities?.[0];
    if (!initialOrientation) {
        if (targetAbility) {
            delete targetAbility.orientation;
        }
        return moduleJson5;
    }
    (0, assert_1.default)(initialOrientation in exports.HARMONY_ORIENTATION_LOCK, `Invalid initial orientation "${initialOrientation}" expected one of: ${Object.keys(exports.HARMONY_ORIENTATION_LOCK).join(', ')}`);
    if (targetAbility) {
        targetAbility.orientation = exports.HARMONY_ORIENTATION_LOCK[initialOrientation];
    }
    return moduleJson5;
}
exports.default = (0, config_plugins_1.createRunOncePlugin)(withScreenOrientationViewController, pkg.name, pkg.version);

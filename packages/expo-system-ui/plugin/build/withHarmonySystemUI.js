"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.withHarmonySystemUI = exports.HARMONY_USER_INTERFACE_STYLE_KEY = exports.HARMONY_ROOT_VIEW_BACKGROUND_COLOR_KEY = void 0;
exports.getHarmonyRootViewBackgroundColor = getHarmonyRootViewBackgroundColor;
exports.getHarmonyUserInterfaceStyle = getHarmonyUserInterfaceStyle;
exports.normalizeHarmonyBackgroundColor = normalizeHarmonyBackgroundColor;
exports.setHarmonySystemUIMetadata = setHarmonySystemUIMetadata;
// @ts-ignore: uses flow
const normalize_colors_1 = __importDefault(require("@react-native/normalize-colors"));
const assert_1 = __importDefault(require("assert"));
const config_plugins_1 = require("expo/config-plugins");
exports.HARMONY_ROOT_VIEW_BACKGROUND_COLOR_KEY = 'expo.harmony.rootViewBackgroundColor';
exports.HARMONY_USER_INTERFACE_STYLE_KEY = 'expo.harmony.userInterfaceStyle';
function getHarmonyRootViewBackgroundColor(config) {
    return config.harmony?.backgroundColor || config.backgroundColor || null;
}
function getHarmonyUserInterfaceStyle(config) {
    const userInterfaceStyle = config.harmony?.userInterfaceStyle ?? config.userInterfaceStyle;
    (0, assert_1.default)(!userInterfaceStyle || ['automatic', 'light', 'dark'].includes(userInterfaceStyle), `expo-system-ui: Invalid userInterfaceStyle: "${userInterfaceStyle}"`);
    return userInterfaceStyle;
}
function normalizeHarmonyBackgroundColor(backgroundColor) {
    const normalized = (0, normalize_colors_1.default)(backgroundColor);
    if (normalized == null) {
        throw new Error(`Invalid background color on HarmonyOS: "${backgroundColor}"`);
    }
    const rgba = normalized >>> 0;
    const rgb = (rgba >>> 8).toString(16).padStart(6, '0');
    const alpha = rgba & 0xff;
    return alpha === 0xff ? `#${rgb}` : `#${alpha.toString(16).padStart(2, '0')}${rgb}`;
}
function upsertMetadata(ability, name, value) {
    const existing = Array.isArray(ability.metadata)
        ? ability.metadata.filter((entry) => entry?.name !== name)
        : [];
    if (value != null) {
        existing.push({ name, value });
    }
    if (existing.length > 0) {
        ability.metadata = existing;
    }
    else {
        delete ability.metadata;
    }
}
function setHarmonySystemUIMetadata(config, moduleJson5) {
    const backgroundColor = getHarmonyRootViewBackgroundColor(config);
    const userInterfaceStyle = getHarmonyUserInterfaceStyle(config);
    const normalizedColor = backgroundColor
        ? normalizeHarmonyBackgroundColor(backgroundColor)
        : null;
    const moduleSection = moduleJson5.module;
    const abilities = Array.isArray(moduleSection?.abilities)
        ? moduleSection.abilities
        : undefined;
    const targetAbility = abilities?.find((ability) => ability?.name === moduleSection?.mainElement) ?? abilities?.[0];
    if (!targetAbility) {
        return moduleJson5;
    }
    upsertMetadata(targetAbility, exports.HARMONY_ROOT_VIEW_BACKGROUND_COLOR_KEY, normalizedColor);
    upsertMetadata(targetAbility, exports.HARMONY_USER_INTERFACE_STYLE_KEY, userInterfaceStyle);
    return moduleJson5;
}
const withHarmonySystemUI = (config) => {
    return (0, config_plugins_1.withHarmonyModuleJson5)(config, (modConfig) => {
        modConfig.modResults = setHarmonySystemUIMetadata(modConfig, modConfig.modResults);
        return modConfig;
    });
};
exports.withHarmonySystemUI = withHarmonySystemUI;

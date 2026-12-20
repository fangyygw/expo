"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.withHarmonySplashScreen = exports.HARMONY_SPLASH_ICON_NAME = exports.HARMONY_SPLASH_COLOR_NAME = void 0;
exports.normalizeHarmonyColor = normalizeHarmonyColor;
exports.applyHarmonySplashResourcesAsync = applyHarmonySplashResourcesAsync;
const config_plugins_1 = require("expo/config-plugins");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const getHarmonySplashConfig_1 = require("./getHarmonySplashConfig");
exports.HARMONY_SPLASH_COLOR_NAME = 'expo_splash_background';
exports.HARMONY_SPLASH_ICON_NAME = 'expo_splash_icon';
const HARMONY_RESOURCES_DIR = 'entry/src/main/resources';
const SUPPORTED_IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);
const HEX_COLOR_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
function normalizeHarmonyColor(color, label = 'backgroundColor') {
    const trimmed = color.trim();
    if (!HEX_COLOR_PATTERN.test(trimmed)) {
        throw new Error(`[expo-splash-screen] Invalid HarmonyOS ${label} "${color}". Expected a hex color (#RGB, #ARGB, #RRGGBB, or #AARRGGBB).`);
    }
    return trimmed.toUpperCase();
}
async function readColorResourceFile(filePath) {
    try {
        const raw = await fs_1.default.promises.readFile(filePath, 'utf8');
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed.color) ? parsed.color : [];
    }
    catch (error) {
        if (error?.code === 'ENOENT') {
            return [];
        }
        throw error;
    }
}
async function upsertHarmonyColorResource(filePath, name, value) {
    const existing = await readColorResourceFile(filePath);
    const filtered = existing.filter((entry) => entry.name !== name);
    if (value === undefined) {
        if (filtered.length === existing.length) {
            return;
        }
        if (filtered.length === 0) {
            await fs_1.default.promises.rm(filePath, { force: true });
            return;
        }
        await fs_1.default.promises.writeFile(filePath, JSON.stringify({ color: filtered }, null, 2) + '\n', 'utf8');
        return;
    }
    await fs_1.default.promises.mkdir(path_1.default.dirname(filePath), { recursive: true });
    const next = [...filtered, { name, value }];
    await fs_1.default.promises.writeFile(filePath, JSON.stringify({ color: next }, null, 2) + '\n', 'utf8');
}
async function clearSplashMediaIcons(mediaDir) {
    let entries;
    try {
        entries = await fs_1.default.promises.readdir(mediaDir);
    }
    catch (error) {
        if (error?.code === 'ENOENT') {
            return;
        }
        throw error;
    }
    await Promise.all(entries
        .filter((entry) => path_1.default.parse(entry).name === exports.HARMONY_SPLASH_ICON_NAME)
        .map((entry) => fs_1.default.promises.rm(path_1.default.join(mediaDir, entry), { force: true })));
}
async function copySplashMediaIcon(projectRoot, imagePath, mediaDir) {
    const resolvedSource = path_1.default.isAbsolute(imagePath)
        ? imagePath
        : path_1.default.resolve(projectRoot, imagePath);
    const ext = path_1.default.extname(resolvedSource).toLowerCase();
    if (!SUPPORTED_IMAGE_EXTENSIONS.has(ext)) {
        throw new Error(`[expo-splash-screen] Unsupported HarmonyOS splash image extension "${ext || '(none)'}" for "${imagePath}". Expected one of: ${[...SUPPORTED_IMAGE_EXTENSIONS].join(', ')}.`);
    }
    try {
        await fs_1.default.promises.access(resolvedSource);
    }
    catch {
        throw new Error(`[expo-splash-screen] HarmonyOS splash image file not found: "${imagePath}" (resolved to "${resolvedSource}").`);
    }
    await fs_1.default.promises.mkdir(mediaDir, { recursive: true });
    await fs_1.default.promises.copyFile(resolvedSource, path_1.default.join(mediaDir, `${exports.HARMONY_SPLASH_ICON_NAME}${ext}`));
}
async function applyHarmonySplashResourcesAsync(splash, projectRoot, harmonyProjectRoot) {
    const resourcesRoot = path_1.default.join(harmonyProjectRoot, HARMONY_RESOURCES_DIR);
    const baseColorFile = path_1.default.join(resourcesRoot, 'base/element/color.json');
    const darkColorFile = path_1.default.join(resourcesRoot, 'dark/element/color.json');
    const baseMediaDir = path_1.default.join(resourcesRoot, 'base/media');
    const darkMediaDir = path_1.default.join(resourcesRoot, 'dark/media');
    const lightColor = normalizeHarmonyColor(splash.backgroundColor, 'backgroundColor');
    const darkColor = splash.dark?.backgroundColor
        ? normalizeHarmonyColor(splash.dark.backgroundColor, 'dark.backgroundColor')
        : undefined;
    await upsertHarmonyColorResource(baseColorFile, exports.HARMONY_SPLASH_COLOR_NAME, lightColor);
    await upsertHarmonyColorResource(darkColorFile, exports.HARMONY_SPLASH_COLOR_NAME, darkColor);
    await clearSplashMediaIcons(baseMediaDir);
    await clearSplashMediaIcons(darkMediaDir);
    if (splash.image) {
        await copySplashMediaIcon(projectRoot, splash.image, baseMediaDir);
        if (splash.dark?.image) {
            await copySplashMediaIcon(projectRoot, splash.dark.image, darkMediaDir);
        }
    }
}
const withHarmonySplashResources = (config, splash) => {
    return (0, config_plugins_1.withDangerousMod)(config, [
        'harmony',
        async (modConfig) => {
            await applyHarmonySplashResourcesAsync(splash, modConfig.modRequest.projectRoot, modConfig.modRequest.platformProjectRoot);
            return modConfig;
        },
    ]);
};
const withHarmonySplashModuleJson5 = (config, splash) => {
    return (0, config_plugins_1.withHarmonyModuleJson5)(config, (modConfig) => {
        const moduleConfig = (modConfig.modResults.module ??= {});
        const abilities = moduleConfig.abilities;
        if (!Array.isArray(abilities) || abilities.length === 0) {
            return modConfig;
        }
        const mainElement = moduleConfig.mainElement;
        const mainAbility = abilities.find((ability) => ability?.name === mainElement) ??
            abilities[0];
        if (mainAbility && typeof mainAbility === 'object') {
            mainAbility.startWindowBackground = `$color:${exports.HARMONY_SPLASH_COLOR_NAME}`;
            if (splash.image) {
                mainAbility.startWindowIcon = `$media:${exports.HARMONY_SPLASH_ICON_NAME}`;
            }
            else if (mainAbility.startWindowIcon === `$media:${exports.HARMONY_SPLASH_ICON_NAME}`) {
                mainAbility.startWindowIcon = '$media:app_icon';
            }
        }
        return modConfig;
    });
};
const withHarmonySplashScreen = (config, props) => {
    const splash = (0, getHarmonySplashConfig_1.getHarmonySplashConfig)(props);
    return (0, config_plugins_1.withPlugins)(config, [
        [withHarmonySplashResources, splash],
        [withHarmonySplashModuleJson5, splash],
    ]);
};
exports.withHarmonySplashScreen = withHarmonySplashScreen;

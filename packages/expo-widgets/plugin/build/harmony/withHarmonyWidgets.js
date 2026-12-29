"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.mapFamiliesToHarmonyDimensions = mapFamiliesToHarmonyDimensions;
exports.buildHarmonyFormsConfig = buildHarmonyFormsConfig;
const config_plugins_1 = require("expo/config-plugins");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const VALID_WIDGET_NAME = /^[a-zA-Z0-9_.-]+$/;
const EXTENSION_NAME = 'ExpoFormExtension';
const FORM_PROFILE_NAME = 'expo_forms';
function stringKeyForWidget(name, field) {
    return `expo_widget_${name.replace(/[^a-zA-Z0-9_]/g, '_')}_${field}`;
}
function mapFamiliesToHarmonyDimensions(families) {
    const dims = new Set();
    for (const family of families ?? []) {
        if (family === 'systemSmall') {
            dims.add('2*2');
        }
        else if (family === 'systemMedium') {
            dims.add('2*4');
        }
        else if (family === 'systemLarge' || family === 'systemExtraLarge') {
            dims.add('4*4');
        }
    }
    const supportDimensions = dims.size > 0 ? Array.from(dims) : ['2*2', '2*4', '4*4'];
    const defaultDimension = supportDimensions.includes('2*4')
        ? '2*4'
        : (supportDimensions[0] ?? '2*4');
    return { supportDimensions, defaultDimension };
}
function buildHarmonyFormsConfig(widgets) {
    const seenNames = new Set();
    const forms = widgets.map((widget, index) => {
        if (!widget.name || !VALID_WIDGET_NAME.test(widget.name) || widget.name.includes('..')) {
            throw new Error(`Invalid widget name for HarmonyOS: "${String(widget.name)}"`);
        }
        if (seenNames.has(widget.name)) {
            throw new Error(`Duplicate widget name for HarmonyOS: "${widget.name}"`);
        }
        seenNames.add(widget.name);
        const families = widget.ios?.supportedFamilies ?? widget.supportedFamilies;
        const { supportDimensions, defaultDimension } = mapFamiliesToHarmonyDimensions(families);
        const displayKey = widget.displayName
            ? `$string:${stringKeyForWidget(widget.name, 'display_name')}`
            : '$string:app_name';
        const descriptionKey = widget.description
            ? `$string:${stringKeyForWidget(widget.name, 'description')}`
            : '$string:app_name';
        return {
            name: widget.name,
            displayName: displayKey,
            description: descriptionKey,
            src: './ets/ExpoCard.ets',
            uiSyntax: 'arkts',
            window: { designWidth: 720, autoDesignWidth: true },
            colorMode: 'auto',
            isDynamic: true,
            isDefault: index === 0,
            updateEnabled: true,
            updateDuration: 1,
            defaultDimension,
            supportDimensions,
        };
    });
    return { forms };
}
function upsertHarmonyStrings(harmonyRoot, entries) {
    if (entries.length === 0)
        return;
    const stringJsonPath = path_1.default.join(harmonyRoot, 'entry/src/main/resources/base/element/string.json');
    fs_1.default.mkdirSync(path_1.default.dirname(stringJsonPath), { recursive: true });
    let parsed = {};
    if (fs_1.default.existsSync(stringJsonPath)) {
        parsed = JSON.parse(fs_1.default.readFileSync(stringJsonPath, 'utf8'));
    }
    const list = Array.isArray(parsed.string) ? parsed.string : [];
    for (const entry of entries) {
        const existing = list.find((item) => item.name === entry.name);
        if (existing) {
            existing.value = entry.value;
        }
        else {
            list.push(entry);
        }
    }
    parsed.string = list;
    fs_1.default.writeFileSync(stringJsonPath, JSON.stringify(parsed, null, 2) + '\n', 'utf8');
}
function getHarmonyEntrySourceDir() {
    // Works both from plugin/src/harmony/ (ts-jest) and plugin/build/harmony/ (compiled JS).
    return path_1.default.resolve(__dirname, '../../../harmony/entry');
}
function copyIfChanged(srcPath, destPath) {
    const content = fs_1.default.readFileSync(srcPath);
    if (fs_1.default.existsSync(destPath)) {
        const existing = fs_1.default.readFileSync(destPath);
        if (Buffer.compare(content, existing) === 0) {
            return;
        }
    }
    fs_1.default.mkdirSync(path_1.default.dirname(destPath), { recursive: true });
    fs_1.default.writeFileSync(destPath, content);
}
const withHarmonyWidgets = (config, { widgets }) => {
    if (!widgets || widgets.length === 0) {
        return config;
    }
    // Validate widget definitions eagerly during config evaluation.
    const formsConfig = buildHarmonyFormsConfig(widgets);
    const stringEntries = [];
    for (const widget of widgets) {
        if (widget.displayName) {
            stringEntries.push({
                name: stringKeyForWidget(widget.name, 'display_name'),
                value: widget.displayName,
            });
        }
        if (widget.description) {
            stringEntries.push({
                name: stringKeyForWidget(widget.name, 'description'),
                value: widget.description,
            });
        }
    }
    config = (0, config_plugins_1.withDangerousMod)(config, [
        'harmony',
        async (modConfig) => {
            const harmonyRoot = modConfig.modRequest.platformProjectRoot;
            const etsDir = path_1.default.join(harmonyRoot, 'entry/src/main/ets');
            const profileDir = path_1.default.join(harmonyRoot, 'entry/src/main/resources/base/profile');
            const sourceDir = getHarmonyEntrySourceDir();
            for (const file of ['ExpoFormExtension.ets', 'ExpoCard.ets']) {
                const src = path_1.default.join(sourceDir, file);
                if (fs_1.default.existsSync(src)) {
                    copyIfChanged(src, path_1.default.join(etsDir, file));
                }
            }
            fs_1.default.mkdirSync(profileDir, { recursive: true });
            fs_1.default.writeFileSync(path_1.default.join(profileDir, `${FORM_PROFILE_NAME}.json`), JSON.stringify(formsConfig, null, 2) + '\n', 'utf8');
            upsertHarmonyStrings(harmonyRoot, stringEntries);
            return modConfig;
        },
    ]);
    return (0, config_plugins_1.withHarmonyModuleJson5)(config, (modConfig) => {
        const moduleConfig = (modConfig.modResults.module ??= {});
        const extensionAbilities = (moduleConfig.extensionAbilities ??= []);
        const formAbility = {
            name: EXTENSION_NAME,
            type: 'form',
            srcEntry: './ets/ExpoFormExtension.ets',
            exported: true,
            metadata: [{ name: 'ohos.extension.form', resource: `$profile:${FORM_PROFILE_NAME}` }],
        };
        const existingIndex = extensionAbilities.findIndex((item) => item.name === EXTENSION_NAME);
        if (existingIndex >= 0) {
            extensionAbilities[existingIndex] = formAbility;
        }
        else {
            extensionAbilities.push(formAbility);
        }
        return modConfig;
    });
};
exports.default = withHarmonyWidgets;

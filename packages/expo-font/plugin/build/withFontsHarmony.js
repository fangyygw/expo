"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.withFontsHarmony = exports.HARMONY_MANIFEST_FILE = exports.HARMONY_FONTS_DIR = void 0;
exports.resolveHarmonyFontPlan = resolveHarmonyFontPlan;
const config_plugins_1 = require("expo/config-plugins");
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const utils_1 = require("./utils");
exports.HARMONY_FONTS_DIR = 'entry/src/main/resources/rawfile/expo-fonts';
exports.HARMONY_MANIFEST_FILE = 'manifest.json';
function isSupportedHarmonyFont(filePath) {
    const ext = path_1.default.extname(filePath).toLowerCase();
    return ext === '.ttf' || ext === '.otf';
}
async function resolveHarmonyFontPlan(fonts, projectRoot) {
    const candidates = [];
    for (const item of fonts) {
        if (typeof item === 'string') {
            const resolved = await (0, utils_1.resolveFontPaths)([item], projectRoot);
            for (const asset of resolved) {
                if (!isSupportedHarmonyFont(asset)) {
                    continue;
                }
                candidates.push({
                    fontFamily: path_1.default.parse(asset).name,
                    sourcePath: asset,
                });
            }
            continue;
        }
        const family = item.fontFamily.trim();
        if (!family) {
            continue;
        }
        const defPaths = item.fontDefinitions.map((definition) => definition.path);
        const resolved = await (0, utils_1.resolveFontPaths)(defPaths, projectRoot);
        for (const asset of resolved) {
            if (!isSupportedHarmonyFont(asset)) {
                continue;
            }
            candidates.push({
                fontFamily: family,
                sourcePath: asset,
            });
        }
    }
    const outputBySource = new Map();
    const usedFileNames = new Set();
    const files = [];
    const manifest = [];
    const seenManifestKeys = new Set();
    for (const { fontFamily, sourcePath } of candidates) {
        let outputFile = outputBySource.get(sourcePath);
        if (!outputFile) {
            const parsed = path_1.default.parse(sourcePath);
            let candidateName = parsed.base;
            let suffix = 1;
            while (usedFileNames.has(candidateName.toLowerCase())) {
                candidateName = `${parsed.name}_${suffix++}${parsed.ext}`;
            }
            outputFile = candidateName;
            usedFileNames.add(outputFile.toLowerCase());
            outputBySource.set(sourcePath, outputFile);
            files.push({ sourcePath, outputFile });
        }
        const manifestKey = `${fontFamily}\0${outputFile}`;
        if (!seenManifestKeys.has(manifestKey)) {
            seenManifestKeys.add(manifestKey);
            manifest.push({ fontFamily, file: outputFile });
        }
    }
    return { files, manifest };
}
const withFontsHarmony = (config, fonts) => {
    return (0, config_plugins_1.withDangerousMod)(config, [
        'harmony',
        async (config) => {
            const fontsDir = path_1.default.join(config.modRequest.platformProjectRoot, exports.HARMONY_FONTS_DIR);
            const { files, manifest } = await resolveHarmonyFontPlan(fonts, config.modRequest.projectRoot);
            await promises_1.default.rm(fontsDir, { recursive: true, force: true });
            await promises_1.default.mkdir(fontsDir, { recursive: true });
            await Promise.all(files.map(({ sourcePath, outputFile }) => promises_1.default.copyFile(sourcePath, path_1.default.join(fontsDir, outputFile))));
            await promises_1.default.writeFile(path_1.default.join(fontsDir, exports.HARMONY_MANIFEST_FILE), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
            return config;
        },
    ]);
};
exports.withFontsHarmony = withFontsHarmony;

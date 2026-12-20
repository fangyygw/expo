"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.withAssetsHarmony = exports.HARMONY_ASSETS_MANIFEST_FILE = exports.HARMONY_ASSETS_DIR = void 0;
exports.resolveHarmonyAssetPlan = resolveHarmonyAssetPlan;
const config_plugins_1 = require("expo/config-plugins");
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const utils_1 = require("./utils");
exports.HARMONY_ASSETS_DIR = 'entry/src/main/resources/rawfile/expo-assets';
exports.HARMONY_ASSETS_MANIFEST_FILE = 'manifest.json';
async function resolveHarmonyAssetPlan(assets, projectRoot) {
    const resolved = await (0, utils_1.resolveAssetPaths)(assets, projectRoot);
    const filePaths = [];
    for (const asset of resolved) {
        const stat = await promises_1.default.stat(asset);
        if (stat.isFile()) {
            filePaths.push(asset);
        }
    }
    const validAssets = (0, utils_1.validateAssets)(filePaths, 'harmony');
    const outputBySource = new Map();
    const usedFileNames = new Set();
    const files = [];
    const manifest = [];
    for (const sourcePath of validAssets) {
        if (outputBySource.has(sourcePath)) {
            continue;
        }
        const parsed = path_1.default.parse(sourcePath);
        let candidateName = parsed.base;
        let suffix = 1;
        while (usedFileNames.has(candidateName.toLowerCase())) {
            candidateName = `${parsed.name}_${suffix++}${parsed.ext}`;
        }
        const outputFile = candidateName;
        usedFileNames.add(outputFile.toLowerCase());
        outputBySource.set(sourcePath, outputFile);
        files.push({ sourcePath, outputFile });
        manifest.push({
            name: parsed.name,
            basename: parsed.base,
            file: outputFile,
        });
    }
    return { files, manifest };
}
const withAssetsHarmony = (config, assets) => {
    return (0, config_plugins_1.withDangerousMod)(config, [
        'harmony',
        async (config) => {
            const assetsDir = path_1.default.join(config.modRequest.platformProjectRoot, exports.HARMONY_ASSETS_DIR);
            const { files, manifest } = await resolveHarmonyAssetPlan(assets, config.modRequest.projectRoot);
            await promises_1.default.rm(assetsDir, { recursive: true, force: true });
            await promises_1.default.mkdir(assetsDir, { recursive: true });
            await Promise.all(files.map(({ sourcePath, outputFile }) => promises_1.default.copyFile(sourcePath, path_1.default.join(assetsDir, outputFile))));
            await promises_1.default.writeFile(path_1.default.join(assetsDir, exports.HARMONY_ASSETS_MANIFEST_FILE), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
            return config;
        },
    ]);
};
exports.withAssetsHarmony = withAssetsHarmony;

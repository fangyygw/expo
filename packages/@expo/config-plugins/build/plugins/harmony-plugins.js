"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.withHarmonyEntryOhPackage = exports.withHarmonyOhPackage = exports.withHarmonyBuildProfile = exports.withHarmonyAppJson5 = exports.withHarmonyModuleJson5 = void 0;
exports.withHarmonyPermissions = withHarmonyPermissions;
exports.withHarmonyBaseMods = withHarmonyBaseMods;
const json_file_1 = __importDefault(require("@expo/json-file"));
const path_1 = __importDefault(require("path"));
const createBaseMod_1 = require("./createBaseMod");
const withMod_1 = require("./withMod");
const files = {
    moduleJson5: 'entry/src/main/module.json5',
    appJson5: 'AppScope/app.json5',
    buildProfile: 'build-profile.json5',
    ohPackage: 'oh-package.json5',
    entryOhPackage: 'entry/oh-package.json5',
};
function intercept(mod) {
    return (config, action) => (0, withMod_1.withMod)(config, { platform: 'harmony', mod, action });
}
exports.withHarmonyModuleJson5 = intercept('moduleJson5');
exports.withHarmonyAppJson5 = intercept('appJson5');
exports.withHarmonyBuildProfile = intercept('buildProfile');
exports.withHarmonyOhPackage = intercept('ohPackage');
exports.withHarmonyEntryOhPackage = intercept('entryOhPackage');
function withHarmonyPermissions(config, permissions) {
    return (0, exports.withHarmonyModuleJson5)(config, (config) => {
        const module = (config.modResults.module ??= {});
        const requests = (module.requestPermissions ??= []);
        for (const name of permissions) {
            if (typeof name !== 'string' || !name.trim())
                throw new Error('Invalid HarmonyOS permission');
            if (!requests.some((request) => request.name === name))
                requests.push({ name });
        }
        return config;
    });
}
function withHarmonyBaseMods(config, props = {}) {
    for (const modName of ['dangerous', 'finalized']) {
        const provider = (0, createBaseMod_1.createBaseMod)({
            methodName: 'withHarmonyBaseMods',
            platform: 'harmony',
            modName,
            getFilePath: () => '',
            read: () => ({}),
            write: () => { },
        });
        config = provider(config, props);
    }
    for (const [modName, file] of Object.entries(files)) {
        const provider = (0, createBaseMod_1.createBaseMod)({
            methodName: 'withHarmonyBaseMods',
            platform: 'harmony',
            modName,
            isIntrospective: true,
            getFilePath: ({ modRequest }) => path_1.default.join(modRequest.platformProjectRoot, file),
            async read(filePath, { modRequest }) {
                if (modRequest.ignoreExistingNativeFiles)
                    return {};
                try {
                    return await json_file_1.default.readAsync(filePath, { json5: true });
                }
                catch (error) {
                    if (modRequest.introspect && error.code === 'ENOENT')
                        return {};
                    throw error;
                }
            },
            async write(filePath, { modRequest, modResults }) {
                if (!modRequest.introspect)
                    await json_file_1.default.writeAsync(filePath, modResults);
            },
        });
        config = provider(config, props);
    }
    return config;
}
//# sourceMappingURL=harmony-plugins.js.map
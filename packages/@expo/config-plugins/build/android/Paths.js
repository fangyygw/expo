"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProjectFilePath = getProjectFilePath;
exports.getFileInfo = getFileInfo;
exports.getMainApplicationAsync = getMainApplicationAsync;
exports.getMainActivityAsync = getMainActivityAsync;
exports.getGradleFilePath = getGradleFilePath;
exports.getProjectBuildGradleFilePath = getProjectBuildGradleFilePath;
exports.getProjectBuildGradleAsync = getProjectBuildGradleAsync;
exports.getSettingsGradleFilePath = getSettingsGradleFilePath;
exports.getSettingsGradleAsync = getSettingsGradleAsync;
exports.getAppBuildGradleFilePath = getAppBuildGradleFilePath;
exports.getAppBuildGradleAsync = getAppBuildGradleAsync;
exports.getProjectPathOrThrowAsync = getProjectPathOrThrowAsync;
exports.getAndroidManifestAsync = getAndroidManifestAsync;
exports.getResourceFolderAsync = getResourceFolderAsync;
exports.getResourceXMLPathAsync = getResourceXMLPathAsync;
const assert_1 = __importDefault(require("assert"));
const fs_1 = __importDefault(require("fs"));
const glob_1 = require("glob");
const path = __importStar(require("path"));
const errors_1 = require("../utils/errors");
const modules_1 = require("../utils/modules");
function getProjectFilePath(projectRoot, name) {
    const filePath = (0, glob_1.globSync)(`android/app/src/main/java/**/${name}.@(java|kt)`, {
        cwd: projectRoot,
        absolute: true,
    })[0];
    (0, assert_1.default)(filePath, `Project file "${name}" does not exist in android project for root "${projectRoot}"`);
    return filePath;
}
function getLanguage(filePath) {
    const extension = path.extname(filePath);
    switch (extension) {
        case '.java':
            return 'java';
        case '.kts':
        case '.kt':
            return 'kt';
        case '.groovy':
        case '.gradle':
            return 'groovy';
        default:
            throw new errors_1.UnexpectedError(`Unexpected Android file extension: ${extension}`);
    }
}
function getFileInfo(filePath) {
    return {
        path: path.normalize(filePath),
        contents: fs_1.default.readFileSync(filePath, 'utf8'),
        language: getLanguage(filePath),
    };
}
async function getMainApplicationAsync(projectRoot) {
    const filePath = getProjectFilePath(projectRoot, 'MainApplication');
    return getFileInfo(filePath);
}
async function getMainActivityAsync(projectRoot) {
    const filePath = getProjectFilePath(projectRoot, 'MainActivity');
    return getFileInfo(filePath);
}
function getGradleFilePath(projectRoot, gradleName) {
    const groovyPath = path.resolve(projectRoot, `${gradleName}.gradle`);
    const ktPath = path.resolve(projectRoot, `${gradleName}.gradle.kts`);
    const isGroovy = fs_1.default.existsSync(groovyPath);
    const isKotlin = !isGroovy && fs_1.default.existsSync(ktPath);
    if (!isGroovy && !isKotlin) {
        throw new Error(`Failed to find '${gradleName}.gradle' file for project: ${projectRoot}.`);
    }
    const filePath = isGroovy ? groovyPath : ktPath;
    return filePath;
}
function getProjectBuildGradleFilePath(projectRoot) {
    return getGradleFilePath(path.join(projectRoot, 'android'), 'build');
}
async function getProjectBuildGradleAsync(projectRoot) {
    return getFileInfo(getProjectBuildGradleFilePath(projectRoot));
}
function getSettingsGradleFilePath(projectRoot) {
    return getGradleFilePath(path.join(projectRoot, 'android'), 'settings');
}
async function getSettingsGradleAsync(projectRoot) {
    return getFileInfo(getSettingsGradleFilePath(projectRoot));
}
function getAppBuildGradleFilePath(projectRoot) {
    return getGradleFilePath(path.join(projectRoot, 'android', 'app'), 'build');
}
async function getAppBuildGradleAsync(projectRoot) {
    return getFileInfo(getAppBuildGradleFilePath(projectRoot));
}
async function getProjectPathOrThrowAsync(projectRoot) {
    const projectPath = path.join(projectRoot, 'android');
    if (await (0, modules_1.directoryExistsAsync)(projectPath)) {
        return projectPath;
    }
    throw new Error(`Android project folder is missing in project: ${projectRoot}`);
}
async function getAndroidManifestAsync(projectRoot) {
    const projectPath = await getProjectPathOrThrowAsync(projectRoot);
    const filePath = path.join(projectPath, 'app/src/main/AndroidManifest.xml');
    return filePath;
}
async function getResourceFolderAsync(projectRoot) {
    const projectPath = await getProjectPathOrThrowAsync(projectRoot);
    return path.join(projectPath, `app/src/main/res`);
}
async function getResourceXMLPathAsync(projectRoot, { kind = 'values', name }) {
    const resourcePath = await getResourceFolderAsync(projectRoot);
    const filePath = path.join(resourcePath, `${kind}/${name}.xml`);
    return filePath;
}
//# sourceMappingURL=Paths.js.map
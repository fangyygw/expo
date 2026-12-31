"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getExpoSDKVersion = getExpoSDKVersion;
const json_file_1 = __importDefault(require("@expo/json-file"));
const require_utils_1 = require("@expo/require-utils");
const Errors_1 = require("./Errors");
/**
 * Resolve the Expo SDK Version either from the input Expo config or from the installed
 * version of the `expo` package.
 */
function getExpoSDKVersion(projectRoot, exp = {}) {
    return exp?.sdkVersion ?? getExpoSDKVersionFromPackage(projectRoot);
}
/**
 * Resolve the Expo SDK Version either from the input Expo config or from the installed
 * version of the `expo` package.
 */
function getExpoSDKVersionFromPackage(projectRoot) {
    const packageJsonPath = (0, require_utils_1.resolveFrom)(projectRoot, 'expo/package.json');
    if (!packageJsonPath) {
        throw new Errors_1.ConfigError(`Cannot determine the project's Expo SDK version because the module \`expo\` is not installed. Install it with \`npm install expo\` and try again.`, 'MODULE_NOT_FOUND');
    }
    const expoPackageJson = json_file_1.default.read(packageJsonPath, { json5: true });
    const { version: packageVersion } = expoPackageJson;
    if (!(typeof packageVersion === 'string')) {
        // This is technically impossible.
        throw new Errors_1.ConfigError(`Cannot determine the project's Expo SDK version because the module \`expo\` has an invalid package.json (missing \`version\` field). Try reinstalling node modules and trying again.`, 'MODULE_NOT_FOUND');
    }
    const majorVersion = packageVersion.split('.').shift();
    return `${majorVersion}.0.0`;
}
//# sourceMappingURL=getExpoSDKVersion.js.map
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fileExistsAsync = fileExistsAsync;
exports.directoryExistsAsync = directoryExistsAsync;
exports.fileExists = fileExists;
const fs_1 = __importDefault(require("fs"));
/**
 * A non-failing version of async FS stat.
 *
 * @param file
 */
async function statAsync(file) {
    try {
        return await fs_1.default.promises.stat(file);
    }
    catch {
        return null;
    }
}
async function fileExistsAsync(file) {
    return (await statAsync(file))?.isFile() ?? false;
}
async function directoryExistsAsync(file) {
    return (await statAsync(file))?.isDirectory() ?? false;
}
function fileExists(file) {
    try {
        const stat = fs_1.default.lstatSync(file, { throwIfNoEntry: false });
        if (!stat) {
            return false;
        }
        else if (stat.isFile()) {
            return true;
        }
        else if (stat.isSymbolicLink()) {
            return isRealpathFileSync(file);
        }
        else {
            return false;
        }
    }
    catch {
        return false;
    }
}
function isRealpathFileSync(target) {
    try {
        const realpath = fs_1.default.realpathSync(target);
        return !!fs_1.default.lstatSync(realpath, { throwIfNoEntry: false })?.isFile();
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=modules.js.map
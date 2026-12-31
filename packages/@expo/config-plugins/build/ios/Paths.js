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
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAppDelegateHeaderFilePath = getAppDelegateHeaderFilePath;
exports.getAppDelegateFilePath = getAppDelegateFilePath;
exports.getAppDelegateObjcHeaderFilePath = getAppDelegateObjcHeaderFilePath;
exports.getPodfilePath = getPodfilePath;
exports.getFileInfo = getFileInfo;
exports.getAppDelegate = getAppDelegate;
exports.getSourceRoot = getSourceRoot;
exports.findSchemePaths = findSchemePaths;
exports.findSchemeNames = findSchemeNames;
exports.getAllXcodeProjectPaths = getAllXcodeProjectPaths;
exports.getXcodeProjectPath = getXcodeProjectPath;
exports.getAllPBXProjectPaths = getAllPBXProjectPaths;
exports.getPBXProjectPath = getPBXProjectPath;
exports.getAllInfoPlistPaths = getAllInfoPlistPaths;
exports.getInfoPlistPath = getInfoPlistPath;
exports.getAllEntitlementsPaths = getAllEntitlementsPaths;
exports.getEntitlementsPath = getEntitlementsPath;
exports.getSupportingPath = getSupportingPath;
exports.getExpoPlistPath = getExpoPlistPath;
const fs_1 = require("fs");
const glob_1 = require("glob");
const path = __importStar(require("path"));
const Entitlements = __importStar(require("./Entitlements"));
const errors_1 = require("../utils/errors");
const glob_2 = require("../utils/glob");
const warnings_1 = require("../utils/warnings");
const ignoredPaths = ['**/@(Carthage|Pods|vendor|node_modules)/**'];
function getAppDelegateHeaderFilePath(projectRoot) {
    const [using, ...extra] = (0, glob_2.withSortedGlobResult)((0, glob_1.globSync)('ios/*/AppDelegate.h', {
        absolute: true,
        cwd: projectRoot,
        ignore: ignoredPaths,
    }));
    if (!using) {
        throw new errors_1.UnexpectedError(`Could not locate a valid AppDelegate header at root: "${projectRoot}"`);
    }
    if (extra.length) {
        warnMultipleFiles({
            tag: 'app-delegate-header',
            fileName: 'AppDelegate',
            projectRoot,
            using,
            extra,
        });
    }
    return using;
}
function getAppDelegateFilePath(projectRoot) {
    const [using, ...extra] = (0, glob_2.withSortedGlobResult)((0, glob_1.globSync)('ios/*/AppDelegate.@(m|mm|swift)', {
        absolute: true,
        cwd: projectRoot,
        ignore: ignoredPaths,
    }));
    if (!using) {
        throw new errors_1.UnexpectedError(`Could not locate a valid AppDelegate at root: "${projectRoot}"`);
    }
    if (extra.length) {
        warnMultipleFiles({
            tag: 'app-delegate',
            fileName: 'AppDelegate',
            projectRoot,
            using,
            extra,
        });
    }
    return using;
}
function getAppDelegateObjcHeaderFilePath(projectRoot) {
    const [using, ...extra] = (0, glob_2.withSortedGlobResult)((0, glob_1.globSync)('ios/*/AppDelegate.h', {
        absolute: true,
        cwd: projectRoot,
        ignore: ignoredPaths,
    }));
    if (!using) {
        throw new errors_1.UnexpectedError(`Could not locate a valid AppDelegate.h at root: "${projectRoot}"`);
    }
    if (extra.length) {
        warnMultipleFiles({
            tag: 'app-delegate-objc-header',
            fileName: 'AppDelegate.h',
            projectRoot,
            using,
            extra,
        });
    }
    return using;
}
function getPodfilePath(projectRoot) {
    const [using, ...extra] = (0, glob_2.withSortedGlobResult)((0, glob_1.globSync)('ios/Podfile', {
        absolute: true,
        cwd: projectRoot,
        ignore: ignoredPaths,
    }));
    if (!using) {
        throw new errors_1.UnexpectedError(`Could not locate a valid Podfile at root: "${projectRoot}"`);
    }
    if (extra.length) {
        warnMultipleFiles({
            tag: 'podfile',
            fileName: 'Podfile',
            projectRoot,
            using,
            extra,
        });
    }
    return using;
}
function getLanguage(filePath) {
    const extension = path.extname(filePath);
    if (!extension && path.basename(filePath) === 'Podfile') {
        return 'rb';
    }
    switch (extension) {
        case '.mm':
            return 'objcpp';
        case '.m':
        case '.h':
            return 'objc';
        case '.swift':
            return 'swift';
        default:
            throw new errors_1.UnexpectedError(`Unexpected iOS file extension: ${extension}`);
    }
}
function getFileInfo(filePath) {
    return {
        path: path.normalize(filePath),
        contents: (0, fs_1.readFileSync)(filePath, 'utf8'),
        language: getLanguage(filePath),
    };
}
function getAppDelegate(projectRoot) {
    const filePath = getAppDelegateFilePath(projectRoot);
    return getFileInfo(filePath);
}
function getSourceRoot(projectRoot) {
    const appDelegate = getAppDelegate(projectRoot);
    return path.dirname(appDelegate.path);
}
function findSchemePaths(projectRoot) {
    return (0, glob_2.withSortedGlobResult)((0, glob_1.globSync)('ios/*.xcodeproj/xcshareddata/xcschemes/*.xcscheme', {
        absolute: true,
        cwd: projectRoot,
        ignore: ignoredPaths,
    }));
}
function findSchemeNames(projectRoot) {
    const schemePaths = findSchemePaths(projectRoot);
    return schemePaths.map((schemePath) => path.parse(schemePath).name);
}
function getAllXcodeProjectPaths(projectRoot) {
    const iosFolder = 'ios';
    const pbxprojPaths = (0, glob_2.withSortedGlobResult)((0, glob_1.globSync)('ios/**/*.xcodeproj', { cwd: projectRoot, ignore: ignoredPaths })
        // Drop leading `/` from glob results to mimick glob@<9 behavior
        .map((filePath) => filePath.replace(/^\//, ''))
        .filter((project) => !/test|example|sample/i.test(project) || path.dirname(project) === iosFolder)).sort((a, b) => {
        const isAInIos = path.dirname(a) === iosFolder;
        const isBInIos = path.dirname(b) === iosFolder;
        // preserve previous sort order
        if ((isAInIos && isBInIos) || (!isAInIos && !isBInIos)) {
            return 0;
        }
        return isAInIos ? -1 : 1;
    });
    if (!pbxprojPaths.length) {
        throw new errors_1.UnexpectedError(`Failed to locate the ios/*.xcodeproj files relative to path "${projectRoot}".`);
    }
    return pbxprojPaths.map((value) => path.join(projectRoot, value));
}
/**
 * Get the pbxproj for the given path
 */
function getXcodeProjectPath(projectRoot) {
    const [using = '', ...extra] = getAllXcodeProjectPaths(projectRoot);
    if (extra.length) {
        warnMultipleFiles({
            tag: 'xcodeproj',
            fileName: '*.xcodeproj',
            projectRoot,
            using,
            extra,
        });
    }
    return using;
}
function getAllPBXProjectPaths(projectRoot) {
    const projectPaths = getAllXcodeProjectPaths(projectRoot);
    const paths = projectPaths
        .map((value) => path.join(value, 'project.pbxproj'))
        .filter((value) => (0, fs_1.existsSync)(value));
    if (!paths.length) {
        throw new errors_1.UnexpectedError(`Failed to locate the ios/*.xcodeproj/project.pbxproj files relative to path "${projectRoot}".`);
    }
    return paths;
}
function getPBXProjectPath(projectRoot) {
    const [using = '', ...extra] = getAllPBXProjectPaths(projectRoot);
    if (extra.length) {
        warnMultipleFiles({
            tag: 'project-pbxproj',
            fileName: 'project.pbxproj',
            projectRoot,
            using,
            extra,
        });
    }
    return using;
}
function getAllInfoPlistPaths(projectRoot) {
    const paths = (0, glob_2.withSortedGlobResult)((0, glob_1.globSync)('ios/*/Info.plist', {
        absolute: true,
        cwd: projectRoot,
        ignore: ignoredPaths,
    })).sort(
    // longer name means more suffixes, we want the shortest possible one to be first.
    (a, b) => a.length - b.length);
    if (!paths.length) {
        throw new errors_1.UnexpectedError(`Failed to locate Info.plist files relative to path "${projectRoot}".`);
    }
    return paths;
}
function getInfoPlistPath(projectRoot) {
    const [using = '', ...extra] = getAllInfoPlistPaths(projectRoot);
    if (extra.length) {
        warnMultipleFiles({
            tag: 'info-plist',
            fileName: 'Info.plist',
            projectRoot,
            using,
            extra,
        });
    }
    return using;
}
function getAllEntitlementsPaths(projectRoot) {
    const paths = (0, glob_1.globSync)('ios/*/*.entitlements', {
        absolute: true,
        cwd: projectRoot,
        ignore: ignoredPaths,
    });
    return paths;
}
/**
 * @deprecated: use Entitlements.getEntitlementsPath instead
 */
function getEntitlementsPath(projectRoot) {
    return Entitlements.getEntitlementsPath(projectRoot);
}
function getSupportingPath(projectRoot) {
    return path.resolve(projectRoot, 'ios', path.basename(getSourceRoot(projectRoot)), 'Supporting');
}
function getExpoPlistPath(projectRoot) {
    const supportingPath = getSupportingPath(projectRoot);
    return path.join(supportingPath, 'Expo.plist');
}
function warnMultipleFiles({ tag, fileName, projectRoot, using, extra, }) {
    const usingPath = projectRoot ? path.relative(projectRoot, using) : using;
    const extraPaths = projectRoot ? extra.map((v) => path.relative(projectRoot, v)) : extra;
    (0, warnings_1.addWarningIOS)(`paths-${tag}`, `Found multiple ${fileName} file paths, using "${usingPath}". Ignored paths: ${JSON.stringify(extraPaths)}`);
}
//# sourceMappingURL=Paths.js.map
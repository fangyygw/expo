"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.withLocales = void 0;
exports.writeStringsFile = writeStringsFile;
exports.getLocales = getLocales;
exports.setLocalesAsync = setLocalesAsync;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const Xcodeproj_1 = require("./utils/Xcodeproj");
const ios_plugins_1 = require("../plugins/ios-plugins");
const locales_1 = require("../utils/locales");
const withLocales = (config) => {
    return (0, ios_plugins_1.withXcodeProject)(config, async (config) => {
        config.modResults = await setLocalesAsync(config, {
            projectRoot: config.modRequest.projectRoot,
            project: config.modResults,
        });
        return config;
    });
};
exports.withLocales = withLocales;
async function writeStringsFile({ localesMap, supportingDirectory, fileName, projectName, project, }) {
    for (const [lang, localizationObj] of Object.entries(localesMap)) {
        if (Object.entries(localizationObj).length === 0)
            return project;
        const dir = path_1.default.join(supportingDirectory, `${lang}.lproj`);
        await fs_1.default.promises.mkdir(dir, { recursive: true });
        const strings = path_1.default.join(dir, fileName);
        const buffer = [];
        for (const [plistKey, localVersion] of Object.entries(localizationObj)) {
            buffer.push(`${plistKey} = "${localVersion}";`);
        }
        // Write the file to the file system.
        await fs_1.default.promises.writeFile(strings, buffer.join('\n'));
        const groupName = `${projectName}/Supporting/${lang}.lproj`;
        // deep find the correct folder
        const group = (0, Xcodeproj_1.ensureGroupRecursively)(project, groupName);
        // Ensure the file doesn't already exist
        if (!group?.children.some(({ comment }) => comment === fileName)) {
            // Only write the file if it doesn't already exist.
            project = (0, Xcodeproj_1.addResourceFileToGroup)({
                filepath: path_1.default.relative(supportingDirectory, strings),
                groupName,
                project,
                isBuildFile: true,
                verbose: true,
            });
        }
    }
    return project;
}
function getLocales(config) {
    return config.locales ?? null;
}
async function setLocalesAsync(config, { projectRoot, project }) {
    const locales = getLocales(config);
    if (!locales) {
        return project;
    }
    // possibly validate CFBundleAllowMixedLocalizations is enabled
    const { localesMap, localizableStringsIOS: localizableStrings } = await (0, locales_1.getResolvedLocalesAsync)(projectRoot, locales, 'ios');
    const projectName = (0, Xcodeproj_1.getProjectName)(projectRoot);
    const supportingDirectory = path_1.default.join(projectRoot, 'ios', projectName, 'Supporting');
    // TODO: Should we delete all before running? Revisit after we land on a lock file.
    project = await writeStringsFile({
        localesMap,
        supportingDirectory,
        fileName: 'InfoPlist.strings',
        projectName,
        project,
    });
    if (localizableStrings && Object.keys(localizableStrings).length) {
        project = await writeStringsFile({
            localesMap: localizableStrings,
            supportingDirectory,
            fileName: 'Localizable.strings',
            projectName,
            project,
        });
    }
    return project;
}
//# sourceMappingURL=Locales.js.map
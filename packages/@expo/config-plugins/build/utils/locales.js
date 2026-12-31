"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getResolvedLocalesAsync = getResolvedLocalesAsync;
const json_file_1 = __importDefault(require("@expo/json-file"));
const path_1 = __importDefault(require("path"));
const warnings_1 = require("./warnings");
async function getResolvedLocalesAsync(projectRoot, input, forPlatform) {
    const locales = {};
    const localizableStringsIOS = {};
    for (const [lang, localeJsonPath] of Object.entries(input)) {
        const locale = await getLocales(projectRoot, localeJsonPath, forPlatform, lang);
        if (locale) {
            const { android, ios, ...rest } = {
                android: {},
                ios: {},
                ...locale,
            };
            if (forPlatform === 'ios') {
                const { localizableStringsEntry, otherEntries } = extractIosLocalizableStrings({
                    ios,
                    lang,
                });
                if (localizableStringsEntry) {
                    localizableStringsIOS[lang] = localizableStringsEntry;
                }
                locales[lang] = { ...rest, ...otherEntries };
            }
            else {
                locales[lang] = { ...rest, ...android };
            }
        }
    }
    return { localesMap: locales, localizableStringsIOS };
}
async function getLocales(projectRoot, localeJsonPath, forPlatform, lang) {
    if (typeof localeJsonPath === 'string') {
        try {
            return await json_file_1.default.readAsync(path_1.default.join(projectRoot, localeJsonPath));
        }
        catch {
            // Add a warning when a json file cannot be parsed.
            (0, warnings_1.addWarningForPlatform)(forPlatform, `locales.${lang}`, `Failed to parse JSON of locale file for language: ${lang}`, 'https://docs.expo.dev/guides/localization/#translating-app-metadata');
            return null;
        }
    }
    // In the off chance that someone defined the locales json in the config, pass it directly to the object.
    // We do this to make the types more elegant.
    return localeJsonPath;
}
function extractIosLocalizableStrings({ ios, lang }) {
    const LOCALIZABLE_STR_ENTRY = 'Localizable.strings';
    if (!(LOCALIZABLE_STR_ENTRY in ios)) {
        return { localizableStringsEntry: undefined, otherEntries: ios };
    }
    const { [LOCALIZABLE_STR_ENTRY]: localizableStringsEntry, ...otherEntries } = ios;
    if (!localizableStringsEntry) {
        return { localizableStringsEntry: undefined, otherEntries };
    }
    if (!isStringsMap(localizableStringsEntry)) {
        (0, warnings_1.addWarningForPlatform)('ios', `locales.${lang}.ios['${LOCALIZABLE_STR_ENTRY}']`, 'Expected a JSON object mapping string keys to string values', 'https://docs.expo.dev/guides/localization/#translating-app-metadata');
        return { localizableStringsEntry: undefined, otherEntries };
    }
    return { localizableStringsEntry, otherEntries };
}
function isStringsMap(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return false;
    }
    return Object.values(value).every((item) => typeof item === 'string');
}
//# sourceMappingURL=locales.js.map
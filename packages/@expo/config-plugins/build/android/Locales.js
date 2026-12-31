"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.withLocales = void 0;
exports.getLocales = getLocales;
exports.setLocalesAsync = setLocalesAsync;
const path_1 = __importDefault(require("path"));
const Paths_1 = require("./Paths");
const withDangerousMod_1 = require("../plugins/withDangerousMod");
const XML_1 = require("../utils/XML");
const locales_1 = require("../utils/locales");
const withLocales = (config) => {
    return (0, withDangerousMod_1.withDangerousMod)(config, [
        'android',
        async (config) => {
            config.modResults = await setLocalesAsync(config, {
                projectRoot: config.modRequest.projectRoot,
            });
            return config;
        },
    ]);
};
exports.withLocales = withLocales;
function getLocales(config) {
    return config.locales ?? null;
}
async function setLocalesAsync(config, { projectRoot }) {
    const locales = getLocales(config);
    if (!locales) {
        return config;
    }
    const { localesMap } = await (0, locales_1.getResolvedLocalesAsync)(projectRoot, locales, 'android');
    for (const [lang, localizationObj] of Object.entries(localesMap)) {
        const stringsFilePath = path_1.default.join(await (0, Paths_1.getResourceFolderAsync)(projectRoot), `values-b+${lang.replaceAll('-', '+')}`, 'strings.xml');
        (0, XML_1.writeXMLAsync)({
            path: stringsFilePath,
            xml: {
                resources: Object.entries(localizationObj).map(([k, v]) => ({
                    string: {
                        $: {
                            name: k,
                        },
                        _: `"${v}"`,
                    },
                })),
            },
        });
    }
    return config;
}
//# sourceMappingURL=Locales.js.map
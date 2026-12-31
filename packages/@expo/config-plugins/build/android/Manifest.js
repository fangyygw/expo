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
exports.writeAndroidManifestAsync = writeAndroidManifestAsync;
exports.readAndroidManifestAsync = readAndroidManifestAsync;
exports.getMainApplication = getMainApplication;
exports.getMainApplicationOrThrow = getMainApplicationOrThrow;
exports.getMainActivityOrThrow = getMainActivityOrThrow;
exports.getRunnableActivity = getRunnableActivity;
exports.getMainActivity = getMainActivity;
exports.addMetaDataItemToMainApplication = addMetaDataItemToMainApplication;
exports.removeMetaDataItemFromMainApplication = removeMetaDataItemFromMainApplication;
exports.findMetaDataItem = findMetaDataItem;
exports.findUsesLibraryItem = findUsesLibraryItem;
exports.getMainApplicationMetaDataValue = getMainApplicationMetaDataValue;
exports.addUsesLibraryItemToMainApplication = addUsesLibraryItemToMainApplication;
exports.removeUsesLibraryItemFromMainApplication = removeUsesLibraryItemFromMainApplication;
exports.prefixAndroidKeys = prefixAndroidKeys;
exports.ensureToolsAvailable = ensureToolsAvailable;
const assert_1 = __importDefault(require("assert"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const XML = __importStar(require("../utils/XML"));
async function writeAndroidManifestAsync(manifestPath, androidManifest) {
    const manifestXml = XML.format(androidManifest);
    await fs_1.default.promises.mkdir(path_1.default.dirname(manifestPath), { recursive: true });
    await fs_1.default.promises.writeFile(manifestPath, manifestXml);
}
async function readAndroidManifestAsync(manifestPath) {
    const xml = await XML.readXMLAsync({ path: manifestPath });
    if (!isManifest(xml)) {
        throw new Error('Invalid manifest found at: ' + manifestPath);
    }
    return xml;
}
function isManifest(xml) {
    // TODO: Maybe more validation
    return !!xml.manifest;
}
/** Returns the `manifest.application` tag ending in `.MainApplication` */
function getMainApplication(androidManifest) {
    return (androidManifest?.manifest?.application?.filter((e) => e?.$?.['android:name'].endsWith('.MainApplication'))[0] ?? null);
}
function getMainApplicationOrThrow(androidManifest) {
    const mainApplication = getMainApplication(androidManifest);
    (0, assert_1.default)(mainApplication, 'AndroidManifest.xml is missing the required MainApplication element');
    return mainApplication;
}
function getMainActivityOrThrow(androidManifest) {
    const mainActivity = getMainActivity(androidManifest);
    (0, assert_1.default)(mainActivity, 'AndroidManifest.xml is missing the required MainActivity element');
    return mainActivity;
}
function getRunnableActivity(androidManifest) {
    const firstApplication = androidManifest?.manifest?.application?.[0] ?? getMainApplication(androidManifest);
    if (!firstApplication) {
        return null;
    }
    // Get enabled activities
    const enabledActivities = firstApplication.activity?.filter?.((e) => e.$['android:enabled'] !== 'false' && e.$['android:enabled'] !== false);
    if (!enabledActivities) {
        return null;
    }
    const isIntentFilterRunnable = (intentFilter) => {
        return (!!intentFilter.action?.some((action) => action.$['android:name'] === 'android.intent.action.MAIN') &&
            !!intentFilter.category?.some((category) => category.$['android:name'] === 'android.intent.category.LAUNCHER'));
    };
    // Get the activity that has a runnable intent-filter
    for (const activity of enabledActivities) {
        if (Array.isArray(activity['intent-filter'])) {
            for (const intentFilter of activity['intent-filter']) {
                if (isIntentFilterRunnable(intentFilter)) {
                    return activity;
                }
            }
        }
    }
    const enabledActivityNames = enabledActivities.map((e) => e.$['android:name']);
    // If no runnable activity is found, check for matching activity-alias that may be runnable
    const aliases = (firstApplication['activity-alias'] ?? []).filter(
    // https://developer.android.com/guide/topics/manifest/activity-alias-element
    (e) => e.$['android:enabled'] !== 'false' &&
        enabledActivityNames.includes(e.$['android:targetActivity']));
    if (aliases.length) {
        for (const alias of aliases) {
            if (Array.isArray(alias['intent-filter'])) {
                for (const intentFilter of alias['intent-filter']) {
                    if (isIntentFilterRunnable(intentFilter)) {
                        const matchingActivity = enabledActivities.find((e) => e.$['android:name'] === alias.$['android:targetActivity']);
                        if (matchingActivity) {
                            return matchingActivity;
                        }
                    }
                }
            }
        }
    }
    return null;
}
function getMainActivity(androidManifest) {
    const mainActivity = androidManifest?.manifest?.application?.[0]?.activity?.filter?.((e) => e.$['android:name'] === '.MainActivity');
    return mainActivity?.[0] ?? null;
}
function addMetaDataItemToMainApplication(mainApplication, itemName, itemValue, itemType = 'value') {
    let existingMetaDataItem;
    const newItem = {
        $: prefixAndroidKeys({ name: itemName, [itemType]: itemValue }),
    };
    if (mainApplication['meta-data']) {
        existingMetaDataItem = mainApplication['meta-data'].filter((e) => e.$['android:name'] === itemName);
        if (existingMetaDataItem[0] != null) {
            existingMetaDataItem[0].$[`android:${itemType}`] =
                itemValue;
        }
        else {
            mainApplication['meta-data'].push(newItem);
        }
    }
    else {
        mainApplication['meta-data'] = [newItem];
    }
    return mainApplication;
}
function removeMetaDataItemFromMainApplication(mainApplication, itemName) {
    const index = findMetaDataItem(mainApplication, itemName);
    if (mainApplication?.['meta-data'] && index > -1) {
        mainApplication['meta-data'].splice(index, 1);
    }
    return mainApplication;
}
function findApplicationSubItem(mainApplication, category, itemName) {
    const parent = mainApplication[category];
    if (Array.isArray(parent)) {
        const index = parent.findIndex((e) => e.$['android:name'] === itemName);
        return index;
    }
    return -1;
}
function findMetaDataItem(mainApplication, itemName) {
    return findApplicationSubItem(mainApplication, 'meta-data', itemName);
}
function findUsesLibraryItem(mainApplication, itemName) {
    return findApplicationSubItem(mainApplication, 'uses-library', itemName);
}
function getMainApplicationMetaDataValue(androidManifest, name) {
    const mainApplication = getMainApplication(androidManifest);
    if (mainApplication?.hasOwnProperty('meta-data')) {
        const item = mainApplication?.['meta-data']?.find((e) => e.$['android:name'] === name);
        return item?.$['android:value'] ?? null;
    }
    return null;
}
function addUsesLibraryItemToMainApplication(mainApplication, item) {
    let existingMetaDataItem;
    const newItem = {
        $: prefixAndroidKeys(item),
    };
    if (mainApplication['uses-library']) {
        existingMetaDataItem = mainApplication['uses-library'].filter((e) => e.$['android:name'] === item.name);
        if (existingMetaDataItem[0] != null) {
            existingMetaDataItem[0].$ = newItem.$;
        }
        else {
            mainApplication['uses-library'].push(newItem);
        }
    }
    else {
        mainApplication['uses-library'] = [newItem];
    }
    return mainApplication;
}
function removeUsesLibraryItemFromMainApplication(mainApplication, itemName) {
    const index = findUsesLibraryItem(mainApplication, itemName);
    if (mainApplication?.['uses-library'] && index > -1) {
        mainApplication['uses-library'].splice(index, 1);
    }
    return mainApplication;
}
function prefixAndroidKeys(head) {
    // prefix all keys with `android:`
    return Object.entries(head).reduce((prev, [key, curr]) => ({ ...prev, [`android:${key}`]: curr }), {});
}
/**
 * Ensure the `tools:*` namespace is available in the manifest.
 *
 * @param manifest AndroidManifest.xml
 * @returns manifest with the `tools:*` namespace available
 */
function ensureToolsAvailable(manifest) {
    return ensureManifestHasNamespace(manifest, {
        namespace: 'xmlns:tools',
        url: 'http://schemas.android.com/tools',
    });
}
/**
 * Ensure a particular namespace is available in the manifest.
 *
 * @param manifest `AndroidManifest.xml`
 * @returns manifest with the provided namespace available
 */
function ensureManifestHasNamespace(manifest, { namespace, url }) {
    if (manifest?.manifest?.$?.[namespace]) {
        return manifest;
    }
    manifest.manifest.$[namespace] = url;
    return manifest;
}
//# sourceMappingURL=Manifest.js.map
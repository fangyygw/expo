"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const config_plugins_1 = require("expo/config-plugins");
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const pkg = require('../../package.json');
const CONTACTS_USAGE = 'Allow $(PRODUCT_NAME) to access your contacts';
const READ_CONTACTS_REASON_KEY = 'expo_contacts_read_reason';
const WRITE_CONTACTS_REASON_KEY = 'expo_contacts_write_reason';
function upsertHarmonyPermission(requests, entry) {
    const existing = requests.find((item) => item.name === entry.name);
    if (!existing) {
        requests.push(entry);
        return;
    }
    if (entry.reason && !existing.reason) {
        existing.reason = entry.reason;
    }
    if (entry.usedScene && !existing.usedScene) {
        existing.usedScene = entry.usedScene;
    }
}
async function upsertHarmonyStringResourcesAsync(harmonyProjectRoot, entries) {
    const stringJsonPath = path_1.default.join(harmonyProjectRoot, 'entry/src/main/resources/base/element/string.json');
    await promises_1.default.mkdir(path_1.default.dirname(stringJsonPath), { recursive: true });
    let parsed = {};
    try {
        const raw = await promises_1.default.readFile(stringJsonPath, 'utf8');
        parsed = JSON.parse(raw);
    }
    catch (error) {
        if (error?.code !== 'ENOENT') {
            throw error;
        }
    }
    const list = Array.isArray(parsed.string) ? parsed.string : [];
    for (const entry of entries) {
        const existing = list.find((item) => item.name === entry.name);
        if (existing) {
            existing.value = entry.value;
        }
        else {
            list.push(entry);
        }
    }
    parsed.string = list;
    await promises_1.default.writeFile(stringJsonPath, JSON.stringify(parsed, null, 2) + '\n', 'utf8');
}
const withHarmonyContacts = (config, { contactsPermission }) => {
    if (contactsPermission === false) {
        return config;
    }
    const appName = config.name || 'App';
    const reasonText = (contactsPermission || CONTACTS_USAGE).replace('$(PRODUCT_NAME)', appName);
    config = (0, config_plugins_1.withHarmonyModuleJson5)(config, (modConfig) => {
        const moduleConfig = (modConfig.modResults.module ??= {});
        const abilities = (moduleConfig.abilities ??= []);
        const mainElement = moduleConfig.mainElement ?? abilities[0]?.name ?? 'EntryAbility';
        const entryAbility = abilities.find((a) => a.name === mainElement) ?? abilities[0];
        const abilityName = entryAbility?.name ?? mainElement;
        const requests = (moduleConfig.requestPermissions ??= []);
        upsertHarmonyPermission(requests, {
            name: 'ohos.permission.READ_CONTACTS',
            reason: `$string:${READ_CONTACTS_REASON_KEY}`,
            usedScene: { abilities: [abilityName], when: 'inuse' },
        });
        upsertHarmonyPermission(requests, {
            name: 'ohos.permission.WRITE_CONTACTS',
            reason: `$string:${WRITE_CONTACTS_REASON_KEY}`,
            usedScene: { abilities: [abilityName], when: 'inuse' },
        });
        return modConfig;
    });
    return (0, config_plugins_1.withDangerousMod)(config, [
        'harmony',
        async (modConfig) => {
            await upsertHarmonyStringResourcesAsync(modConfig.modRequest.platformProjectRoot, [
                { name: READ_CONTACTS_REASON_KEY, value: reasonText },
                { name: WRITE_CONTACTS_REASON_KEY, value: reasonText },
            ]);
            return modConfig;
        },
    ]);
};
const withContacts = (config, { contactsPermission } = {}) => {
    config_plugins_1.IOSConfig.Permissions.createPermissionsPlugin({
        NSContactsUsageDescription: CONTACTS_USAGE,
    })(config, {
        NSContactsUsageDescription: contactsPermission,
    });
    config = config_plugins_1.AndroidConfig.Permissions.withPermissions(config, [
        'android.permission.READ_CONTACTS',
        'android.permission.WRITE_CONTACTS',
    ]);
    return withHarmonyContacts(config, { contactsPermission });
};
exports.default = (0, config_plugins_1.createRunOncePlugin)(withContacts, pkg.name, pkg.version);

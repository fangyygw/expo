"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const config_plugins_1 = require("expo/config-plugins");
const pkg = require('../../package.json');
const CALENDARS_USAGE = 'Allow $(PRODUCT_NAME) to access your calendars';
const CALENDARS_WRITE_ONLY_USAGE = 'Allow $(PRODUCT_NAME) to add events to your calendars';
const REMINDERS_USAGE = 'Allow $(PRODUCT_NAME) to access your reminders';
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
const withCalendar = (config, { calendarPermission, writeOnlyCalendarPermission, remindersPermission, writeOnlyAccess } = {}) => {
    const defaultDescriptions = {
        NSCalendarsUsageDescription: CALENDARS_USAGE,
        NSRemindersUsageDescription: REMINDERS_USAGE,
        NSRemindersFullAccessUsageDescription: REMINDERS_USAGE,
        ...(writeOnlyAccess
            ? { NSCalendarsWriteOnlyAccessUsageDescription: CALENDARS_WRITE_ONLY_USAGE }
            : {
                NSCalendarsFullAccessUsageDescription: CALENDARS_USAGE,
            }),
    };
    const customDescriptions = {
        NSCalendarsUsageDescription: calendarPermission,
        NSRemindersUsageDescription: remindersPermission,
        NSRemindersFullAccessUsageDescription: remindersPermission,
        ...(writeOnlyAccess
            ? { NSCalendarsWriteOnlyAccessUsageDescription: writeOnlyCalendarPermission }
            : {
                NSCalendarsFullAccessUsageDescription: calendarPermission,
            }),
    };
    config_plugins_1.IOSConfig.Permissions.createPermissionsPlugin(defaultDescriptions)(config, customDescriptions);
    config = config_plugins_1.AndroidConfig.Permissions.withPermissions(config, [
        'android.permission.READ_CALENDAR',
        'android.permission.WRITE_CALENDAR',
    ]);
    const shouldAddHarmonyCalendarPermissions = writeOnlyAccess
        ? writeOnlyCalendarPermission !== false
        : calendarPermission !== false;
    if (shouldAddHarmonyCalendarPermissions) {
        config = (0, config_plugins_1.withHarmonyModuleJson5)(config, (config) => {
            const moduleConfig = (config.modResults.module ??= {});
            const abilities = (moduleConfig.abilities ??= []);
            const mainElement = moduleConfig.mainElement ?? abilities[0]?.name ?? 'EntryAbility';
            const entryAbility = abilities.find((a) => a.name === mainElement) ?? abilities[0];
            const abilityName = entryAbility?.name ?? mainElement;
            const requests = (moduleConfig.requestPermissions ??= []);
            upsertHarmonyPermission(requests, {
                name: 'ohos.permission.READ_CALENDAR',
                reason: '$string:expo_read_calendar',
                usedScene: { abilities: [abilityName], when: 'inuse' },
            });
            upsertHarmonyPermission(requests, {
                name: 'ohos.permission.WRITE_CALENDAR',
                reason: '$string:expo_write_calendar',
                usedScene: { abilities: [abilityName], when: 'inuse' },
            });
            return config;
        });
    }
    return config;
};
exports.default = (0, config_plugins_1.createRunOncePlugin)(withCalendar, pkg.name, pkg.version);

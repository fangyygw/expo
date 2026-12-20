"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const config_plugins_1 = require("expo/config-plugins");
const pkg = require('../../package.json');
const MOTION_USAGE = 'Allow $(PRODUCT_NAME) to access your device motion';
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
const withHarmonySensors = (config, { motionPermission }) => {
    return (0, config_plugins_1.withHarmonyModuleJson5)(config, (config) => {
        const moduleConfig = (config.modResults.module ??= {});
        const abilities = (moduleConfig.abilities ??= []);
        const mainElement = moduleConfig.mainElement ?? abilities[0]?.name ?? 'EntryAbility';
        const entryAbility = abilities.find((a) => a.name === mainElement) ?? abilities[0];
        const abilityName = entryAbility?.name ?? mainElement;
        const requests = (moduleConfig.requestPermissions ??= []);
        upsertHarmonyPermission(requests, { name: 'ohos.permission.ACCELEROMETER' });
        upsertHarmonyPermission(requests, { name: 'ohos.permission.GYROSCOPE' });
        if (motionPermission !== false) {
            upsertHarmonyPermission(requests, {
                name: 'ohos.permission.ACTIVITY_MOTION',
                reason: '$string:expo_activity_motion',
                usedScene: { abilities: [abilityName], when: 'inuse' },
            });
        }
        return config;
    });
};
const withSensors = (config, { motionPermission } = {}) => {
    if (motionPermission === false) {
        config = (0, config_plugins_1.withPodfileProperties)(config, (config) => {
            config.modResults.MOTION_PERMISSION = 'false';
            return config;
        });
    }
    config = config_plugins_1.IOSConfig.Permissions.createPermissionsPlugin({
        NSMotionUsageDescription: MOTION_USAGE,
    })(config, {
        NSMotionUsageDescription: motionPermission,
    });
    return withHarmonySensors(config, { motionPermission });
};
exports.default = (0, config_plugins_1.createRunOncePlugin)(withSensors, pkg.name, pkg.version);

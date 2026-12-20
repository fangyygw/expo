"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withHarmonyMapsLocation = void 0;
const config_plugins_1 = require("expo/config-plugins");
const pkg = require('../../package.json');
const LOCATION_USAGE = 'Allow $(PRODUCT_NAME) to access your location';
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
const withHarmonyMapsLocation = (config) => {
    return (0, config_plugins_1.withHarmonyModuleJson5)(config, (modConfig) => {
        const moduleConfig = (modConfig.modResults.module ??= {});
        const abilities = (moduleConfig.abilities ??= []);
        const mainElement = moduleConfig.mainElement ?? abilities[0]?.name ?? 'EntryAbility';
        const entryAbility = abilities.find((a) => a.name === mainElement) ?? abilities[0];
        const abilityName = entryAbility?.name ?? mainElement;
        const requests = (moduleConfig.requestPermissions ??= []);
        upsertHarmonyPermission(requests, {
            name: 'ohos.permission.APPROXIMATELY_LOCATION',
            reason: '$string:expo_approximately_location',
            usedScene: { abilities: [abilityName], when: 'inuse' },
        });
        upsertHarmonyPermission(requests, {
            name: 'ohos.permission.LOCATION',
            reason: '$string:expo_location',
            usedScene: { abilities: [abilityName], when: 'inuse' },
        });
        return modConfig;
    });
};
exports.withHarmonyMapsLocation = withHarmonyMapsLocation;
const withMapsLocation = (config, { requestLocationPermission, locationPermission } = {}) => {
    // Don't add the permissions if requestLocationPermission is not set explicity
    if (!requestLocationPermission) {
        return config;
    }
    config_plugins_1.IOSConfig.Permissions.createPermissionsPlugin({
        NSLocationWhenInUseUsageDescription: LOCATION_USAGE,
    })(config, {
        NSLocationWhenInUseUsageDescription: locationPermission,
    });
    config = config_plugins_1.AndroidConfig.Permissions.withPermissions(config, [
        'android.permission.ACCESS_COARSE_LOCATION',
        'android.permission.ACCESS_FINE_LOCATION',
    ]);
    return (0, exports.withHarmonyMapsLocation)(config);
};
exports.default = (0, config_plugins_1.createRunOncePlugin)(withMapsLocation, pkg.name, pkg.version);

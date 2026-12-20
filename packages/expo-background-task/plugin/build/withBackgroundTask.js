"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const config_plugins_1 = require("expo/config-plugins");
const pkg = require('../../package.json');
const EXPO_TASK_EXTENSION = {
    name: 'ExpoTaskExtension',
    type: 'workScheduler',
    srcEntry: './ets/ExpoTaskExtension.ets',
    exported: false,
};
const withHarmonyBackgroundTask = (config) => {
    return (0, config_plugins_1.withHarmonyModuleJson5)(config, (config) => {
        const moduleConfig = (config.modResults.module ??= {});
        const extensions = (moduleConfig.extensionAbilities ??= []);
        const existing = extensions.find((item) => item.name === EXPO_TASK_EXTENSION.name);
        if (!existing) {
            extensions.push({ ...EXPO_TASK_EXTENSION });
        }
        else {
            existing.type ??= EXPO_TASK_EXTENSION.type;
            existing.srcEntry ??= EXPO_TASK_EXTENSION.srcEntry;
            if (existing.exported === undefined) {
                existing.exported = EXPO_TASK_EXTENSION.exported;
            }
        }
        return config;
    });
};
const withBackgroundTask = (config) => {
    config = (0, config_plugins_1.withInfoPlist)(config, (config) => {
        // Enable background mode processing
        if (!Array.isArray(config.modResults.UIBackgroundModes)) {
            config.modResults.UIBackgroundModes = [];
        }
        if (!config.modResults.UIBackgroundModes.includes('processing')) {
            config.modResults.UIBackgroundModes.push('processing');
        }
        // With the new background task module we need to install the identifier in the Info.plist:
        // BGTaskSchedulerPermittedIdentifiers should be an array of strings - we need to
        // define our own identifier: com.expo.modules.backgroundtask.taskidentifer
        if (!Array.isArray(config.modResults.BGTaskSchedulerPermittedIdentifiers)) {
            config.modResults.BGTaskSchedulerPermittedIdentifiers = [];
        }
        if (!config.modResults.BGTaskSchedulerPermittedIdentifiers.includes('com.expo.modules.backgroundtask.processing')) {
            config.modResults.BGTaskSchedulerPermittedIdentifiers = [
                ...(config.modResults.BGTaskSchedulerPermittedIdentifiers || []),
                'com.expo.modules.backgroundtask.processing',
            ];
        }
        return config;
    });
    return withHarmonyBackgroundTask(config);
};
exports.default = (0, config_plugins_1.createRunOncePlugin)(withBackgroundTask, pkg.name, pkg.version);

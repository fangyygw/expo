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
exports.withSystemBars = exports.setSystemBarsStyles = void 0;
const Styles_1 = require("./Styles");
const android_plugins_1 = require("../plugins/android-plugins");
const WarningAggregator = __importStar(require("../utils/warnings"));
const TAG = 'SYSTEM_BARS_PLUGIN';
const setSystemBarsStyles = (styles) => {
    styles = (0, Styles_1.assignStylesValue)(styles, {
        add: true,
        parent: (0, Styles_1.getAppThemeGroup)(),
        name: 'android:statusBarColor',
        value: '@android:color/transparent',
    });
    styles = (0, Styles_1.assignStylesValue)(styles, {
        add: true,
        parent: (0, Styles_1.getAppThemeGroup)(),
        name: 'android:navigationBarColor',
        value: '@android:color/transparent',
    });
    return styles;
};
exports.setSystemBarsStyles = setSystemBarsStyles;
const withSystemBars = (config) => {
    if ('androidStatusBar' in config) {
        WarningAggregator.addWarningAndroid(TAG, '`androidStatusBar` is deprecated and has no effect. Use the `expo-status-bar` plugin configuration instead.');
    }
    if ('androidNavigationBar' in config) {
        WarningAggregator.addWarningAndroid(TAG, '`androidNavigationBar` is deprecated and has no effect. Use the `expo-navigation-bar` plugin configuration instead.');
    }
    return (0, android_plugins_1.withAndroidStyles)(config, (config) => {
        config.modResults = (0, exports.setSystemBarsStyles)(config.modResults);
        return config;
    });
};
exports.withSystemBars = withSystemBars;
//# sourceMappingURL=SystemBars.js.map
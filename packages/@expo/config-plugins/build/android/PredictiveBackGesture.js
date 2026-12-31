"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withPredictiveBackGesture = void 0;
exports.setPredictiveBackGesture = setPredictiveBackGesture;
exports.getPredictiveBackGestureValue = getPredictiveBackGestureValue;
const Manifest_1 = require("./Manifest");
const android_plugins_1 = require("../plugins/android-plugins");
const ANDROID_ENABLE_ON_BACK_INVOKED_CALLBACK = 'android:enableOnBackInvokedCallback';
const withPredictiveBackGesture = (config) => {
    return (0, android_plugins_1.withAndroidManifest)(config, async (config) => {
        config.modResults = setPredictiveBackGesture(config, config.modResults);
        return config;
    });
};
exports.withPredictiveBackGesture = withPredictiveBackGesture;
function setPredictiveBackGesture(config, androidManifest) {
    const app = (0, Manifest_1.getMainApplicationOrThrow)(androidManifest);
    app.$[ANDROID_ENABLE_ON_BACK_INVOKED_CALLBACK] = getPredictiveBackGestureValue(config);
    return androidManifest;
}
function getPredictiveBackGestureValue(config) {
    const value = config.android?.predictiveBackGestureEnabled;
    return value === true ? 'true' : 'false';
}
//# sourceMappingURL=PredictiveBackGesture.js.map
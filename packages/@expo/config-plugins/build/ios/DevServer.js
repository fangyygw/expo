"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withMetroPort = exports.METRO_PORT_INFO_PLIST_KEY = void 0;
exports.setMetroPort = setMetroPort;
const ios_plugins_1 = require("../plugins/ios-plugins");
/**
 * Info.plist key read by expo's native runtime (`ExpoReactNativeFactory`) to resolve the Metro
 * dev server port at launch. It is set to the `RCT_METRO_PORT` build setting so that
 * `expo run:ios --port <n>` flows through to the app.
 *
 * Prebuilt React freezes the compile-time `RCT_METRO_PORT` at `8081`, so without this a bare dev
 * build (no `expo-dev-client`) always defaults to `:8081` and multiple running projects collide on
 * a single dev server. This is the iOS analog of Android's `react_native_dev_server_port` resource.
 */
exports.METRO_PORT_INFO_PLIST_KEY = 'RCTMetroPort';
exports.withMetroPort = (0, ios_plugins_1.createInfoPlistPlugin)(setMetroPort, 'withMetroPort');
function setMetroPort(_config, infoPlist) {
    return {
        ...infoPlist,
        [exports.METRO_PORT_INFO_PLIST_KEY]: '$(RCT_METRO_PORT)',
    };
}
//# sourceMappingURL=DevServer.js.map
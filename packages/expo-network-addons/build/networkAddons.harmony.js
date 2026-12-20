import { requireNativeModule } from 'expo-modules-core';
export function inspectEncodingAsync(url) {
    return requireNativeModule('ExpoNetworkAddons').inspectEncodingAsync(url);
}
export default { inspectEncodingAsync };
//# sourceMappingURL=networkAddons.harmony.js.map
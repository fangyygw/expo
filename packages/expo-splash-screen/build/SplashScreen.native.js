import { isRunningInExpoGo } from 'expo';
import { Platform, CodedError, requireOptionalNativeModule } from 'expo-modules-core';
const SplashModule = requireOptionalNativeModule('ExpoSplashScreen');
export function setOptions(options) {
    if (!SplashModule) {
        return;
    }
    if (isRunningInExpoGo()) {
        console.warn("'Splashscreen.setOptions' cannot be used in Expo Go. To customize the splash screen, you can use development builds.");
        return;
    }
    // JSON transport converts NaN and Infinity to null, which is a valid default.
    if (String(Platform.OS) === 'harmony' &&
        options?.duration != null &&
        !Number.isFinite(options.duration)) {
        throw new CodedError('ERR_SPLASH_SCREEN_OPTIONS', 'Expected a finite duration');
    }
    SplashModule.setOptions(options);
}
export function hide() {
    if (!SplashModule) {
        return;
    }
    SplashModule.hide();
}
export async function hideAsync() {
    hide();
}
export async function preventAutoHideAsync() {
    if (!SplashModule) {
        return;
    }
    return SplashModule.preventAutoHideAsync();
}
//# sourceMappingURL=SplashScreen.native.js.map
import { requireOptionalNativeModule } from 'expo-modules-core';
export function isGlassEffectAPIAvailable() {
    return !!requireOptionalNativeModule('ExpoGlassEffect')
        ?.isGlassEffectAPIAvailable;
}
//# sourceMappingURL=isGlassEffectAPIAvailable.harmony.js.map
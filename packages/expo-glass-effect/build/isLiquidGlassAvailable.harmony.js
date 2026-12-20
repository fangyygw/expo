import { requireOptionalNativeModule } from 'expo-modules-core';
export function isLiquidGlassAvailable() {
    return !!requireOptionalNativeModule('ExpoGlassEffect')
        ?.isLiquidGlassAvailable;
}
//# sourceMappingURL=isLiquidGlassAvailable.harmony.js.map
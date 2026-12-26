import { requireOptionalNativeModule } from 'expo-modules-core';

export function isLiquidGlassAvailable(): boolean {
  return !!requireOptionalNativeModule<{ isLiquidGlassAvailable: boolean }>('ExpoGlassEffect')
    ?.isLiquidGlassAvailable;
}

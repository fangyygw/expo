import { requireOptionalNativeModule } from 'expo-modules-core';

export function isGlassEffectAPIAvailable(): boolean {
  return !!requireOptionalNativeModule<{ isGlassEffectAPIAvailable: boolean }>('ExpoGlassEffect')
    ?.isGlassEffectAPIAvailable;
}

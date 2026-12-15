import { requireNativeViewManager, requireOptionalNativeModule } from 'expo-modules-core';

export function getLinearGradientNativeModule(): Record<string, unknown> | null {
  return requireOptionalNativeModule<Record<string, unknown>>('ExpoLinearGradient');
}

export function getLinearGradientNativeViewManager(): unknown {
  return requireNativeViewManager('ExpoLinearGradient');
}

export function assertCondition(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

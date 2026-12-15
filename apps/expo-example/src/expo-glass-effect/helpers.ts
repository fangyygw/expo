import { requireNativeViewManager, requireOptionalNativeModule } from 'expo-modules-core';

export function getGlassEffectNativeModule(): Record<string, unknown> | null {
  return requireOptionalNativeModule<Record<string, unknown>>('ExpoGlassEffect');
}

export function getGlassViewManager(): unknown {
  return requireNativeViewManager('ExpoGlassEffect', 'GlassView');
}

export function getGlassContainerManager(): unknown {
  return requireNativeViewManager('ExpoGlassEffect', 'GlassContainer');
}

export function assertCondition(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

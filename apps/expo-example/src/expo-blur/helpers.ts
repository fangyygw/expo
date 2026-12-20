import type { BlurTint } from 'expo-blur';
import { requireNativeViewManager, requireOptionalNativeModule } from 'expo-modules-core';

export type BlurTintMeta = {
  tint: BlurTint;
  tier: '极薄' | '薄' | '常规' | '厚' | '极厚';
  arkStyle: string;
  colorMode: 'SYSTEM' | 'LIGHT' | 'DARK';
};

export const ALL_BLUR_TINTS: readonly BlurTintMeta[] = [
  { tint: 'extraLight', tier: '极薄', arkStyle: 'COMPONENT_ULTRA_THIN', colorMode: 'LIGHT' },
  { tint: 'systemUltraThinMaterial', tier: '极薄', arkStyle: 'COMPONENT_ULTRA_THIN', colorMode: 'SYSTEM' },
  { tint: 'systemUltraThinMaterialLight', tier: '极薄', arkStyle: 'COMPONENT_ULTRA_THIN', colorMode: 'LIGHT' },
  { tint: 'systemUltraThinMaterialDark', tier: '极薄', arkStyle: 'COMPONENT_ULTRA_THIN', colorMode: 'DARK' },

  { tint: 'light', tier: '薄', arkStyle: 'COMPONENT_THIN', colorMode: 'LIGHT' },
  { tint: 'systemThinMaterial', tier: '薄', arkStyle: 'COMPONENT_THIN', colorMode: 'SYSTEM' },
  { tint: 'systemThinMaterialLight', tier: '薄', arkStyle: 'COMPONENT_THIN', colorMode: 'LIGHT' },
  { tint: 'systemThinMaterialDark', tier: '薄', arkStyle: 'COMPONENT_THIN', colorMode: 'DARK' },

  { tint: 'default', tier: '常规', arkStyle: 'COMPONENT_REGULAR', colorMode: 'SYSTEM' },
  { tint: 'regular', tier: '常规', arkStyle: 'COMPONENT_REGULAR', colorMode: 'SYSTEM' },
  { tint: 'dark', tier: '常规', arkStyle: 'COMPONENT_REGULAR', colorMode: 'DARK' },
  { tint: 'systemMaterial', tier: '常规', arkStyle: 'COMPONENT_REGULAR', colorMode: 'SYSTEM' },
  { tint: 'systemMaterialLight', tier: '常规', arkStyle: 'COMPONENT_REGULAR', colorMode: 'LIGHT' },
  { tint: 'systemMaterialDark', tier: '常规', arkStyle: 'COMPONENT_REGULAR', colorMode: 'DARK' },

  { tint: 'systemThickMaterial', tier: '厚', arkStyle: 'COMPONENT_THICK', colorMode: 'SYSTEM' },
  { tint: 'systemThickMaterialLight', tier: '厚', arkStyle: 'COMPONENT_THICK', colorMode: 'LIGHT' },
  { tint: 'systemThickMaterialDark', tier: '厚', arkStyle: 'COMPONENT_THICK', colorMode: 'DARK' },

  { tint: 'prominent', tier: '极厚', arkStyle: 'COMPONENT_ULTRA_THICK', colorMode: 'SYSTEM' },
  { tint: 'systemChromeMaterial', tier: '极厚', arkStyle: 'COMPONENT_ULTRA_THICK', colorMode: 'SYSTEM' },
  { tint: 'systemChromeMaterialLight', tier: '极厚', arkStyle: 'COMPONENT_ULTRA_THICK', colorMode: 'LIGHT' },
  { tint: 'systemChromeMaterialDark', tier: '极厚', arkStyle: 'COMPONENT_ULTRA_THICK', colorMode: 'DARK' },
];

export function getBlurNativeModule(): Record<string, unknown> | null {
  return requireOptionalNativeModule<Record<string, unknown>>('ExpoBlur');
}

export function getBlurNativeViewManager(): unknown {
  return requireNativeViewManager('ExpoBlur', 'ExpoBlurView');
}

export function getBlurViewConfig(): { validAttributes?: Record<string, boolean> } | null {
  const expoGlobal = (globalThis as {
    expo?: { getViewConfig?: (moduleName: string, viewName?: string) => { validAttributes?: Record<string, boolean> } | null };
  }).expo;
  return expoGlobal?.getViewConfig?.('ExpoBlur', 'ExpoBlurView') ?? null;
}

export function assertCondition(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

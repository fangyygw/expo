import type { HarmonySymbolName, SymbolType, SymbolWeight } from 'expo-symbols';
import { requireNativeViewManager, requireOptionalNativeModule } from 'expo-modules-core';

export type HarmonySymbolNativeModule = {
  isSymbolAvailable?: (name: string) => boolean;
};

export const HARMONY_SYMBOLS = {
  home: { ios: 'house.fill', android: 'home', web: 'home', harmony: 'house_fill' } as HarmonySymbolName,
  wifi: { ios: 'wifi', android: 'wifi', web: 'wifi', harmony: 'ohos_wifi' } as HarmonySymbolName,
  folder: {
    ios: 'folder.badge.plus',
    android: 'create_new_folder',
    web: 'create_new_folder',
    harmony: 'ohos_folder_badge_plus',
  } as HarmonySymbolName,
  missing: { harmony: 'missing_symbol_for_test' } as HarmonySymbolName,
};

export const ALL_SYMBOL_WEIGHTS: readonly SymbolWeight[] = [
  'unspecified',
  'ultraLight',
  'thin',
  'light',
  'regular',
  'medium',
  'semibold',
  'bold',
  'heavy',
  'black',
];

export const ALL_SYMBOL_TYPES: readonly SymbolType[] = [
  'monochrome',
  'hierarchical',
  'palette',
  'multicolor',
];

export function harmonySymbol(name: string): HarmonySymbolName {
  return { harmony: name };
}

export function getSymbolNativeModule(): HarmonySymbolNativeModule | null {
  return requireOptionalNativeModule<HarmonySymbolNativeModule>('SymbolModule');
}

export function getSymbolNativeViewManager(): unknown {
  return requireNativeViewManager('SymbolModule');
}

export function getSymbolViewConfig(): { validAttributes?: Record<string, boolean> } | null {
  const expoGlobal = (globalThis as {
    expo?: { getViewConfig?: (moduleName: string, viewName?: string) => { validAttributes?: Record<string, boolean> } | null };
  }).expo;
  return expoGlobal?.getViewConfig?.('SymbolModule') ?? null;
}

export function assertCondition(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

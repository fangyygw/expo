import { requireOptionalNativeModule } from 'expo-modules-core';
import { Appearance } from 'react-native';

import type { AndroidMaterialColorName } from './materialColor.android';

type SchemeName = 'light' | 'dark' | 'unspecified';

interface HarmonyExpoRouterModuleType {
  Material3DynamicColor?(name: string, scheme: SchemeName): string | null;
  Material3Color?(name: string, scheme: SchemeName): string | null;
}

const LIGHT_FALLBACK: Record<AndroidMaterialColorName, string> = {
  primary: '#6750A4',
  onPrimary: '#FFFFFF',
  primaryContainer: '#EADDFF',
  onPrimaryContainer: '#21005D',
  primaryInverse: '#D0BCFF',
  primaryFixed: '#EADDFF',
  primaryFixedDim: '#D0BCFF',
  onPrimaryFixed: '#21005D',
  onPrimaryFixedVariant: '#4F378B',
  secondary: '#625B71',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#E8DEF8',
  onSecondaryContainer: '#1D192B',
  secondaryFixed: '#E8DEF8',
  secondaryFixedDim: '#CCC2DC',
  onSecondaryFixed: '#1D192B',
  onSecondaryFixedVariant: '#4A4458',
  tertiary: '#7D5260',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#FFD8E4',
  onTertiaryContainer: '#31111D',
  tertiaryFixed: '#FFD8E4',
  tertiaryFixedDim: '#EFB8C8',
  onTertiaryFixed: '#31111D',
  onTertiaryFixedVariant: '#633B48',
  error: '#B3261E',
  onError: '#FFFFFF',
  errorContainer: '#F9DEDC',
  onErrorContainer: '#410E0B',
  outline: '#79747E',
  outlineVariant: '#CAC4D0',
  onBackground: '#1C1B1F',
  surface: '#FEF7FF',
  onSurface: '#1D1B20',
  surfaceVariant: '#E7E0EC',
  onSurfaceVariant: '#49454F',
  surfaceInverse: '#322F35',
  onSurfaceInverse: '#F5EFF7',
  surfaceBright: '#FEF7FF',
  surfaceDim: '#DED8E1',
  surfaceContainer: '#F3EDF7',
  surfaceContainerLow: '#F7F2FA',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerHigh: '#ECE6F0',
  surfaceContainerHighest: '#E6E0E9',
};

const DARK_FALLBACK: Record<AndroidMaterialColorName, string> = {
  primary: '#D0BCFF',
  onPrimary: '#381E72',
  primaryContainer: '#4F378B',
  onPrimaryContainer: '#EADDFF',
  primaryInverse: '#6750A4',
  primaryFixed: '#EADDFF',
  primaryFixedDim: '#D0BCFF',
  onPrimaryFixed: '#21005D',
  onPrimaryFixedVariant: '#4F378B',
  secondary: '#CCC2DC',
  onSecondary: '#332D41',
  secondaryContainer: '#4A4458',
  onSecondaryContainer: '#E8DEF8',
  secondaryFixed: '#E8DEF8',
  secondaryFixedDim: '#CCC2DC',
  onSecondaryFixed: '#1D192B',
  onSecondaryFixedVariant: '#4A4458',
  tertiary: '#EFB8C8',
  onTertiary: '#492532',
  tertiaryContainer: '#633B48',
  onTertiaryContainer: '#FFD8E4',
  tertiaryFixed: '#FFD8E4',
  tertiaryFixedDim: '#EFB8C8',
  onTertiaryFixed: '#31111D',
  onTertiaryFixedVariant: '#633B48',
  error: '#F2B8B5',
  onError: '#601410',
  errorContainer: '#8C1D18',
  onErrorContainer: '#F9DEDC',
  outline: '#938F99',
  outlineVariant: '#49454F',
  onBackground: '#E6E1E5',
  surface: '#141218',
  onSurface: '#E6E0E9',
  surfaceVariant: '#49454F',
  onSurfaceVariant: '#CAC4D0',
  surfaceInverse: '#E6E0E9',
  onSurfaceInverse: '#322F35',
  surfaceBright: '#3B383E',
  surfaceDim: '#141218',
  surfaceContainer: '#211F26',
  surfaceContainerLow: '#1D1B20',
  surfaceContainerLowest: '#0F0D13',
  surfaceContainerHigh: '#2B2930',
  surfaceContainerHighest: '#36343B',
};

let nativeModule: HarmonyExpoRouterModuleType | null | undefined;

function getNativeModule(): HarmonyExpoRouterModuleType | null {
  if (nativeModule === undefined) {
    nativeModule = requireOptionalNativeModule<HarmonyExpoRouterModuleType>('ExpoRouter');
  }
  return nativeModule;
}

function fallbackColor(name: string, scheme: SchemeName): string | null {
  const palette = scheme === 'dark' ? DARK_FALLBACK : LIGHT_FALLBACK;
  if (Object.prototype.hasOwnProperty.call(palette, name)) {
    return palette[name as AndroidMaterialColorName];
  }
  const normalized = name.toLowerCase();
  if (normalized === 'background') {
    return scheme === 'dark' ? '#1C1B1F' : '#FFFBFE';
  }
  for (const key of Object.keys(palette) as AndroidMaterialColorName[]) {
    if (key.toLowerCase() === normalized) {
      return palette[key];
    }
  }
  return null;
}

export function Material3DynamicColor(name: string): string | null {
  const scheme: SchemeName = Appearance.getColorScheme() ?? 'unspecified';
  const native = getNativeModule()?.Material3DynamicColor?.(name, scheme);
  return typeof native === 'string' && native.length > 0 ? native : fallbackColor(name, scheme);
}

export function Material3Color(name: string): string | null {
  const scheme: SchemeName = Appearance.getColorScheme() ?? 'unspecified';
  const native = getNativeModule()?.Material3Color?.(name, scheme);
  return typeof native === 'string' && native.length > 0 ? native : fallbackColor(name, scheme);
}

import { requireNativeViewManager, requireOptionalNativeModule } from 'expo-modules-core';
import type { JSX } from 'react';
import { processColor, type ColorValue, type ViewProps } from 'react-native';

import type { SymbolType, SymbolViewProps, SymbolWeight } from './SymbolModule.types';

type HarmonyNativeSymbolProps = ViewProps & {
  name: string;
  size: number;
  type: SymbolType;
  weight: SymbolWeight;
  tintColor?: string;
  colors?: string[];
};

const NativeSymbol = requireNativeViewManager<HarmonyNativeSymbolProps>('SymbolModule');
const symbols = requireOptionalNativeModule<{ isSymbolAvailable(name: string): boolean }>(
  'SymbolModule'
);

function parseHarmonyColor(color: ColorValue): string {
  const processed = processColor(color);
  if (typeof processed !== 'number' || !Number.isFinite(processed)) {
    throw new TypeError('Invalid symbol color');
  }
  return '#' + (processed >>> 0).toString(16).padStart(8, '0');
}

export function SymbolView(props: SymbolViewProps): JSX.Element {
  const {
    name: propName,
    fallback,
    type: propType,
    scale: _scale,
    weight: propWeight,
    colors: propColors,
    size: propSize,
    tintColor: propTintColor,
    resizeMode: _resizeMode,
    animationSpec: _animationSpec,
    style,
    ...viewProps
  } = props;

  const platformNames = typeof propName === 'object' && propName !== null ? propName : undefined;
  // Standard SDK 57 templates specify Material names. Respect a caller's
  // explicit Harmony choice or fallback before mapping the common equivalents.
  const materialName = platformNames?.android ?? platformNames?.web;
  const name =
    platformNames?.harmony ??
    (fallback === undefined && materialName
      ? materialSymbols.get(materialName)
      : undefined);
  if (!name || typeof name !== 'string' || !NativeSymbol || !symbols?.isSymbolAvailable(name)) {
    return <>{fallback}</>;
  }

  const size = propSize ?? 24;
  if (typeof size !== 'number' || !Number.isFinite(size) || size < 0) {
    throw new RangeError('Invalid symbol size');
  }

  const tintColor = propTintColor != null ? parseHarmonyColor(propTintColor) : undefined;

  const rawColors = Array.isArray(propColors)
    ? propColors
    : propColors != null
      ? [propColors]
      : [];
  const parsedColors: string[] = [];
  for (const color of rawColors) {
    if (color != null) {
      const hex = parseHarmonyColor(color);
      if (parsedColors.length < 3) {
        parsedColors.push(hex);
      }
    }
  }

  const type: SymbolType = propType ?? 'monochrome';
  const weight: SymbolWeight = typeof propWeight === 'string' ? propWeight : 'regular';

  return (
    <NativeSymbol
      {...viewProps}
      name={name}
      size={size}
      type={type}
      weight={weight}
      tintColor={tintColor}
      colors={parsedColors}
      style={[{ width: size, height: size }, style]}
    />
  );
}

const materialSymbols = new Map<string, string>([
  ['code', 'code'],
  ['info', 'info_circle'],
  ['chevron_right', 'chevron_right'],
  ['link', 'link'],
]);

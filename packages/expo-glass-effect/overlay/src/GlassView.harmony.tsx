import { requireNativeViewManager } from 'expo-modules-core';
import { processColor, StyleSheet } from 'react-native';
import type { GlassViewProps } from './GlassView.types';

const NativeGlassView = requireNativeViewManager<GlassViewProps>('ExpoGlassEffect', 'GlassView');

function normalizeTintColor(tintColor: GlassViewProps['tintColor']): string | undefined {
  if (typeof tintColor !== 'string') {
    return undefined;
  }
  const trimmed = tintColor.trim();
  if (!trimmed) {
    return undefined;
  }
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('#') ||
    lower.startsWith('rgb(') ||
    lower.startsWith('rgba(') ||
    lower.startsWith('hsl(') ||
    lower.startsWith('hsla(')
  ) {
    return trimmed;
  }
  const processed = processColor(trimmed);
  if (typeof processed === 'number') {
    const argb = processed >>> 0;
    const alpha = (argb >>> 24) & 0xff;
    const rgb = (argb & 0xffffff).toString(16).padStart(6, '0');
    if (alpha === 0xff) {
      return `#${rgb}`;
    }
    return `#${rgb}${alpha.toString(16).padStart(2, '0')}`;
  }
  return trimmed;
}

function hasBorderRadius(style: Record<string, unknown> | undefined): boolean {
  if (!style) return false;
  return (
    style.borderRadius != null ||
    style.borderTopLeftRadius != null ||
    style.borderTopRightRadius != null ||
    style.borderBottomLeftRadius != null ||
    style.borderBottomRightRadius != null ||
    style.borderTopStartRadius != null ||
    style.borderTopEndRadius != null ||
    style.borderBottomStartRadius != null ||
    style.borderBottomEndRadius != null
  );
}

export default function GlassView({ tintColor, style, ...rest }: GlassViewProps) {
  const flat = StyleSheet.flatten(style) as Record<string, unknown> | undefined;
  const shouldClip = flat && hasBorderRadius(flat) && flat.overflow === undefined;
  return (
    <NativeGlassView
      {...rest}
      tintColor={normalizeTintColor(tintColor)}
      style={shouldClip ? [style, { overflow: 'hidden' }] : style}
    />
  );
}

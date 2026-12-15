import { useState } from 'react';
import { requireNativeViewManager } from 'expo-modules-core';
import { processColor, type ViewProps } from 'react-native';

import type { NativeLinearGradientProps } from './NativeLinearGradient.types';
import { gradientGeometry } from './harmonyGradient';

const Gradient = requireNativeViewManager<
  ViewProps & { angle?: string; stops: [string, number][] }
>('ExpoLinearGradient');

export default function NativeLinearGradient({
  colors,
  locations,
  startPoint,
  endPoint,
  dither: _dither,
  style,
  onLayout,
  ...props
}: NativeLinearGradientProps) {
  const [size, setSize] = useState({ width: 1, height: 1 });
  const geometry = gradientGeometry(
    size.width,
    size.height,
    startPoint ?? [0.5, 0],
    endPoint ?? [0.5, 1]
  );
  const stops = colors.map((color, index): [string, number] => {
    const processed = processColor(color);
    const argb = typeof processed === 'number' ? processed >>> 0 : 0;
    const fraction = locations?.[index] ?? index / Math.max(1, colors.length - 1);
    return ['#' + argb.toString(16).padStart(8, '0'), geometry?.position(fraction) ?? 0];
  });
  if (!geometry || stops.length < 2) {
    const last = stops[stops.length - 1]?.[0] ?? '#00000000';
    stops.splice(0, stops.length, [last, 0], [last, 1]);
  }
  return (
    <Gradient
      {...props}
      angle={geometry?.direction}
      stops={stops}
      style={style}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        if (width !== size.width || height !== size.height) setSize({ width, height });
        onLayout?.(event);
      }}
    />
  );
}

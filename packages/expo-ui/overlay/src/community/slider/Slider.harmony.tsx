import { requireNativeView } from 'expo';
import { useEffect, useState } from 'react';
import { processColor, type ColorValue } from 'react-native';

import type { SliderProps } from './types';

const Control = requireNativeView<Record<string, unknown>>('ExpoUI', 'Control');

function tint(color?: ColorValue) {
  if (color == null) return undefined;
  const value = processColor(color);
  return typeof value === 'number' ? '#' + (value >>> 0).toString(16).padStart(8, '0') : undefined;
}

export function Slider({
  value = 0,
  minimumValue = 0,
  maximumValue = 1,
  lowerLimit,
  upperLimit,
  disabled,
  step,
  inverted,
  minimumTrackTintColor,
  maximumTrackTintColor,
  thumbTintColor,
  onValueChange,
  style,
}: SliderProps) {
  const [position, setPosition] = useState(value);
  useEffect(() => setPosition(value), [value]);
  const max = Math.max(minimumValue, maximumValue);
  const lower = Math.min(max, Math.max(minimumValue, lowerLimit ?? minimumValue));
  const upper = Math.max(lower, Math.min(max, upperLimit ?? max));
  const clamp = (n: number) => Math.max(lower, Math.min(upper, n));
  // ArkUI defaults to a step of one, which would turn a 0..1 slider into a switch.
  const increment = step && step > 0 ? step : (max - minimumValue || 1) / 10000;
  return (
    <Control
      style={[{ height: 44, width: '100%' }, style, inverted && { transform: [{ scaleX: -1 }] }]}
      kind="slider"
      min={minimumValue}
      max={max === minimumValue ? max + 1 : max}
      value={clamp(position)}
      step={increment}
      disabled={disabled || lower === upper}
      tint={tint(minimumTrackTintColor)}
      trackTint={tint(maximumTrackTintColor)}
      thumbTint={tint(thumbTintColor)}
      onValueChange={({ nativeEvent }: { nativeEvent: number }) => {
        if (disabled || lower === upper || !Number.isFinite(nativeEvent)) return;
        const snapped =
          step && step > 0
            ? minimumValue + Math.round((nativeEvent - minimumValue) / step) * step
            : nativeEvent;
        const next = clamp(snapped);
        setPosition(next);
        onValueChange?.(next);
      }}
    />
  );
}

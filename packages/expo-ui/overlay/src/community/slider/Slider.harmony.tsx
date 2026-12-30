import { requireNativeView } from 'expo';
import { useEffect, useRef, useState } from 'react';
import { processColor, type ColorValue } from 'react-native';

import type { SliderProps } from './types';

const Control = requireNativeView<Record<string, unknown>>('ExpoUI', 'Control');

function tint(color?: ColorValue) {
  if (color == null) return undefined;
  const value = processColor(color);
  return typeof value === 'number' ? '#' + (value >>> 0).toString(16).padStart(8, '0') : undefined;
}

function roundToStep(value: number, step: number): number {
  const decimals = String(step).includes('.') ? String(step).split('.')[1]!.length : 0;
  return decimals > 0 ? Number(value.toFixed(Math.min(decimals, 8))) : Math.round(value);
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
  const [syncGen, setSyncGen] = useState(0);
  const lastEmittedRef = useRef<number>(value);
  useEffect(() => {
    setPosition(value);
    lastEmittedRef.current = value;
  }, [value]);

  const max = Math.max(minimumValue, maximumValue);
  const span = max - minimumValue;
  const lower = Math.min(max, Math.max(minimumValue, lowerLimit ?? minimumValue));
  const upper = Math.max(lower, Math.min(max, upperLimit ?? max));
  const clamp = (n: number) => Math.max(lower, Math.min(upper, n));

  // Normalize to integer [0, scale] with step=1 so ArkUI SliderOptions.step is always inside [0.01, max - min].
  const hasDiscreteStep = typeof step === 'number' && Number.isFinite(step) && step > 0 && span > 0;
  const scale = hasDiscreteStep ? Math.max(1, Math.round(span / step)) : 1000;
  const toNormalized = (v: number): number => {
    if (span <= 0) return 0;
    const ratio = (clamp(v) - minimumValue) / span;
    return Math.round(Math.max(0, Math.min(1, ratio)) * scale);
  };
  const fromNormalized = (n: number): number => {
    if (span <= 0) return minimumValue;
    const raw = minimumValue + (n / scale) * span;
    if (hasDiscreteStep) {
      const snapped = minimumValue + Math.round((raw - minimumValue) / step) * step;
      return roundToStep(snapped, step);
    }
    return raw;
  };

  return (
    <Control
      style={[{ height: 44, width: '100%' }, style]}
      kind="slider"
      min={0}
      max={scale}
      value={toNormalized(position)}
      step={1}
      reverse={inverted === true}
      syncGeneration={syncGen}
      disabled={disabled || lower === upper}
      tint={tint(minimumTrackTintColor)}
      trackTint={tint(maximumTrackTintColor)}
      thumbTint={tint(thumbTintColor)}
      onValueChange={({ nativeEvent }: { nativeEvent: number }) => {
        if (disabled || lower === upper || !Number.isFinite(nativeEvent)) return;
        const rawLogical = fromNormalized(nativeEvent);
        const next = clamp(rawLogical);
        if (Math.abs(next - rawLogical) > 1e-6) {
          setSyncGen((g) => g + 1);
        }
        setPosition(next);
        if (Math.abs(next - lastEmittedRef.current) > 1e-9) {
          lastEmittedRef.current = next;
          onValueChange?.(next);
        }
      }}
    />
  );
}

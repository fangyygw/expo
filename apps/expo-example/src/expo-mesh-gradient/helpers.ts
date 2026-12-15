import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';
import { CaseConditionError } from '../registry';

export const GRID_2X2_POINTS: number[][] = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
];

export const GRID_2X2_COLORS: string[] = [
  '#FF5E5B',
  '#FFB000',
  '#7B61FF',
  '#007AFF',
];

export const GRID_3X3_POINTS: number[][] = [
  [0, 0], [0.5, 0], [1, 0],
  [0, 0.5], [0.5, 0.5], [1, 0.5],
  [0, 1], [0.5, 1], [1, 1],
];

export const GRID_3X3_SHIFTED_POINTS: number[][] = GRID_3X3_POINTS.map(
  (point, index) => (index === 4 ? [0.25, 0.7] : point)
);

export const GRID_3X3_COLORS: string[] = [
  '#FF7064', '#FFB000', '#FFE79B',
  '#C36BF0', '#FFFFFF', '#51D88A',
  '#7B61FF', '#72D8FF', '#007AFF',
];

export const GRID_3X3_REVERSED_COLORS: string[] = [...GRID_3X3_COLORS].reverse();

export const GRID_3X3_CONTRAST_COLORS: string[] = [
  '#D70015', '#FF9500', '#FFD60A',
  '#FF2D55', '#111827', '#34C759',
  '#5856D6', '#00C7BE', '#007AFF',
];

export const GRID_2X3_POINTS: number[][] = [
  [0, 0], [1, 0],
  [0, 0.5], [1, 0.5],
  [0, 1], [1, 1],
];

export const GRID_2X3_OPAQUE_COLORS: string[] = [
  '#FF7064', '#FFB000',
  '#7B61FF', '#51D88A',
  '#007AFF', '#72D8FF',
];

export const GRID_2X3_TRANSPARENT_COLORS: string[] = GRID_2X3_OPAQUE_COLORS.map(
  color => `${color}66`
);

export function getMeshGradientNativeModule(): Record<string, unknown> | null {
  return requireOptionalNativeModule<Record<string, unknown>>('ExpoMeshGradient');
}

export function assertHarmonyMeshGradient(): void {
  if (String(Platform.OS) !== 'harmony') {
    throw new CaseConditionError('此用例用于验证 HarmonyOS 网格渐变实现。');
  }
}

export function assertCondition(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

export function waitMs(durationMs: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, durationMs);
  });
}

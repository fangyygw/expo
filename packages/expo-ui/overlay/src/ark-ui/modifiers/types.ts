import { processColor, type ColorValue } from 'react-native';

export type ArkLength = number | `${number}%` | string;

export type ArkAlignment =
  | 'topStart'
  | 'top'
  | 'topEnd'
  | 'start'
  | 'center'
  | 'end'
  | 'bottomStart'
  | 'bottom'
  | 'bottomEnd';

export type ArkItemAlign = 'auto' | 'start' | 'center' | 'end' | 'stretch' | 'baseline';

export type ArkVisibility = 'visible' | 'hidden' | 'none';

export type ArkEdgeInsets =
  | number
  | {
      top?: number;
      right?: number;
      bottom?: number;
      left?: number;
      horizontal?: number;
      vertical?: number;
    };

export type ArkBorderOptions = {
  width?: number;
  color?: ColorValue;
  radius?: number;
  style?: 'solid' | 'dashed' | 'dotted';
};

export type ArkBorderRadius =
  | number
  | {
      topLeft?: number;
      topRight?: number;
      bottomLeft?: number;
      bottomRight?: number;
    };

export type ArkShadowOptions = {
  radius: number;
  color?: ColorValue;
  offsetX?: number;
  offsetY?: number;
  fill?: boolean;
};

export type ArkAnimationCurve =
  | 'linear'
  | 'ease'
  | 'easeIn'
  | 'easeOut'
  | 'easeInOut'
  | 'fastOutSlowIn'
  | 'sharp'
  | 'smooth';

export type ArkAnimationOptions = {
  duration?: number;
  curve?: ArkAnimationCurve;
  delay?: number;
  iterations?: number;
  playMode?: 'normal' | 'reverse' | 'alternate' | 'alternateReverse';
};

export interface ArkModifierEntry {
  type: string;
  numVal?: number;
  strVal?: string;
  boolVal?: boolean;
  widthNum?: number;
  widthStr?: string;
  heightNum?: number;
  heightStr?: string;
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
  x?: number;
  y?: number;
  color?: string;
  radius?: number;
  topLeft?: number;
  topRight?: number;
  bottomLeft?: number;
  bottomRight?: number;
  style?: string;
  offsetX?: number;
  offsetY?: number;
  fill?: boolean;
  duration?: number;
  curve?: string;
  delay?: number;
  iterations?: number;
  playMode?: string;
}

export interface ArkModifier {
  readonly $type: string;
  readonly __arkModifier: true;
  readonly entry: ArkModifierEntry;
  readonly eventName?: string;
  readonly handler?: () => void;
}

export function toArgbHex(color?: ColorValue): string | undefined {
  if (color == null) return undefined;
  const trimmed = typeof color === 'string' ? color.trim() : color;
  const processed = processColor(trimmed);
  if (typeof processed === 'number') {
    return '#' + (processed >>> 0).toString(16).padStart(8, '0');
  }
  return typeof trimmed === 'string' && trimmed.length > 0 ? trimmed : undefined;
}

export function normalizeInsets(value: ArkEdgeInsets): {
  top: number;
  right: number;
  bottom: number;
  left: number;
} {
  if (typeof value === 'number') {
    return { top: value, right: value, bottom: value, left: value };
  }
  const h = value.horizontal ?? 0;
  const v = value.vertical ?? 0;
  return {
    top: value.top ?? v,
    right: value.right ?? h,
    bottom: value.bottom ?? v,
    left: value.left ?? h,
  };
}

export function createArkModifier(entry: ArkModifierEntry): ArkModifier {
  return { $type: entry.type, __arkModifier: true, entry };
}

export function createArkEventModifier(
  type: string,
  eventName: string,
  handler: () => void
): ArkModifier {
  return {
    $type: type,
    __arkModifier: true,
    entry: { type },
    eventName,
    handler,
  };
}

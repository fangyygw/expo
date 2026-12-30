import type { ColorValue } from 'react-native';
import {
  createArkModifier,
  toArgbHex,
  type ArkBorderOptions,
  type ArkBorderRadius,
  type ArkModifier,
  type ArkModifierEntry,
  type ArkShadowOptions,
} from './types';

export function backgroundColor(color: ColorValue): ArkModifier {
  return createArkModifier({ type: 'backgroundColor', color: toArgbHex(color) });
}

export function foregroundColor(color: ColorValue): ArkModifier {
  return createArkModifier({ type: 'foregroundColor', color: toArgbHex(color) });
}

export function border(options: ArkBorderOptions): ArkModifier {
  const entry: ArkModifierEntry = { type: 'border' };
  if (options.width !== undefined) entry.widthNum = options.width;
  if (options.color !== undefined) entry.color = toArgbHex(options.color);
  if (options.radius !== undefined) entry.radius = options.radius;
  if (options.style !== undefined) entry.style = options.style;
  return createArkModifier(entry);
}

export function borderRadius(value: ArkBorderRadius): ArkModifier {
  if (typeof value === 'number') {
    return createArkModifier({ type: 'borderRadius', radius: value });
  }
  return createArkModifier({
    type: 'borderRadius',
    topLeft: value.topLeft ?? 0,
    topRight: value.topRight ?? 0,
    bottomLeft: value.bottomLeft ?? 0,
    bottomRight: value.bottomRight ?? 0,
  });
}

export function opacity(value: number): ArkModifier {
  return createArkModifier({ type: 'opacity', numVal: value });
}

export function shadow(options: ArkShadowOptions): ArkModifier {
  const entry: ArkModifierEntry = { type: 'shadow', radius: options.radius };
  if (options.color !== undefined) entry.color = toArgbHex(options.color);
  if (options.offsetX !== undefined) entry.offsetX = options.offsetX;
  if (options.offsetY !== undefined) entry.offsetY = options.offsetY;
  if (options.fill !== undefined) entry.fill = options.fill;
  return createArkModifier(entry);
}

export function backdropBlur(radius: number): ArkModifier {
  return createArkModifier({ type: 'backdropBlur', numVal: radius });
}

export function clip(value: boolean = true): ArkModifier {
  return createArkModifier({ type: 'clip', boolVal: value });
}

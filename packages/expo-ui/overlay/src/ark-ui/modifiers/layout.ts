import {
  createArkModifier,
  normalizeInsets,
  type ArkAlignment,
  type ArkEdgeInsets,
  type ArkItemAlign,
  type ArkLength,
  type ArkModifier,
  type ArkModifierEntry,
} from './types';

export function width(value: ArkLength): ArkModifier {
  return createArkModifier(
    typeof value === 'number'
      ? { type: 'width', widthNum: value }
      : { type: 'width', widthStr: value }
  );
}

export function height(value: ArkLength): ArkModifier {
  return createArkModifier(
    typeof value === 'number'
      ? { type: 'height', heightNum: value }
      : { type: 'height', heightStr: value }
  );
}

export function size(options: { width?: ArkLength; height?: ArkLength }): ArkModifier {
  const entry: ArkModifierEntry = { type: 'size' };
  if (typeof options.width === 'number') entry.widthNum = options.width;
  else if (typeof options.width === 'string') entry.widthStr = options.width;
  if (typeof options.height === 'number') entry.heightNum = options.height;
  else if (typeof options.height === 'string') entry.heightStr = options.height;
  return createArkModifier(entry);
}

export function padding(value: ArkEdgeInsets): ArkModifier {
  return createArkModifier({ type: 'padding', ...normalizeInsets(value) });
}

export function margin(value: ArkEdgeInsets): ArkModifier {
  return createArkModifier({ type: 'margin', ...normalizeInsets(value) });
}

export function layoutWeight(value: number): ArkModifier {
  return createArkModifier({ type: 'layoutWeight', numVal: value });
}

export function align(value: ArkAlignment): ArkModifier {
  return createArkModifier({ type: 'align', strVal: value });
}

export function alignSelf(value: ArkItemAlign): ArkModifier {
  return createArkModifier({ type: 'alignSelf', strVal: value });
}

export function offset(options: { x?: number; y?: number }): ArkModifier {
  return createArkModifier({ type: 'offset', x: options.x ?? 0, y: options.y ?? 0 });
}

export function zIndex(value: number): ArkModifier {
  return createArkModifier({ type: 'zIndex', numVal: value });
}

export function aspectRatio(value: number): ArkModifier {
  return createArkModifier({ type: 'aspectRatio', numVal: value });
}

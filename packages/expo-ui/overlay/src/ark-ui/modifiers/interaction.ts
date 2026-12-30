import {
  createArkEventModifier,
  createArkModifier,
  type ArkAnimationOptions,
  type ArkModifier,
  type ArkVisibility,
} from './types';

export function enabled(value: boolean): ArkModifier {
  return createArkModifier({ type: 'enabled', boolVal: value });
}

export function visibility(value: ArkVisibility): ArkModifier {
  return createArkModifier({ type: 'visibility', strVal: value });
}

export function id(value: string): ArkModifier {
  return createArkModifier({ type: 'id', strVal: value });
}

export function animation(options: ArkAnimationOptions = {}): ArkModifier {
  return createArkModifier({
    type: 'animation',
    duration: options.duration ?? 250,
    curve: options.curve ?? 'easeInOut',
    delay: options.delay ?? 0,
    iterations: options.iterations ?? 1,
    playMode: options.playMode ?? 'normal',
  });
}

export function onClick(handler: () => void): ArkModifier {
  return createArkEventModifier('onClick', 'modifier:onClick', handler);
}

export function onAppear(handler: () => void): ArkModifier {
  return createArkEventModifier('onAppear', 'modifier:onAppear', handler);
}

export function onDisappear(handler: () => void): ArkModifier {
  return createArkEventModifier('onDisappear', 'modifier:onDisappear', handler);
}

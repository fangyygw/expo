import type * as ArkUIType from '@expo/ui/ark-ui';
import type * as ArkModifiersType from '@expo/ui/ark-ui/modifiers';

// Safe no-op proxies so JSX in F-05..F-13 evaluates without crashing on iOS / Android / Web
// before ArkUiCaseShell renders its cross-platform CaseConditionError fallback.
const noopComponent = () => null;
const noopModifier = () => ({ $type: 'noop', __arkModifier: true });

export const ArkUI = new Proxy({} as Record<string, unknown>, {
  get: (_target, prop) => (prop === 'showToast' ? async () => false : noopComponent),
}) as unknown as typeof ArkUIType;

export const ArkModifiers = new Proxy({} as Record<string, unknown>, {
  get: () => noopModifier,
}) as unknown as typeof ArkModifiersType;

export const isArkUIAvailable = false;

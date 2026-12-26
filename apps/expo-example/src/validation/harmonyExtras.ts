import { CaseConditionError } from '../registry';

function unavailable(): never {
  throw new CaseConditionError('该接口仅由鸿蒙伴生包提供，当前平台不适用。');
}

export const launcher: () => typeof import('expo-dev-launcher') = unavailable;
export const diagnostics: () => typeof import('@expo/log-box/diagnostics') = unavailable;
export const widgets: () => typeof import('expo-widgets/build/widgetRuntime') = unavailable;

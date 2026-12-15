import * as HarmonyCheckbox from '../../../compat/expo-checkbox';
import * as ExpoCheckbox from 'expo-checkbox';
import { requireNativeModule, requireOptionalNativeModule } from 'expo-modules-core';
import { CheckboxCase } from '../CheckboxCase';
import { checkboxCases } from '../config';
import { assertCondition } from '../helpers';

const EXPECTED_KEYS = ['Checkbox', 'default'] as const;

export function execute(): string {
  const upstreamKeys = Object.keys(ExpoCheckbox).sort();
  assertCondition(
    JSON.stringify(upstreamKeys) === JSON.stringify(EXPECTED_KEYS),
    `expo-checkbox 导出键为 ${JSON.stringify(upstreamKeys)}，预期精确为 ${JSON.stringify(EXPECTED_KEYS)}。`
  );

  const harmonyMod = HarmonyCheckbox as Record<string, unknown>;
  const harmonyKeys = Object.keys(harmonyMod).sort();
  assertCondition(
    JSON.stringify(harmonyKeys) === JSON.stringify(EXPECTED_KEYS),
    `本地复选框兼容入口 导出键为 ${JSON.stringify(harmonyKeys)}，预期精确为 ${JSON.stringify(EXPECTED_KEYS)}。`
  );

  assertCondition(ExpoCheckbox.Checkbox === ExpoCheckbox.default, 'Checkbox 与 default 导出应严格恒等。');
  assertCondition(
    harmonyMod.Checkbox === ExpoCheckbox.Checkbox && harmonyMod.default === ExpoCheckbox.default,
    '本地复选框兼容入口 应原样再导出 expo-checkbox 组件。'
  );

  const component = ExpoCheckbox.Checkbox as unknown as {
    length: number;
    render?: unknown;
  };
  assertCondition(typeof ExpoCheckbox.Checkbox === 'function', 'Checkbox 应为普通函数组件。');
  assertCondition(component.length === 1, `Checkbox 函数参数长度=${String(component.length)}，预期 1。`);
  assertCondition(component.render === undefined, 'Checkbox 应为普通函数组件而非 forwardRef 包装。');

  const optionalNative = requireOptionalNativeModule('ExpoCheckbox');
  assertCondition(optionalNative === null, 'ExpoCheckbox 应无原生模块注册（optional 应为 null）。');

  let threwMessage: string | null = null;
  try {
    requireNativeModule('ExpoCheckbox');
  } catch (error) {
    threwMessage = error instanceof Error ? error.message : String(error);
  }
  assertCondition(threwMessage !== null, 'requireNativeModule("ExpoCheckbox") 应抛出未找到原生模块错误。');

  return '导出精确为 Checkbox / default 且与伴生包恒等（普通函数组件 arity=1），零原生模块确认通过';
}

export default function CheckboxExportCase() {
  return <CheckboxCase spec={checkboxCases['F-01-001']} execute={execute} />;
}

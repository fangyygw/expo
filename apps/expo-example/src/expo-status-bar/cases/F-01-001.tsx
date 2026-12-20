import { requireOptionalNativeModule } from 'expo-modules-core';
import * as ExpoStatusBar from 'expo-status-bar';
import { StatusBarCase } from '../StatusBarCase';
import { statusBarCases } from '../config';
import { assertCondition } from '../helpers';

const EXPECTED_EXPORTS = ['StatusBar', 'setStatusBarHidden', 'setStatusBarStyle'] as const;
const REMOVED_DEPRECATED_EXPORTS = [
  'setStatusBarBackgroundColor',
  'setStatusBarNetworkActivityIndicatorVisible',
  'setStatusBarTranslucent',
] as const;
const TYPE_ONLY_NAMES = ['StatusBarAnimation', 'StatusBarProps', 'StatusBarStyle'] as const;

export function execute(): string {
  const logs: string[] = [];
  const mod = ExpoStatusBar as unknown as Record<string, unknown>;
  const keys = Object.keys(mod).sort();
  assertCondition(
    JSON.stringify(keys) === JSON.stringify(EXPECTED_EXPORTS),
    `运行时导出键为 ${JSON.stringify(keys)}，预期精确为 ${JSON.stringify(EXPECTED_EXPORTS)}。`
  );
  logs.push(`[1] 运行时导出键 = ${JSON.stringify(keys)}（预期 3 项，一致）`);

  assertCondition(typeof ExpoStatusBar.StatusBar === 'function', 'StatusBar 应为函数组件。');
  assertCondition(
    typeof ExpoStatusBar.StatusBar.setStyle === 'function',
    'StatusBar.setStyle 应为函数。'
  );
  assertCondition(
    typeof ExpoStatusBar.StatusBar.setHidden === 'function',
    'StatusBar.setHidden 应为函数。'
  );
  assertCondition(
    ExpoStatusBar.setStatusBarStyle === ExpoStatusBar.StatusBar.setStyle,
    'setStatusBarStyle 应与 StatusBar.setStyle 严格恒等。'
  );
  assertCondition(
    ExpoStatusBar.setStatusBarHidden === ExpoStatusBar.StatusBar.setHidden,
    'setStatusBarHidden 应与 StatusBar.setHidden 严格恒等。'
  );
  assertCondition(
    ExpoStatusBar.setStatusBarStyle.length === 2,
    `setStatusBarStyle.length=${String(ExpoStatusBar.setStatusBarStyle.length)}，预期 2。`
  );
  assertCondition(
    ExpoStatusBar.setStatusBarHidden.length === 2,
    `setStatusBarHidden.length=${String(ExpoStatusBar.setStatusBarHidden.length)}，预期 2。`
  );
  logs.push(
    `[2] 别名恒等与形参数校验：setStatusBarStyle === StatusBar.setStyle（arity=2），setStatusBarHidden === StatusBar.setHidden（arity=2）`
  );

  for (const name of REMOVED_DEPRECATED_EXPORTS) {
    assertCondition(!(name in mod) && mod[name] === undefined, `SDK 57 已删除 ${name}，不应存在。`);
  }
  logs.push(`[3] SDK 57 已移除旧 API 缺席校验：${REMOVED_DEPRECATED_EXPORTS.join(' / ')} 均不存在`);

  for (const typeName of TYPE_ONLY_NAMES) {
    assertCondition(!(typeName in mod), `纯类型名 ${typeName} 不应在运行时出现幽灵键。`);
  }
  logs.push(`[4] 纯 TS 类型零幽灵键校验：${TYPE_ONLY_NAMES.join(' / ')} 均无运行时键`);

  const nativeModule = requireOptionalNativeModule('ExpoStatusBar');
  assertCondition(nativeModule === null, 'expo-status-bar 应为零 Expo 原生模块，预期 ExpoStatusBar 为 null。');
  logs.push('[5] 原生模块检查：requireOptionalNativeModule("ExpoStatusBar") === null');

  logs.push('结论：导出面精确 3 项，静态方法与别名恒等，SDK 57 契约全部通过。');
  return logs.join('\n');
}

export default function StatusBarExportsCase() {
  return <StatusBarCase spec={statusBarCases['F-01-001']} execute={execute} />;
}

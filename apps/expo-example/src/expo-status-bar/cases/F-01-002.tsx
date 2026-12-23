import * as HarmonyStatusBar from '../../../compat/expo-status-bar';
import * as ExpoStatusBar from 'expo-status-bar';
import { Platform } from 'react-native';
import { StatusBarCase } from '../StatusBarCase';
import { statusBarCases } from '../config';
import { assertCondition, getRNStatusBarInternal } from '../helpers';

export function execute(): string {
  const logs: string[] = [];
  const harmonyMod = HarmonyStatusBar as Record<string, unknown>;
  const harmonyKeys = Object.keys(harmonyMod).sort();
  const upstreamKeys = Object.keys(ExpoStatusBar).sort();
  assertCondition(
    JSON.stringify(harmonyKeys) === JSON.stringify(upstreamKeys),
    `伴生门面导出 ${JSON.stringify(harmonyKeys)} 与 expo-status-bar ${JSON.stringify(upstreamKeys)} 不一致。`
  );
  assertCondition(
    harmonyMod.StatusBar === ExpoStatusBar.StatusBar
    && harmonyMod.setStatusBarStyle === ExpoStatusBar.setStatusBarStyle
    && harmonyMod.setStatusBarHidden === ExpoStatusBar.setStatusBarHidden,
    '本地状态栏兼容入口导出引用应与 expo-status-bar 一致。'
  );
  logs.push(`[1] 本地兼容入口导出键 = ${JSON.stringify(harmonyKeys)}（与 expo-status-bar 引用严格一致）`);

  const rnFace = getRNStatusBarInternal();
  assertCondition(typeof rnFace.setBarStyle === 'function', 'RN StatusBar.setBarStyle 缺失。');
  assertCondition(typeof rnFace.setHidden === 'function', 'RN StatusBar.setHidden 缺失。');
  assertCondition(rnFace.setBarStyle.length === 2, `RN setBarStyle.length=${String(rnFace.setBarStyle.length)}，预期 2。`);
  assertCondition(rnFace.setHidden.length === 2, `RN setHidden.length=${String(rnFace.setHidden.length)}，预期 2。`);
  assertCondition(Array.isArray(rnFace._propsStack), 'RN StatusBar._propsStack 应为数组。');
  logs.push(
    `[2] RN StatusBar 执行层方法就绪：setBarStyle(arity=2)、setHidden(arity=2)、_propsStack(len=${String(rnFace._propsStack.length)})`
  );

  if (Platform.OS !== 'ios') {
    assertCondition(
      typeof rnFace.currentHeight === 'number' && rnFace.currentHeight > 0,
      `RN StatusBar.currentHeight=${String(rnFace.currentHeight)}，预期正数（dp）。`
    );

    const defaultBg = rnFace._defaultProps.backgroundColor?.value;
    assertCondition(
      defaultBg !== undefined && defaultBg !== null && String(defaultBg).length > 0,
      `默认背景色为空：${String(defaultBg)}`
    );
    logs.push(`[3] 状态栏常量读数：currentHeight=${String(rnFace.currentHeight)} dp，默认背景色=${String(defaultBg)}`);
  } else {
    logs.push('[3] iOS 平台跳过 currentHeight 与 _defaultProps.backgroundColor 断言');
  }
  logs.push(`结论：伴生门面与 ${Platform.OS} React Native StatusBar 执行层全部就绪。`);

  return logs.join('\n');
}

export default function StatusBarLayerCase() {
  return <StatusBarCase spec={statusBarCases['F-01-002']} execute={execute} />;
}

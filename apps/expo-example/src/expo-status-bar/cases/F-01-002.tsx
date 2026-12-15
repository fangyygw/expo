import * as HarmonyStatusBar from '../../../compat/expo-status-bar';
import * as ExpoStatusBar from 'expo-status-bar';
import { StatusBarCase } from '../StatusBarCase';
import { statusBarCases } from '../config';
import { assertCondition, getRNStatusBarInternal } from '../helpers';

export function execute(): string {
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
    '本地状态栏兼容入口 导出引用应与 expo-status-bar 一致。'
  );

  const rnFace = getRNStatusBarInternal();
  assertCondition(typeof rnFace.setBarStyle === 'function', 'RN StatusBar.setBarStyle 缺失。');
  assertCondition(typeof rnFace.setHidden === 'function', 'RN StatusBar.setHidden 缺失。');
  assertCondition(rnFace.setBarStyle.length === 2, `RN setBarStyle.length=${String(rnFace.setBarStyle.length)}，预期 2。`);
  assertCondition(rnFace.setHidden.length === 2, `RN setHidden.length=${String(rnFace.setHidden.length)}，预期 2。`);
  assertCondition(Array.isArray(rnFace._propsStack), 'RN StatusBar._propsStack 应为数组。');
  assertCondition(
    typeof rnFace.currentHeight === 'number' && rnFace.currentHeight > 0,
    `RN StatusBar.currentHeight=${String(rnFace.currentHeight)}，预期正数（dp）。`
  );

  const defaultBg = rnFace._defaultProps.backgroundColor?.value;
  assertCondition(
    defaultBg !== undefined && defaultBg !== null && String(defaultBg).length > 0,
    `默认背景色为空：${String(defaultBg)}`
  );

  return `伴生门面与上游一致（${String(harmonyKeys.length)} 项）；RN 执行层就绪，currentHeight=${String(rnFace.currentHeight)} dp，默认背景色=${String(defaultBg)}`;
}

export default function StatusBarLayerCase() {
  return <StatusBarCase spec={statusBarCases['F-01-002']} execute={execute} />;
}

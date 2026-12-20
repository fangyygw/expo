import * as ExpoLinearGradient from 'expo-linear-gradient';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';
import { LinearGradientCase } from '../LinearGradientCase';
import { linearGradientCases } from '../config';
import {
  assertCondition,
  getLinearGradientNativeModule,
  getLinearGradientNativeViewManager,
} from '../helpers';

type HarmonyExpoGlobal = {
  getViewConfig?: (
    moduleName: string,
    viewName?: string
  ) => { validAttributes?: Record<string, boolean> } | null;
};

export function execute(): string {
  if (Platform.OS === 'web') {
    throw new CaseConditionError('此用例用于验证原生平台（iOS / Android / HarmonyOS）ExpoLinearGradient 模块。');
  }
  const logs: string[] = [];

  const nativeModule = getLinearGradientNativeModule();
  assertCondition(nativeModule !== null, '未检测到 ExpoLinearGradient 原生模块。');
  logs.push('[1/4] ExpoLinearGradient 原生模块注册正常');

  const nativeView = getLinearGradientNativeViewManager();
  assertCondition(nativeView != null, '未检测到 ExpoLinearGradient 原生视图管理器。');
  logs.push('[2/4] ExpoLinearGradient 原生视图管理器就绪');

  assertCondition(
    typeof ExpoLinearGradient.LinearGradient === 'function',
    '缺少 LinearGradient 组件导出。'
  );
  assertCondition(
    typeof ExpoLinearGradient.LinearGradient.prototype?.render === 'function',
    'LinearGradient 原型缺少 render 方法。'
  );
  logs.push('[3/4] JS 层导出 LinearGradient 类组件正常（含 render 方法）');

  const expoGlobal = (globalThis as { expo?: HarmonyExpoGlobal }).expo;
  const viewConfig = expoGlobal?.getViewConfig?.('ExpoLinearGradient');
  if (viewConfig?.validAttributes) {
    const attrs = Object.keys(viewConfig.validAttributes);
    const requiredProps =
      Platform.OS === 'ios'
        ? (['colors', 'locations', 'startPoint', 'endPoint'] as const)
        : (['colors', 'locations', 'startPoint', 'endPoint', 'borderRadii'] as const);
    for (const required of requiredProps) {
      assertCondition(
        Boolean(viewConfig.validAttributes[required]),
        `ExpoLinearGradient 原生视图缺少属性声明：${required}`
      );
    }
    logs.push(`[4/4] 原生视图属性注册完整：${attrs.join(', ')}`);
  } else {
    logs.push('[4/4] 视图配置校验跳过（非 Harmony 全局注册表）');
  }

  return logs.join('\n');
}

export default function LinearGradientExportsCase() {
  return <LinearGradientCase spec={linearGradientCases['F-01-001']} execute={execute} />;
}

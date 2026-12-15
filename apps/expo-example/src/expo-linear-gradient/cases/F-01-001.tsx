import * as ExpoLinearGradient from 'expo-linear-gradient';
import { LinearGradientCase } from '../LinearGradientCase';
import { linearGradientCases } from '../config';
import {
  assertCondition,
  getLinearGradientNativeModule,
  getLinearGradientNativeViewManager,
} from '../helpers';

export function execute(): string {
  const nativeModule = getLinearGradientNativeModule();
  assertCondition(nativeModule !== null, '未检测到 ExpoLinearGradient 原生模块。');

  const nativeView = getLinearGradientNativeViewManager();
  assertCondition(nativeView != null, '未检测到 ExpoLinearGradientView 原生视图管理器。');

  assertCondition(
    typeof ExpoLinearGradient.LinearGradient === 'function',
    '缺少 LinearGradient 组件导出。'
  );
  assertCondition(
    typeof ExpoLinearGradient.LinearGradient.prototype?.render === 'function',
    'LinearGradient 原型缺少 render 方法。'
  );

  return [
    'ExpoLinearGradient 原生模块注册正常',
    'ExpoLinearGradientView 原生视图管理器就绪',
    'JS 层导出 LinearGradient 组件正常',
  ].join('\n');
}

export default function LinearGradientExportsCase() {
  return <LinearGradientCase spec={linearGradientCases['F-01-001']} execute={execute} />;
}

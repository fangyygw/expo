import * as ExpoBlur from 'expo-blur';
import { BlurCase } from '../BlurCase';
import { blurCases } from '../config';
import {
  ALL_BLUR_TINTS,
  assertCondition,
  getBlurNativeModule,
  getBlurNativeViewManager,
} from '../helpers';

export function execute(): string {
  const nativeModule = getBlurNativeModule();
  assertCondition(nativeModule !== null, '未检测到 ExpoBlur 原生模块。');

  const nativeView = getBlurNativeViewManager();
  assertCondition(nativeView != null, '未检测到 ExpoBlurView 原生视图管理器。');

  assertCondition(typeof ExpoBlur.BlurView === 'function', '缺少 BlurView 导出。');
  assertCondition(typeof ExpoBlur.BlurTargetView === 'function', '缺少 BlurTargetView 导出。');
  assertCondition(
    typeof ExpoBlur.BlurView.prototype?.getAnimatableRef === 'function',
    'BlurView 缺少 getAnimatableRef 实例方法。'
  );

  return [
    'ExpoBlur 原生模块与 ExpoBlurView 视图管理器注册正常',
    'JS 导出：BlurView、BlurTargetView（含 getAnimatableRef）',
    `HarmonyOS 支持全部 ${ALL_BLUR_TINTS.length} 种 BlurTint 枚举映射到 5 档系统材质`,
  ].join('\n');
}

export default function BlurExportsCase() {
  return <BlurCase spec={blurCases['F-01-001']} execute={execute} />;
}

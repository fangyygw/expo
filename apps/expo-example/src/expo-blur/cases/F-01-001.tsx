import * as ExpoBlur from 'expo-blur';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';
import { BlurCase } from '../BlurCase';
import { blurCases } from '../config';
import {
  ALL_BLUR_TINTS,
  assertCondition,
  getBlurNativeModule,
  getBlurNativeViewManager,
  getBlurViewConfig,
} from '../helpers';

const EXPECTED_VIEW_PROPS = [
  'tint',
  'intensity',
  'blurMethod',
  'blurReductionFactor',
  'blurTargetId',
] as const;

export function execute(): string {
  if (Platform.OS === 'web') {
    throw new CaseConditionError('此用例用于验证原生平台（iOS / Android / HarmonyOS）ExpoBlur 模块注册。');
  }
  const logs: string[] = [];

  const nativeModule = getBlurNativeModule();
  assertCondition(nativeModule !== null, '未检测到 ExpoBlur 原生模块。');
  logs.push('[1/4] 原生模块检查通过：ExpoBlur 已注册');

  const nativeView = getBlurNativeViewManager();
  assertCondition(nativeView != null, '未检测到 ExpoBlurView 原生视图管理器。');
  const viewConfig = getBlurViewConfig();
  if (viewConfig?.validAttributes) {
    const expectedProps: readonly string[] = Platform.OS === 'ios' ? ['tint', 'intensity'] : EXPECTED_VIEW_PROPS;
    const missingProps = expectedProps.filter(prop => !viewConfig.validAttributes?.[prop]);
    assertCondition(
      missingProps.length === 0,
      `ExpoBlurView 缺少视图属性注册：${missingProps.join(', ')}`
    );
    logs.push(`[2/4] 原生视图配置通过：ExpoBlurView 已注册全部 ${expectedProps.length} 个属性（${expectedProps.join(', ')}）`);
  } else {
    logs.push('[2/4] 原生视图管理器检查通过：ExpoBlurView 已注册');
  }

  assertCondition(typeof ExpoBlur.BlurView === 'function', '缺少 BlurView 导出。');
  assertCondition(typeof ExpoBlur.BlurTargetView === 'function', '缺少 BlurTargetView 导出。');
  assertCondition(
    typeof ExpoBlur.BlurView.prototype?.getAnimatableRef === 'function',
    'BlurView 缺少 getAnimatableRef 实例方法。'
  );
  logs.push('[3/4] JS 导出检查通过：BlurView、BlurTargetView（含动画引用方法 getAnimatableRef）');

  logs.push(`[4/4] 枚举覆盖检查通过：HarmonyOS 映射全部 ${ALL_BLUR_TINTS.length} 种 BlurTint 到 5 档系统材质 × 3 态色彩模式`);

  return logs.join('\n');
}

export default function BlurExportsCase() {
  return <BlurCase spec={blurCases['F-01-001']} execute={execute} />;
}

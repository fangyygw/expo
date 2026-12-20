import * as ExpoGlassEffect from 'expo-glass-effect';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';
import { GlassEffectCase } from '../GlassEffectCase';
import { glassEffectCases } from '../config';
import {
  assertCondition,
  getGlassContainerManager,
  getGlassEffectNativeModule,
  getGlassViewManager,
} from '../helpers';

export function execute(): string {
  assertCondition(typeof ExpoGlassEffect.GlassView === 'function', '缺少 GlassView 导出。');
  assertCondition(typeof ExpoGlassEffect.GlassContainer === 'function', '缺少 GlassContainer 导出。');
  assertCondition(
    typeof ExpoGlassEffect.isLiquidGlassAvailable === 'function',
    '缺少 isLiquidGlassAvailable 导出。'
  );
  assertCondition(
    typeof ExpoGlassEffect.isGlassEffectAPIAvailable === 'function',
    '缺少 isGlassEffectAPIAvailable 导出。'
  );

  if (Platform.OS !== 'ios' && String(Platform.OS) !== 'harmony') {
    throw new CaseConditionError('expo-glass-effect 原生模块仅支持 iOS 与 HarmonyOS，Android / Web 使用普通 View 回退层。');
  }

  const nativeModule = getGlassEffectNativeModule();
  assertCondition(nativeModule !== null, '未检测到 ExpoGlassEffect 原生模块。');

  const glassViewManager = getGlassViewManager();
  assertCondition(glassViewManager != null, '未检测到 GlassView 原生视图管理器。');

  const glassContainerManager = getGlassContainerManager();
  assertCondition(glassContainerManager != null, '未检测到 GlassContainer 原生视图管理器。');

  return [
    'ExpoGlassEffect 原生模块注册正常',
    '原生视图管理器：GlassView、GlassContainer 均已就绪',
    'JS 导出：GlassView、GlassContainer、isLiquidGlassAvailable、isGlassEffectAPIAvailable',
  ].join('\n');
}

export default function GlassEffectExportsCase() {
  return <GlassEffectCase spec={glassEffectCases['F-01-001']} execute={execute} />;
}

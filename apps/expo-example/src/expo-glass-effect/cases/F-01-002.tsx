import { isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Platform } from 'react-native';
import { DataRow, Note, Tag } from '../../ui';
import { GlassEffectCase } from '../GlassEffectCase';
import { glassEffectCases } from '../config';
import { assertCondition, getGlassEffectNativeModule } from '../helpers';

export function execute(): string {
  if (Platform.OS === 'ios' || String(Platform.OS) === 'harmony') {
    assertCondition(getGlassEffectNativeModule() !== null, '未检测到 ExpoGlassEffect 原生模块。');
  }

  const results = Array.from({ length: 3 }, () => ({
    liquid: isLiquidGlassAvailable(),
    api: isGlassEffectAPIAvailable(),
  }));

  const first = results[0]!;
  for (const item of results) {
    assertCondition(
      typeof item.liquid === 'boolean' && item.liquid === first.liquid,
      `isLiquidGlassAvailable() 连续调用返回非布尔或不一致值：${String(item.liquid)}。`
    );
    assertCondition(
      typeof item.api === 'boolean' && item.api === first.api,
      `isGlassEffectAPIAvailable() 连续调用返回非布尔或不一致值：${String(item.api)}。`
    );
    if (Platform.OS !== 'ios') {
      assertCondition(
        item.liquid === false,
        `isLiquidGlassAvailable() 预期 false，实际 ${String(item.liquid)}。`
      );
      assertCondition(
        item.api === false,
        `isGlassEffectAPIAvailable() 预期 false，实际 ${String(item.api)}。`
      );
    }
  }

  return [
    `isLiquidGlassAvailable() 连续 3 次调用均返回 strict boolean ${String(first.liquid)}`,
    `isGlassEffectAPIAvailable() 连续 3 次调用均返回 strict boolean ${String(first.api)}`,
    Platform.OS === 'ios'
      ? '符合 iOS 运行时液态玻璃能力探测契约（iOS 26+ 为 true，旧版本为 false）'
      : Platform.OS === 'android'
        ? '符合 Android 诚实边界契约（Android 端为普通 View 回退，双探测返回 false）'
        : '符合 HarmonyOS 诚实边界契约（ArkUI 为滤镜近似，不伪装 iOS 26 原生液态玻璃能力）',
  ].join('\n');
}

export default function GlassAvailabilityCase() {
  const liquid = isLiquidGlassAvailable();
  const api = isGlassEffectAPIAvailable();

  return (
    <GlassEffectCase
      spec={glassEffectCases['F-01-002']}
      execute={execute}
      extraContent={(
        <>
          <DataRow
            label="isLiquidGlassAvailable()"
            value={<Tag tone={liquid ? 'success' : 'neutral'}>{String(liquid)}</Tag>}
          />
          <DataRow
            label="isGlassEffectAPIAvailable()"
            value={<Tag tone={api ? 'success' : 'neutral'}>{String(api)}</Tag>}
          />
          <Note>
            双探测恒为 false 属于上游跨平台一致语义（Android 同为 false），避免 expo-router 等框架错误触发 iOS 26 专属透明补丁。
          </Note>
        </>
      )}
    />
  );
}

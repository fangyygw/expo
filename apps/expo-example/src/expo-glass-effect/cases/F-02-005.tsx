import { GlassView } from 'expo-glass-effect';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { useCaseAction } from '../../validation/caseDriver';
import { GlassBackdropScene, GlassSpecPanel } from '../GlassEffectCase';
import { glassEffectCases } from '../config';
import { assertCondition, getGlassEffectNativeModule } from '../helpers';

export default function GlassInteractiveTouchCase() {
  const spec = glassEffectCases['F-02-005'];
  const { state, run } = useCaseResult();
  const [isInteractive, setIsInteractive] = useState(false);
  const [tapCount, setTapCount] = useState(0);
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  function handleInnerPress() {
    const nextTap = tapCount + 1;
    setTapCount(nextTap);
    void run(() => {
      if (Platform.OS !== 'ios' && String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('expo-glass-effect 原生玻璃视图仅支持 iOS 与 HarmonyOS，Android / Web 为普通 View 回退。');
      }
      assertCondition(getGlassEffectNativeModule() !== null, '未检测到 ExpoGlassEffect 原生模块。');
      assertCondition(
        layout !== null && layout.width > 0 && layout.height > 0,
        'GlassView 尚未完成有效非零尺寸布局。'
      );

      return [
        `GlassView 内子按钮触控透传成功（第 ${nextTap} 次点击）`,
        `当前 isInteractive=${String(isInteractive)}（安全接收无异常）`,
        `GlassView onLayout：${Math.round(layout.width)}×${Math.round(layout.height)}`,
      ].join('\n');
    });
  }

  useCaseAction(spec.action, false, handleInnerPress);

  return (
    <>
      <GlassSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <GlassBackdropScene height={248}>
          <GlassView
            glassEffectStyle="regular"
            isInteractive={isInteractive}
            style={styles.glassCard}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setLayout({ width, height });
            }}
          >
            <Text style={styles.cardTitle}>GlassView 内部交互区</Text>
            <Text style={styles.cardDesc}>
              isInteractive={String(isInteractive)} · 玻璃层 HitTestMode.None 保证点击直达子组件
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={handleInnerPress}
              style={({ pressed }) => [styles.innerButton, pressed && styles.innerButtonPressed]}
            >
              <Text style={styles.innerButtonText}>
                {spec.action}（已点击 {tapCount} 次）
              </Text>
            </Pressable>
          </GlassView>
        </GlassBackdropScene>

        <ActionRow>
          <ActionButton
            label={isInteractive ? '切换 isInteractive → false' : '切换 isInteractive → true'}
            tone="secondary"
            onPress={() => setIsInteractive(value => !value)}
          />
        </ActionRow>

        <DataRow label="isInteractive" value={String(isInteractive)} />
        <DataRow label="子组件点击计数" value={String(tapCount)} />
        <DataRow
          label="GlassView onLayout"
          value={layout ? `${Math.round(layout.width)}×${Math.round(layout.height)}` : '待测量'}
        />
        <Note>
          ArkUI 无系统级液态玻璃交互形变，isInteractive 作为兼容属性保留不抛错；请点击玻璃卡片内部的蓝色按钮验证触控透传。
        </Note>
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult state={state} expected={spec.expected} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  glassCard: {
    borderColor: 'rgba(255,255,255,0.4)',
    borderRadius: 16,
    borderWidth: 1,
    bottom: 18,
    gap: 10,
    left: 16,
    overflow: 'hidden',
    padding: 16,
    position: 'absolute',
    right: 16,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  cardDesc: {
    color: '#E5E7EB',
    fontSize: 12,
    lineHeight: 18,
  },
  innerButton: {
    alignItems: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  innerButtonPressed: {
    opacity: 0.85,
  },
  innerButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});

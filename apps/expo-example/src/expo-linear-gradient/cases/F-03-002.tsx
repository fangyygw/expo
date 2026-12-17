import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { GradientSpecPanel } from '../LinearGradientCase';
import { linearGradientCases } from '../config';
import { assertCondition, getLinearGradientNativeModule } from '../helpers';

const DITHER_VALUES: ReadonlyArray<boolean | undefined> = [true, false, undefined];

export default function LinearGradientTouchAndDitherCase() {
  const spec = linearGradientCases['F-03-002'];
  const { state, run } = useCaseResult();
  const [ditherIndex, setDitherIndex] = useState(0);
  const [tapCount, setTapCount] = useState(0);
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  const dither = DITHER_VALUES[ditherIndex];

  function handleInnerPress() {
    const nextTap = tapCount + 1;
    setTapCount(nextTap);
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 线性渐变触控透传与 dither 兼容性。');
      }
      assertCondition(getLinearGradientNativeModule() !== null, '未检测到 ExpoLinearGradient 原生模块。');
      assertCondition(
        layout !== null && layout.width > 0 && layout.height > 0,
        'LinearGradient 尚未完成有效非零尺寸布局。'
      );

      return [
        `LinearGradient 内子按钮触控透传成功（第 ${nextTap} 次点击）`,
        `当前 dither=${String(dither)}（Android 专属属性安全兼容无报错）`,
        `LinearGradient onLayout：${Math.round(layout.width)}×${Math.round(layout.height)}`,
      ].join('\n');
    });
  }

  return (
    <>
      <GradientSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <LinearGradient
          colors={['#1D4ED8', '#0EA5E9', '#10B981']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          dither={dither}
          style={styles.gradientCard}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            setLayout({ width, height });
          }}
        >
          <Text style={styles.cardTitle}>渐变卡片内部交互区</Text>
          <Text style={styles.cardDesc}>
            dither={String(dither)} · 原生 Canvas 配置 HitTestMode.None 不拦截子组件触摸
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
        </LinearGradient>

        <ActionRow>
          {DITHER_VALUES.map((val, idx) => (
            <ActionButton
              key={String(val)}
              label={`dither=${String(val)}`}
              tone={idx === ditherIndex ? 'primary' : 'secondary'}
              onPress={() => setDitherIndex(idx)}
            />
          ))}
        </ActionRow>

        <DataRow label="dither" value={String(dither)} />
        <DataRow label="子组件点击计数" value={String(tapCount)} />
        <DataRow
          label="LinearGradient onLayout"
          value={layout ? `${Math.round(layout.width)}×${Math.round(layout.height)}` : '待测量'}
        />
        <Note>
          dither 为 Android 专属抖动属性，在 HarmonyOS 上作为兼容空桩安全接收不生效；直接点击渐变内按钮即可完成触控透传校验。
        </Note>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={spec.expected} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  gradientCard: {
    borderRadius: 16,
    gap: 10,
    overflow: 'hidden',
    padding: 18,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  cardDesc: {
    color: '#F3F4F6',
    fontSize: 12,
    lineHeight: 18,
  },
  innerButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  innerButtonPressed: {
    opacity: 0.82,
  },
  innerButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});

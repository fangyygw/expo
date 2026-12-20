import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { DataRow, Note, Panel } from '../../ui';
import { GradientSpecPanel } from '../LinearGradientCase';
import { linearGradientCases } from '../config';
import { assertCondition, getLinearGradientNativeModule } from '../helpers';

export default function LinearGradientTouchCase() {
  const spec = linearGradientCases['F-03-002'];
  const { state, run } = useCaseResult();
  const [tapCount, setTapCount] = useState(0);
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  function handleInnerPress() {
    const nextTap = tapCount + 1;
    setTapCount(nextTap);
    void run(() => {
      assertCondition(getLinearGradientNativeModule() !== null, '未检测到 ExpoLinearGradient 原生模块。');
      assertCondition(
        layout !== null && layout.width > 0 && layout.height > 0,
        'LinearGradient 尚未完成有效非零尺寸布局。'
      );
      assertCondition(nextTap >= 1, '内部子按钮点击计数未递增。');

      return [
        `[1/2] 渐变内子按钮触控透传通过（HitTestMode.None，累计点击 ${nextTap} 次）`,
        `[2/2] LinearGradient onLayout 有效：${Math.round(layout.width)}×${Math.round(layout.height)}`,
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
          style={styles.gradientCard}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            setLayout({ width, height });
          }}
        >
          <Text style={styles.cardTitle}>渐变卡片内部交互区</Text>
          <Text style={styles.cardDesc}>
            原生渐变视图配置 HitTestMode.None，不应拦截内部子按钮的点击事件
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

        <DataRow label="子组件点击计数" value={String(tapCount)} />
        <DataRow
          label="LinearGradient onLayout"
          value={layout ? `${Math.round(layout.width)}×${Math.round(layout.height)}` : '待测量'}
        />
        <Note>
          直接点击渐变卡片内的黑色按钮，验证触控透传与布局尺寸后自动判定 PASS。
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

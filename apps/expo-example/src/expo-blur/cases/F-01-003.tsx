import { BlurView } from 'expo-blur';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { DataRow, Note, Panel } from '../../ui';
import { BlurBackdropScene, BlurSpecPanel, useBlurBackdrop } from '../BlurCase';
import { blurCases } from '../config';
import { assertCondition, getBlurNativeModule } from '../helpers';

export default function BlurTouchAndRefCase() {
  const spec = blurCases['F-01-003'];
  const { state, run } = useCaseResult();
  const { targetRef, blurProps } = useBlurBackdrop();
  const blurRef = useRef<BlurView>(null);
  const [tapCount, setTapCount] = useState(0);
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  function handleInnerPress() {
    const nextCount = tapCount + 1;
    setTapCount(nextCount);
    void run(() => {
      assertCondition(getBlurNativeModule() !== null, '未检测到 ExpoBlur 原生模块。');
      assertCondition(
        layout !== null && layout.width > 0 && layout.height > 0,
        'BlurView 尚未完成有效非零尺寸布局。'
      );
      assertCondition(nextCount >= 1, '内部子按钮点击计数未递增。');
      assertCondition(blurRef.current !== null, 'BlurView ref 为空。');
      const animatableRef = blurRef.current.getAnimatableRef();
      assertCondition(animatableRef != null, 'BlurView.getAnimatableRef() 返回空引用。');

      return [
        `[1/3] 触控透传通过：BlurView 内部按钮响应点击（累计 ${nextCount} 次）`,
        `[2/3] 布局检查通过：BlurView 尺寸 ${Math.round(layout.width)}×${Math.round(layout.height)}`,
        '[3/3] Ref 检查通过：BlurView ref 与 getAnimatableRef() 均返回非空引用',
      ].join('\n');
    });
  }

  return (
    <>
      <BlurSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <BlurBackdropScene targetRef={targetRef} height={240}>
          <BlurView
            {...blurProps}
            ref={blurRef}
            intensity={70}
            tint="systemMaterialDark"
            style={styles.blurCard}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setLayout({ width, height });
            }}
          >
            <Text style={styles.cardTitle}>毛玻璃内部交互区</Text>
            <Text style={styles.cardDesc}>
              模糊层配置 HitTestMode.None，不应阻塞此按钮的点击事件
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
          </BlurView>
        </BlurBackdropScene>

        <DataRow label="子组件点击计数" value={String(tapCount)} />
        <DataRow
          label="BlurView onLayout"
          value={layout ? `${Math.round(layout.width)}×${Math.round(layout.height)}` : '待测量'}
        />
        <Note>直接点击毛玻璃卡片内部的蓝色按钮以验证触控透传与 getAnimatableRef 引用有效性。</Note>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={spec.expected} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  blurCard: {
    borderColor: 'rgba(255,255,255,0.36)',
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

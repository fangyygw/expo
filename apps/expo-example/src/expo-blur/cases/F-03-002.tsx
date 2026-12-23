import { BlurTargetView, BlurView } from 'expo-blur';
import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { BlurBackdropScene, BlurSpecPanel } from '../BlurCase';
import { blurCases } from '../config';
import { assertCondition, getBlurNativeModule } from '../helpers';

export default function BlurTargetViewCase() {
  const spec = blurCases['F-03-002'];
  const { state, run } = useCaseResult();
  const targetRef = useRef<View | null>(null);
  const [targetLayout, setTargetLayout] = useState<{ width: number; height: number } | null>(null);
  const [blurLayout, setBlurLayout] = useState<{ width: number; height: number } | null>(null);

  function runTargetCheck() {
    void run(() => {
      assertCondition(getBlurNativeModule() !== null, '未检测到 ExpoBlur 原生模块。');
      assertCondition(
        targetLayout !== null && targetLayout.width > 0 && targetLayout.height > 0,
        'BlurTargetView 尚未完成有效非零尺寸布局。'
      );
      assertCondition(
        blurLayout !== null && blurLayout.width > 0 && blurLayout.height > 0,
        'BlurView 尚未完成有效非零尺寸布局。'
      );
      assertCondition(targetRef.current !== null, 'BlurTargetView ref 绑定为空。');

      return [
        `[1/3] BlurTargetView 容器渲染与布局通过：${Math.round(targetLayout.width)}×${Math.round(targetLayout.height)}`,
        `[2/3] 兄弟层 BlurView 叠加布局通过：${Math.round(blurLayout.width)}×${Math.round(blurLayout.height)}`,
        '[3/3] BlurTargetView ref 转发通过：targetRef.current 非空',
      ].join('\n');
    });
  }

  return (
    <>
      <BlurSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <View style={styles.sceneWrapper}>
          <BlurTargetView
            ref={targetRef}
            style={styles.targetContainer}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setTargetLayout({ width, height });
            }}
          >
            <BlurBackdropScene height={240} />
          </BlurTargetView>
          <BlurView
            blurTarget={Platform.OS === 'android' ? targetRef : undefined}
            blurMethod={Platform.OS === 'android' ? 'dimezisBlurView' : undefined}
            intensity={65}
            tint="default"
            style={styles.blurCard}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setBlurLayout({ width, height });
            }}
          >
            <Text style={styles.cardLabel}>CROSS-PLATFORM CONTAINER</Text>
            <Text style={styles.cardTitle}>BlurTargetView + 兄弟 BlurView</Text>
            <Text style={styles.cardMeta}>
              BlurTargetView 按跨平台标准容器渲染，与兄弟 BlurView 兼容共存
            </Text>
          </BlurView>
        </View>

        <ActionRow>
          <ActionButton label={spec.action} onPress={runTargetCheck} />
        </ActionRow>

        <DataRow
          label="BlurTargetView onLayout"
          value={targetLayout ? `${Math.round(targetLayout.width)}×${Math.round(targetLayout.height)}` : '待测量'}
        />
        <DataRow
          label="BlurView onLayout"
          value={blurLayout ? `${Math.round(blurLayout.width)}×${Math.round(blurLayout.height)}` : '待测量'}
        />
        <Note>
          BlurTargetView 在非 Android 平台（iOS / Web / HarmonyOS）作为跨平台标准 View 容器渲染，便于同一套 JSX 代码跨端复用。
        </Note>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={spec.expected} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  sceneWrapper: {
    position: 'relative',
  },
  targetContainer: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  blurCard: {
    borderColor: 'rgba(255,255,255,0.4)',
    borderRadius: 14,
    borderWidth: 1,
    bottom: 18,
    gap: 6,
    left: 16,
    overflow: 'hidden',
    padding: 16,
    position: 'absolute',
    right: 16,
  },
  cardLabel: {
    color: '#FFCC00',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  cardMeta: {
    color: '#F3F4F6',
    fontSize: 12,
  },
});

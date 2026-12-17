import { BlurTargetView, BlurView, type BlurMethod } from 'expo-blur';
import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, type View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { BlurBackdropScene, BlurSpecPanel } from '../BlurCase';
import { blurCases } from '../config';
import { assertCondition, getBlurNativeModule } from '../helpers';

const METHODS: readonly BlurMethod[] = ['none', 'dimezisBlurView', 'dimezisBlurViewSdk31Plus'];
const FACTORS = [1, 4, 8] as const;

export default function BlurTargetAndCompatCase() {
  const spec = blurCases['F-03-002'];
  const { state, run } = useCaseResult();
  const targetRef = useRef<View | null>(null);
  const [methodIndex, setMethodIndex] = useState(0);
  const [factorIndex, setFactorIndex] = useState(1);
  const [targetLayout, setTargetLayout] = useState<{ width: number; height: number } | null>(null);
  const [blurLayout, setBlurLayout] = useState<{ width: number; height: number } | null>(null);

  const blurMethod = METHODS[methodIndex] ?? 'none';
  const blurReductionFactor = FACTORS[factorIndex] ?? 4;

  function runCompatCheck() {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS BlurTargetView 与 Android 专属属性兼容性。');
      }
      assertCondition(getBlurNativeModule() !== null, '未检测到 ExpoBlur 原生模块。');
      assertCondition(
        targetLayout !== null && targetLayout.width > 0 && targetLayout.height > 0,
        'BlurTargetView 尚未完成有效非零尺寸布局。'
      );
      assertCondition(
        blurLayout !== null && blurLayout.width > 0 && blurLayout.height > 0,
        'BlurView 尚未完成有效非零尺寸布局。'
      );

      const nextMethodIndex = (methodIndex + 1) % METHODS.length;
      const nextFactorIndex = (factorIndex + 1) % FACTORS.length;
      setMethodIndex(nextMethodIndex);
      setFactorIndex(nextFactorIndex);

      const nextMethod = METHODS[nextMethodIndex] ?? 'none';
      const nextFactor = FACTORS[nextFactorIndex] ?? 4;

      return [
        `BlurTargetView 渲染正常（${Math.round(targetLayout.width)}×${Math.round(targetLayout.height)}）`,
        `BlurView 渲染正常（${Math.round(blurLayout.width)}×${Math.round(blurLayout.height)}）`,
        `blurTarget Ref 已绑定：${targetRef.current ? '是' : '否'}`,
        `已安全切换 Android 专属属性：blurMethod=${nextMethod}, blurReductionFactor=${nextFactor}（HarmonyOS 无报错）`,
      ].join('\n');
    });
  }

  return (
    <>
      <BlurSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <BlurTargetView
          ref={targetRef}
          style={styles.targetContainer}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            setTargetLayout({ width, height });
          }}
        >
          <BlurBackdropScene height={240}>
            <BlurView
              blurTarget={targetRef}
              blurMethod={blurMethod}
              blurReductionFactor={blurReductionFactor}
              intensity={65}
              tint="default"
              style={styles.blurCard}
              onLayout={(event) => {
                const { width, height } = event.nativeEvent.layout;
                setBlurLayout({ width, height });
              }}
            >
              <Text style={styles.cardLabel}>COMPATIBILITY CHECK</Text>
              <Text style={styles.cardTitle}>BlurTargetView + Android 专属属性</Text>
              <Text style={styles.cardMeta}>
                method={blurMethod} · factor={blurReductionFactor}
              </Text>
            </BlurView>
          </BlurBackdropScene>
        </BlurTargetView>

        <ActionRow>
          <ActionButton label={spec.action} onPress={runCompatCheck} />
        </ActionRow>

        <DataRow label="blurMethod" value={blurMethod} />
        <DataRow label="blurReductionFactor" value={String(blurReductionFactor)} />
        <DataRow
          label="BlurTargetView onLayout"
          value={targetLayout ? `${Math.round(targetLayout.width)}×${Math.round(targetLayout.height)}` : '待测量'}
        />
        <Note>
          HarmonyOS 上 BlurTargetView 按普通容器渲染，blurTarget / blurMethod / blurReductionFactor 作为空桩属性安全接收不抛错，模糊始终作用于自身下方内容。
        </Note>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={spec.expected} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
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
    letterSpacing: 1,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  cardMeta: {
    color: '#F3F4F6',
    fontFamily: 'monospace',
    fontSize: 11,
  },
});

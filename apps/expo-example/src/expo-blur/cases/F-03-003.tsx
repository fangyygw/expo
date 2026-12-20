import { BlurTargetView, BlurView, type BlurMethod } from 'expo-blur';
import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { BlurBackdropScene, BlurSpecPanel } from '../BlurCase';
import { blurCases } from '../config';
import { assertCondition, getBlurNativeModule } from '../helpers';

const METHODS: readonly BlurMethod[] = ['none', 'dimezisBlurView', 'dimezisBlurViewSdk31Plus'];
const FACTORS = [1, 4, 8] as const;

export default function BlurAndroidOnlyPropsCase() {
  const spec = blurCases['F-03-003'];
  const { state, run } = useCaseResult();
  const targetRef = useRef<View | null>(null);
  const [methodIndex, setMethodIndex] = useState(1);
  const [factorIndex, setFactorIndex] = useState(1);
  const [blurLayout, setBlurLayout] = useState<{ width: number; height: number } | null>(null);

  const blurMethod = METHODS[methodIndex] ?? 'dimezisBlurView';
  const blurReductionFactor = FACTORS[factorIndex] ?? 4;

  function checkPlatformSupport() {
    void run(() => {
      if (String(Platform.OS) === 'harmony') {
        assertCondition(getBlurNativeModule() !== null, '未检测到 ExpoBlur 原生模块。');
        assertCondition(
          blurLayout !== null && blurLayout.width > 0 && blurLayout.height > 0,
          '传入 Android 专属属性后 BlurView 未能正常完成布局。'
        );
        throw new CaseConditionError(
          `blurTarget、blurMethod 与 blurReductionFactor 为 Android 平台特有属性（@platform android），HarmonyOS 不适用。HarmonyOS 已安全忽略上述属性且无崩溃（BlurView 布局 ${Math.round(blurLayout.width)}×${Math.round(blurLayout.height)}）；在 HarmonyOS 上请直接使用 BlurView 的 intensity 与 tint 属性控制 ArkUI 原生背景模糊。`
        );
      }

      if (Platform.OS !== 'android') {
        throw new CaseConditionError(
          `blurTarget、blurMethod 与 blurReductionFactor 为 Android 平台特有属性（@platform android），当前平台（${Platform.OS}）不适用。`
        );
      }

      const nextMethodIndex = (methodIndex + 1) % METHODS.length;
      const nextFactorIndex = (factorIndex + 1) % FACTORS.length;
      setMethodIndex(nextMethodIndex);
      setFactorIndex(nextFactorIndex);
      return `Android 已切换 blurMethod=${METHODS[nextMethodIndex]}, blurReductionFactor=${FACTORS[nextFactorIndex]}`;
    });
  }

  return (
    <>
      <BlurSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <View style={styles.sceneWrapper}>
          <BlurTargetView ref={targetRef} style={styles.targetContainer}>
            <BlurBackdropScene height={220} />
          </BlurTargetView>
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
            <Text style={styles.cardLabel}>ANDROID-ONLY PROPS</Text>
            <Text style={styles.cardTitle}>blurTarget / blurMethod / blurReductionFactor</Text>
            <Text style={styles.cardMeta}>
              method={blurMethod} · factor={blurReductionFactor}
            </Text>
          </BlurView>
        </View>

        <ActionRow>
          <ActionButton label={spec.action} onPress={checkPlatformSupport} />
        </ActionRow>

        <DataRow label="平台标注" value="@platform android（HarmonyOS 不适用）" />
        <DataRow label="当前传入值" value={`blurMethod=${blurMethod}, blurReductionFactor=${blurReductionFactor}`} />
        <DataRow
          label="BlurView onLayout"
          value={blurLayout ? `${Math.round(blurLayout.width)}×${Math.round(blurLayout.height)}` : '待测量'}
        />
        <Note>
          上述 3 个属性仅用于 Android 平台；HarmonyOS 原生通过 ArkUI backgroundBlurStyle 实现背景模糊，传入时安全兼容不崩溃，本用例在 HarmonyOS 上应进入「条件不满足」。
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
    fontSize: 15,
    fontWeight: '800',
  },
  cardMeta: {
    color: '#F3F4F6',
    fontFamily: 'monospace',
    fontSize: 11,
  },
});

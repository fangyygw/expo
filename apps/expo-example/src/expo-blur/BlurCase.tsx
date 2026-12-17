import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../registry';
import { ActionButton, Panel } from '../ui';
import type { BlurCaseSpec } from './config';

export type { BlurCaseSpec };

export function BlurSpecPanel({ spec }: { spec: BlurCaseSpec }) {
  return (
    <Panel eyebrow="用例说明">
      <View style={blurSpecStyles.specBlock}>
        <Text style={blurSpecStyles.specHeading}>前置条件</Text>
        <Text style={blurSpecStyles.specText}>
          {spec.precondition ?? '已安装包含 expo-blur 原生模块的 HarmonyOS 示例应用。'}
        </Text>
      </View>
      <View style={blurSpecStyles.specBlock}>
        <Text style={blurSpecStyles.specHeading}>测试步骤</Text>
        <Text style={blurSpecStyles.specText}>
          {spec.steps ?? `点击「${spec.action}」，查看 Result。`}
        </Text>
      </View>
      <View style={blurSpecStyles.specBlock}>
        <Text style={blurSpecStyles.specHeading}>预期结果</Text>
        <Text style={blurSpecStyles.specText}>{spec.expected}</Text>
      </View>
    </Panel>
  );
}

export function BlurCase({
  spec,
  execute,
  manual = false,
  extraContent,
}: {
  spec: BlurCaseSpec;
  execute: () => Promise<string> | string;
  manual?: boolean;
  extraContent?: ReactNode;
}) {
  const { state, run } = useCaseResult();

  return (
    <>
      <BlurSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <ActionButton
          label={spec.action}
          disabled={state.phase === 'running'}
          onPress={() => void run(() => {
            if (String(Platform.OS) !== 'harmony') {
              throw new CaseConditionError('此用例用于验证 HarmonyOS 毛玻璃模糊实现。');
            }
            return execute();
          })}
        />
        {extraContent}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          expected={spec.expected}
          manual={manual}
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

export function BlurBackdropScene({
  theme = 'dark',
  height = 280,
  children,
}: {
  theme?: 'dark' | 'light';
  height?: number;
  children?: ReactNode;
}) {
  const isLight = theme === 'light';
  return (
    <View style={[blurSceneStyles.scene, isLight && blurSceneStyles.sceneLight, { height }]}>
      <View style={[blurSceneStyles.orb, blurSceneStyles.orbBlue]} />
      <View style={[blurSceneStyles.orb, blurSceneStyles.orbOrange]} />
      <View style={[blurSceneStyles.orb, blurSceneStyles.orbGreen]} />
      <View style={blurSceneStyles.stripeRow}>
        <View style={[blurSceneStyles.stripe, { backgroundColor: '#FF3B30' }]} />
        <View style={[blurSceneStyles.stripe, { backgroundColor: '#FFCC00' }]} />
        <View style={[blurSceneStyles.stripe, { backgroundColor: '#34C759' }]} />
        <View style={[blurSceneStyles.stripe, { backgroundColor: '#007AFF' }]} />
        <View style={[blurSceneStyles.stripe, { backgroundColor: '#AF52DE' }]} />
      </View>
      <Text style={[blurSceneStyles.backdropTitle, isLight && blurSceneStyles.backdropTitleLight]}>
        HARMONY BLUR
      </Text>
      <Text style={[blurSceneStyles.backdropSub, isLight && blurSceneStyles.backdropSubLight]}>
        0123456789 · 高对比网格与彩球背景
      </Text>
      {children}
    </View>
  );
}

export const blurSpecStyles = StyleSheet.create({
  specBlock: {
    gap: 4,
  },
  specHeading: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  specText: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 20,
  },
});

export const blurSceneStyles = StyleSheet.create({
  scene: {
    backgroundColor: '#1E2A36',
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  sceneLight: {
    backgroundColor: '#EEF2F8',
  },
  orb: {
    borderRadius: 90,
    height: 150,
    position: 'absolute',
    width: 150,
  },
  orbBlue: {
    backgroundColor: '#32ADE6',
    bottom: -36,
    right: -30,
  },
  orbOrange: {
    backgroundColor: '#FF6B35',
    right: 26,
    top: 28,
  },
  orbGreen: {
    backgroundColor: '#30D158',
    bottom: 24,
    left: -34,
  },
  stripeRow: {
    flexDirection: 'row',
    gap: 8,
    left: 16,
    position: 'absolute',
    right: 16,
    top: 84,
  },
  stripe: {
    borderRadius: 6,
    flex: 1,
    height: 16,
  },
  backdropTitle: {
    color: '#FFCC00',
    fontSize: 28,
    fontWeight: '900',
    left: 16,
    letterSpacing: -0.6,
    position: 'absolute',
    top: 18,
  },
  backdropTitleLight: {
    color: '#1D4ED8',
  },
  backdropSub: {
    color: '#E5E7EB',
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: '700',
    left: 16,
    position: 'absolute',
    top: 56,
  },
  backdropSubLight: {
    color: '#1F2937',
  },
});

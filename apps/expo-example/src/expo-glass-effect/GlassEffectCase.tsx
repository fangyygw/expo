import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../registry';
import { ActionButton, Panel } from '../ui';
import type { GlassEffectCaseSpec } from './config';

export type { GlassEffectCaseSpec };

export function GlassSpecPanel({ spec }: { spec: GlassEffectCaseSpec }) {
  return (
    <Panel eyebrow="用例说明">
      <View style={glassSpecStyles.specBlock}>
        <Text style={glassSpecStyles.specHeading}>前置条件</Text>
        <Text style={glassSpecStyles.specText}>
          {spec.precondition ?? '已安装包含 expo-glass-effect 原生模块的 HarmonyOS 示例应用。'}
        </Text>
      </View>
      <View style={glassSpecStyles.specBlock}>
        <Text style={glassSpecStyles.specHeading}>测试步骤</Text>
        <Text style={glassSpecStyles.specText}>
          {spec.steps ?? `点击「${spec.action}」，查看 Result。`}
        </Text>
      </View>
      <View style={glassSpecStyles.specBlock}>
        <Text style={glassSpecStyles.specHeading}>预期结果</Text>
        <Text style={glassSpecStyles.specText}>{spec.expected}</Text>
      </View>
    </Panel>
  );
}

export function GlassEffectCase({
  spec,
  execute,
  manual = false,
  extraContent,
}: {
  spec: GlassEffectCaseSpec;
  execute: () => Promise<string> | string;
  manual?: boolean;
  extraContent?: ReactNode;
}) {
  const { state, run } = useCaseResult();

  return (
    <>
      <GlassSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <ActionButton
          label={spec.action}
          disabled={state.phase === 'running'}
          onPress={() => void run(() => {
            if (String(Platform.OS) !== 'harmony') {
              throw new CaseConditionError('此用例用于验证 HarmonyOS 液态玻璃实现。');
            }
            return execute();
          })}
        />
        {extraContent}
      </Panel>
      <Panel eyebrow="Result">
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

export function GlassBackdropScene({
  height = 280,
  children,
}: {
  height?: number;
  children?: ReactNode;
}) {
  return (
    <View style={[glassSceneStyles.scene, { height }]}>
      <View style={[glassSceneStyles.orb, glassSceneStyles.orbBlue]} />
      <View style={[glassSceneStyles.orb, glassSceneStyles.orbOrange]} />
      <View style={[glassSceneStyles.orb, glassSceneStyles.orbPurple]} />
      <View style={glassSceneStyles.barRow}>
        <View style={[glassSceneStyles.bar, { backgroundColor: '#FF453A' }]} />
        <View style={[glassSceneStyles.bar, { backgroundColor: '#FFD60A' }]} />
        <View style={[glassSceneStyles.bar, { backgroundColor: '#30D158' }]} />
        <View style={[glassSceneStyles.bar, { backgroundColor: '#0A84FF' }]} />
      </View>
      <Text style={glassSceneStyles.backdropTitle}>LIQUID GLASS</Text>
      <Text style={glassSceneStyles.backdropSub}>HARMONYOS · BACKGROUND EFFECT</Text>
      {children}
    </View>
  );
}

export const glassSpecStyles = StyleSheet.create({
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

export const glassSceneStyles = StyleSheet.create({
  scene: {
    backgroundColor: '#1E2C3A',
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  orb: {
    borderRadius: 90,
    height: 160,
    position: 'absolute',
    width: 160,
  },
  orbBlue: {
    backgroundColor: '#32ADE6',
    bottom: -36,
    right: -30,
  },
  orbOrange: {
    backgroundColor: '#FF6B35',
    right: 22,
    top: 24,
  },
  orbPurple: {
    backgroundColor: '#AF52DE',
    bottom: 18,
    left: -32,
  },
  barRow: {
    flexDirection: 'row',
    gap: 8,
    left: 16,
    position: 'absolute',
    right: 16,
    top: 78,
  },
  bar: {
    borderRadius: 6,
    flex: 1,
    height: 18,
  },
  backdropTitle: {
    color: '#FFCC00',
    fontSize: 30,
    fontWeight: '900',
    left: 16,
    letterSpacing: -0.6,
    position: 'absolute',
    top: 16,
  },
  backdropSub: {
    color: '#D1D5DB',
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '700',
    left: 16,
    position: 'absolute',
    top: 54,
  },
});

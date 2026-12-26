import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, type CaseResultState } from '../registry';
import { Panel } from '../ui';
import type { GLCaseSpec } from './config';

export type { GLCaseSpec };

export function GLCaseLayout({
  spec,
  state,
  manual = false,
  ready,
  children,
}: {
  spec: GLCaseSpec;
  state: CaseResultState;
  manual?: boolean;
  ready?: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={glSpecStyles.specBlock}>
          <Text style={glSpecStyles.specHeading}>前置条件</Text>
          <Text style={glSpecStyles.specText}>
            {spec.precondition ?? '已安装包含 expo-gl 原生模块的示例应用（iOS / Android / HarmonyOS）。'}
          </Text>
        </View>
        <View style={glSpecStyles.specBlock}>
          <Text style={glSpecStyles.specHeading}>测试步骤</Text>
          <Text style={glSpecStyles.specText}>
            {spec.steps ?? `点击「${spec.action}」，查看 Result。`}
          </Text>
        </View>
        <View style={glSpecStyles.specBlock}>
          <Text style={glSpecStyles.specHeading}>预期结果</Text>
          <Text style={glSpecStyles.specText}>{spec.expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={spec.title}>
        {children}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          expected={spec.expected}
          manual={manual}
          ready={ready ?? state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

export const glSpecStyles = StyleSheet.create({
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

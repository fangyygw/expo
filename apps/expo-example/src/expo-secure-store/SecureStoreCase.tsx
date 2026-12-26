import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../registry';
import { ActionButton, Panel } from '../ui';
import type { SecureStoreCaseSpec } from './config';

export type { SecureStoreCaseSpec };

export function SecureStoreSpecPanel({ spec }: { spec: SecureStoreCaseSpec }) {
  return (
    <Panel eyebrow="用例说明">
      <View style={secureStoreSpecStyles.specBlock}>
        <Text style={secureStoreSpecStyles.specHeading}>前置条件</Text>
        <Text style={secureStoreSpecStyles.specText}>
          {spec.precondition ?? '已安装包含 expo-secure-store 原生模块的示例应用（支持 iOS / Android / HarmonyOS）。'}
        </Text>
      </View>
      <View style={secureStoreSpecStyles.specBlock}>
        <Text style={secureStoreSpecStyles.specHeading}>测试步骤</Text>
        <Text style={secureStoreSpecStyles.specText}>
          {spec.steps ?? `1. 点击「${spec.action}」。\n2. 观察下方步骤日志与 Result 结论。`}
        </Text>
      </View>
      <View style={secureStoreSpecStyles.specBlock}>
        <Text style={secureStoreSpecStyles.specHeading}>预期结果</Text>
        <Text style={secureStoreSpecStyles.specText}>{spec.expected}</Text>
      </View>
    </Panel>
  );
}

export function SecureStoreCase({
  spec,
  execute,
  manual = false,
  extraContent,
}: {
  spec: SecureStoreCaseSpec;
  execute: () => Promise<string> | string;
  manual?: boolean;
  extraContent?: ReactNode;
}) {
  const { state, run } = useCaseResult();

  return (
    <>
      <SecureStoreSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <ActionButton
          label={spec.action}
          disabled={state.phase === 'running'}
          onPress={() => void run(execute)}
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

export const secureStoreSpecStyles = StyleSheet.create({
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

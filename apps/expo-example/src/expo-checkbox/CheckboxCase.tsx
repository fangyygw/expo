import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../registry';
import { ActionButton, Panel } from '../ui';
import type { CheckboxCaseSpec } from './config';

export type { CheckboxCaseSpec };

export function CheckboxCase({
  spec,
  execute,
  manual = false,
  extraContent,
}: {
  spec: CheckboxCaseSpec;
  execute: () => Promise<string> | string;
  manual?: boolean;
  extraContent?: ReactNode;
}) {
  const { state, run } = useCaseResult();

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            {spec.precondition ?? '已安装包含本地复选框兼容入口的示例应用（iOS / Android / HarmonyOS）。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {spec.steps ?? `点击「${spec.action}」，查看 Result。`}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{spec.expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={spec.title}>
        {extraContent}
        <ActionButton
          label={spec.action}
          disabled={state.phase === 'running'}
          onPress={() => void run(() => execute())}
        />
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

export const checkboxSpecStyles = StyleSheet.create({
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

const styles = checkboxSpecStyles;

import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../registry';
import { ActionButton, Panel } from '../ui';
import type { FontCaseSpec } from './config';

export type { FontCaseSpec };

export function FontCase({ spec, execute, preview }: {
  spec: FontCaseSpec;
  execute: () => Promise<string> | string;
  preview?: ReactNode;
}) {
  const { state, run } = useCaseResult();
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            {spec.precondition ?? '已安装包含 Expo Font 原生模块的 HarmonyOS 示例应用。'}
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
        <ActionButton
          label={spec.action}
          disabled={state.phase === 'running'}
          onPress={() => void run(() => {
            if (String(Platform.OS) !== 'harmony') {
              throw new CaseConditionError('此用例用于验证 HarmonyOS 字体实现。');
            }
            return execute();
          })}
        />
        {state.phase === 'success' ? preview : null}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          expected={spec.expected}
          manual={preview !== undefined}
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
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

import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../registry';
import { ActionButton, Panel, palette } from '../ui';
import type { StatusBarCaseSpec } from './config';

export type { StatusBarCaseSpec };

export function StatusBarCase({
  spec,
  execute,
  manual = false,
  extraContent,
  showStepLog = true,
}: {
  spec: StatusBarCaseSpec;
  execute: () => Promise<string> | string;
  manual?: boolean;
  extraContent?: ReactNode;
  showStepLog?: boolean;
}) {
  const { state, run } = useCaseResult();

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            {spec.precondition ?? '已安装包含 expo-status-bar 的 HarmonyOS 示例应用。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {spec.steps ?? `1. 点击「${spec.action}」。\n2. 观察步骤日志并查看下方 Result 判定结果。`}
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
          onPress={() => void run(() => execute())}
        />
        {extraContent}
        {showStepLog ? (
          <View style={styles.logBox}>
            <Text style={styles.logTitle}>执行步骤日志</Text>
            <Text selectable style={styles.logText}>
              {state.output
                ? state.output
                : state.phase === 'running'
                  ? '正在执行测试步骤，请稍候…'
                  : `点击「${spec.action}」后，此处将展示每一步的入参、实际返回值与断言明细。`}
            </Text>
          </View>
        ) : null}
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

export const statusBarSpecStyles = StyleSheet.create({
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
  logBox: {
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 6,
    padding: 12,
  },
  logTitle: {
    color: palette.text,
    fontSize: 12,
    fontWeight: '700',
  },
  logText: {
    color: palette.muted,
    fontFamily: 'monospace',
    fontSize: 11,
    lineHeight: 17,
  },
});

const styles = statusBarSpecStyles;

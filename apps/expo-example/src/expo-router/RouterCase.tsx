import type { PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, type CaseResultState } from '../registry';
import { ActionButton, Panel, palette } from '../ui';

export type RouterCaseProps = PropsWithChildren<{
  title: string;
  precondition: string;
  steps: string[];
  expected: string;
  buttonLabel?: string;
  onRun?: () => void;
  state?: CaseResultState;
  manual?: boolean;
  ready?: boolean;
  logs?: string[];
  extraActions?: ReactNode;
  beforePanels?: ReactNode;
}>;

export function RouterCase({
  title,
  precondition,
  steps,
  expected,
  buttonLabel,
  onRun,
  state,
  manual = false,
  ready,
  logs,
  extraActions,
  beforePanels,
  children,
}: RouterCaseProps) {
  return (
    <>
      {beforePanels}
      <Panel eyebrow="用例说明">
        <View style={styles.section}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.body}>{precondition}</Text>
        </View>
        <View style={styles.section}>
          <Text style={styles.heading}>测试步骤</Text>
          {steps.map((step, index) => (
            <Text key={index} style={styles.body}>
              {step}
            </Text>
          ))}
        </View>
        <View style={styles.section}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.body}>{expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={title}>
        {children}
        {extraActions}
        {buttonLabel && onRun ? (
          <ActionButton
            label={buttonLabel}
            disabled={state?.phase === 'running'}
            onPress={onRun}
          />
        ) : null}
        {logs && logs.length > 0 ? (
          <View style={styles.logBox}>
            <Text style={styles.logTitle}>执行日志</Text>
            {logs.map((line, index) => (
              <Text key={index} selectable style={styles.logLine}>
                {line}
              </Text>
            ))}
          </View>
        ) : null}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          expected={expected}
          manual={manual}
          ready={ready ?? (manual ? state?.phase === 'success' : undefined)}
        />
      </Panel>
    </>
  );
}

export function formatStepLog(lines: string[]): string {
  return lines.join('\n');
}

const styles = StyleSheet.create({
  section: {
    gap: 4,
  },
  heading: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '700',
  },
  body: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  logBox: {
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: 1,
    gap: 4,
    padding: 12,
  },
  logTitle: {
    color: palette.text,
    fontSize: 12,
    fontWeight: '700',
  },
  logLine: {
    color: palette.text,
    fontSize: 12,
    lineHeight: 18,
  },
});

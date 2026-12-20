import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel, palette } from '../ui';
import type { LinkingCaseSpec } from './config';

export type { LinkingCaseSpec };

export function LinkingCase({
  spec,
  execute,
  statusRows,
  extraActions,
  manual,
  children,
}: {
  spec: LinkingCaseSpec;
  execute: () => Promise<string> | string;
  statusRows?: readonly { label: string; value: string }[];
  extraActions?: ReactNode;
  manual?: boolean;
  children?: ReactNode;
}) {
  const { state, run } = useCaseResult();
  const isManual = manual ?? spec.manual ?? false;

  return (
    <>
      <Panel eyebrow="用例说明">
        <DataRow label="对应公开 API" value={spec.api} />
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>{spec.precondition}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>{spec.steps}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{spec.expected}</Text>
        </View>
        {spec.note ? <Note>{spec.note}</Note> : null}
      </Panel>

      <Panel eyebrow="交互测试" title={spec.title}>
        {statusRows?.map((row) => (
          <DataRow key={row.label} label={row.label} value={row.value} />
        ))}
        <ActionRow>
          <ActionButton
            label={spec.action}
            disabled={state.phase === 'running'}
            onPress={() => void run(execute)}
          />
          {extraActions}
        </ActionRow>
        {children}
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          expected={spec.expected}
          manual={isManual}
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

export function StepLogBox({ lines }: { lines: readonly string[] }) {
  if (!lines.length) {
    return null;
  }
  return (
    <View style={styles.logBox}>
      <Text style={styles.logTitle}>执行步骤日志</Text>
      <Text selectable style={styles.logBody}>
        {lines.join('\n')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  specBlock: {
    gap: 4,
  },
  specHeading: {
    color: palette.text,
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
    color: palette.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  logBody: {
    color: palette.text,
    fontFamily: 'monospace',
    fontSize: 11,
    lineHeight: 17,
  },
});

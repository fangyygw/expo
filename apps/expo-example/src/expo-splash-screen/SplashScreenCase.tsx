import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../registry';
import { ActionButton, Panel, palette } from '../ui';
import type { SplashScreenCaseSpec } from './config';

export type { SplashScreenCaseSpec };

export function SplashScreenCase({
  spec,
  execute,
  manual = false,
  extraContent,
}: {
  spec: SplashScreenCaseSpec;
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
      </Panel>
      <Panel eyebrow="交互测试" title={spec.title}>
        <ActionButton
          label={spec.action}
          disabled={state.phase === 'running'}
          onPress={() => void run(() => execute())}
        />
        {extraContent}
        {state.output ? (
          <View style={styles.logBox}>
            <Text style={styles.logHeading}>步骤日志</Text>
            <Text selectable style={styles.logText}>{state.output}</Text>
          </View>
        ) : null}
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

export const splashSpecStyles = StyleSheet.create({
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
    borderWidth: 1,
    gap: 6,
    padding: 12,
  },
  logHeading: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  logText: {
    color: palette.text,
    fontSize: 12,
    lineHeight: 19,
  },
});

const styles = splashSpecStyles;

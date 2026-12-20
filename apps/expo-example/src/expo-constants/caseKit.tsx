import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Panel, palette } from '../ui';

export function describeValue(value: unknown): string {
  if (value === undefined) {
    return 'undefined';
  }
  if (typeof value === 'string') {
    return JSON.stringify(value);
  }
  try {
    const text = JSON.stringify(value);
    if (typeof text !== 'string') {
      return String(value);
    }
    return text.length > 160 ? text.slice(0, 157) + '...' : text;
  } catch {
    return String(value);
  }
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function SpecPanel({
  preconditions,
  steps,
  expected,
}: {
  preconditions: string;
  steps: readonly string[];
  expected: string;
}) {
  return (
    <Panel eyebrow="用例说明">
      <View style={styles.block}>
        <Text style={styles.heading}>前置条件</Text>
        <Text style={styles.text}>{preconditions}</Text>
      </View>
      <View style={styles.block}>
        <Text style={styles.heading}>测试步骤</Text>
        {steps.map((step, index) => (
          <Text key={step} style={styles.text}>
            {String(index + 1) + '. ' + step}
          </Text>
        ))}
      </View>
      <View style={styles.block}>
        <Text style={styles.heading}>预期结果</Text>
        <Text style={styles.text}>{'• ' + expected}</Text>
      </View>
    </Panel>
  );
}

export function StepLog({ lines, children }: { lines: readonly string[]; children?: ReactNode }) {
  if (lines.length === 0 && !children) {
    return null;
  }
  return (
    <View style={styles.logBox}>
      {lines.map((line, index) => (
        <Text key={String(index) + line} selectable style={styles.logLine}>
          {line}
        </Text>
      ))}
      {children}
    </View>
  );
}

export const caseStyles = StyleSheet.create({
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
  logBox: {
    backgroundColor: palette.surfaceRaised,
    borderRadius: 10,
    gap: 4,
    padding: 10,
  },
  logLine: { color: palette.text, fontFamily: 'monospace', fontSize: 11, lineHeight: 16 },
});

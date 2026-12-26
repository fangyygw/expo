import { StyleSheet, Text, View } from 'react-native';

import { palette } from '../ui';

export function StepLogBox({ logs }: { logs: string[] }) {
  if (logs.length === 0) {
    return null;
  }
  return (
    <View style={styles.logBox}>
      <Text style={styles.logTitle}>执行步骤日志</Text>
      {logs.map((line, index) => (
        <Text key={index} selectable style={styles.logLine}>
          {line}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  logBox: {
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
    padding: 12,
  },
  logTitle: {
    color: palette.muted,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 2,
  },
  logLine: {
    color: palette.text,
    fontFamily: 'monospace',
    fontSize: 11,
    lineHeight: 16,
  },
});

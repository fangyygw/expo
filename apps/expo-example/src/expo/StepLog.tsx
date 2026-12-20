import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { palette } from '../ui';

export type StepLogger = {
  lines: string[];
  log: (line: string) => void;
  reset: () => void;
};

/** Structured step log for the 交互测试 panel; lines are appended in execution order. */
export function useStepLog(): StepLogger {
  const buffer = useRef<string[]>([]);
  const [lines, setLines] = useState<string[]>([]);
  const log = useCallback((line: string) => {
    buffer.current = [...buffer.current, `${buffer.current.length + 1}. ${line}`];
    setLines(buffer.current);
  }, []);
  const reset = useCallback(() => {
    buffer.current = [];
    setLines([]);
  }, []);
  return { lines, log, reset };
}

export function StepLog({ lines, empty = '点击按钮后在此显示逐步执行日志。' }: {
  lines: string[];
  empty?: string;
}) {
  return (
    <View style={styles.box}>
      <Text style={styles.title}>步骤日志</Text>
      {lines.length === 0 ? (
        <Text style={styles.empty}>{empty}</Text>
      ) : (
        lines.map((line, index) => (
          <Text key={index} style={styles.line}>
            {line}
          </Text>
        ))
      )}
    </View>
  );
}

export function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

const styles = StyleSheet.create({
  box: { gap: 2, paddingVertical: 4 },
  title: { color: palette.text, fontSize: 12, fontWeight: '700' },
  empty: { color: palette.text, fontSize: 12, opacity: 0.6 },
  line: { color: palette.text, fontSize: 12, lineHeight: 18 },
});

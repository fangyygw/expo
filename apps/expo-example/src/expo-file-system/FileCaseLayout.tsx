import { Directory, Paths } from 'expo-file-system';
import { useRef, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../registry';
import { ActionButton, ActionRow, Panel, palette } from '../ui';

export function ExplanationPanel({
  precondition,
  steps,
  expected,
}: {
  precondition: string;
  steps: string[];
  expected: string[];
}) {
  return (
    <Panel eyebrow="用例说明">
      <View style={styles.block}>
        <Text style={styles.heading}>前置条件</Text>
        <Text style={styles.text}>{precondition}</Text>
      </View>
      <View style={styles.block}>
        <Text style={styles.heading}>测试步骤</Text>
        {steps.map((step, index) => (
          <Text key={index} style={styles.text}>
            {step}
          </Text>
        ))}
      </View>
      <View style={styles.block}>
        <Text style={styles.heading}>预期结果</Text>
        {expected.map((item, index) => (
          <Text key={index} style={styles.text}>
            • {item}
          </Text>
        ))}
      </View>
    </Panel>
  );
}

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

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined) {
    return 'null';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${bytes} B (${(bytes / 1024).toFixed(2)} KiB)`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${bytes} B (${(bytes / (1024 * 1024)).toFixed(2)} MiB)`;
  }
  return `${bytes} B (${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GiB)`;
}

export function shortUri(uri: string): string {
  const maxLen = 72;
  if (uri.length <= maxLen) {
    return uri;
  }
  return `${uri.slice(0, 32)}...${uri.slice(uri.length - 36)}`;
}

export function makeLogger(setLogs?: (updater: (prev: string[]) => string[]) => void) {
  const entries: string[] = [];
  const log = (message: string) => {
    const line = `${entries.length + 1}. ${message}`;
    entries.push(line);
    if (setLogs) {
      setLogs(() => [...entries]);
    }
  };
  return {
    log,
    entries,
    text: () => entries.join('\n'),
  };
}

export type CaseLog = (message: string) => void;

/** Throws a descriptive assertion error (shown as FAIL in Result). */
export function check(ok: unknown, message: string): asserts ok {
  if (!ok) {
    throw new Error(message);
  }
}

/** Throws CaseConditionError when the sandboxed native file system is unavailable (web). */
export function requireNativeFileSystem() {
  if (Platform.OS === 'web') {
    throw new CaseConditionError('需要支持沙箱文件系统的原生设备（Web 端不适用）。');
  }
}

/** Creates a unique temporary directory in the cache, runs `body`, and always cleans it up. */
export async function withTempDirectory<T>(
  caseId: string,
  log: CaseLog,
  body: (root: Directory) => Promise<T> | T
): Promise<T> {
  requireNativeFileSystem();
  const root = new Directory(Paths.cache, `expo-example-${caseId.toLowerCase()}-${Date.now()}`);
  root.create({ intermediates: true });
  log(`创建临时目录：${shortUri(root.uri)}`);
  try {
    return await body(root);
  } finally {
    if (root.exists) {
      root.delete();
    }
    log(`清理临时目录：exists=${root.exists}`);
  }
}

/** Rejects after `ms` milliseconds so network cases never hang forever. */
export function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} 超时（${ms} ms），请检查网络`)), ms);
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

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Public HTTP test endpoints shared by the network cases. */
export const TEST_ENDPOINTS = {
  bytes: (count: number) => `https://httpbin.org/bytes/${count}?seed=57`,
  post: 'https://httpbin.org/post',
  put: 'https://httpbin.org/put',
  status404: 'https://httpbin.org/status/404',
  largeRange: 'https://speed.cloudflare.com/__down?bytes=3145728',
};

export type FileApiCaseProps = {
  /** Panel title in 交互测试. */
  title: string;
  precondition: string;
  steps: string[];
  expected: string;
  /** Button label, also used by the automated case driver. */
  actionLabel: string;
  /** Runs the case; log every meaningful step, throw on failure, return a short summary. */
  verify: (log: CaseLog) => Promise<string> | string;
  /** Set when the result additionally needs a human check after the programmatic assertions. */
  manual?: boolean;
  /** Extra preview UI rendered in 交互测试 above the step log. */
  children?: ReactNode;
  extraActions?: ReactNode;
};

/**
 * Shared 3-panel layout (用例说明 / 交互测试 + 步骤日志 / Result) for expo-file-system cases.
 */
export function FileApiCase({
  title,
  precondition,
  steps,
  expected,
  actionLabel,
  verify,
  manual = false,
  children,
  extraActions,
}: FileApiCaseProps) {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);
  const ran = useRef(false);

  function start() {
    ran.current = true;
    const logger = makeLogger(setLogs);
    setLogs([]);
    void run(async () => {
      logger.log(`开始执行（平台：${Platform.OS}）`);
      try {
        const summary = await verify(logger.log);
        logger.log(`断言通过：${summary}`);
        return `${summary}\n${logger.text()}`;
      } catch (error) {
        logger.log(`${error instanceof CaseConditionError ? '条件不满足' : '失败'}：${errorMessage(error)}`);
        throw error;
      }
    });
  }

  return (
    <>
      <ExplanationPanel precondition={precondition} steps={steps} expected={[expected]} />
      <Panel eyebrow="交互测试" title={title}>
        <ActionRow>
          <ActionButton
            label={actionLabel}
            disabled={state.phase === 'running'}
            onPress={start}
          />
          {extraActions}
        </ActionRow>
        {children}
        <StepLogBox logs={logs} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          expected={expected}
          manual={manual && state.phase === 'success'}
          ready={ran.current}
        />
      </Panel>
    </>
  );
}

export const caseStyles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
  hint: { color: palette.muted, fontSize: 12, lineHeight: 18 },
});

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
  logBox: {
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
    padding: 12,
  },
  logTitle: { color: palette.muted, fontSize: 11, fontWeight: '700', marginBottom: 2 },
  logLine: { color: palette.text, fontFamily: 'monospace', fontSize: 11, lineHeight: 16 },
});

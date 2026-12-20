import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { createPermissionHook, PermissionStatus, type PermissionResponse } from 'expo-modules-core';
import { waitForDemoSignal } from '../../expo/waitForDemoSignal';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const useDemoPermission = createPermissionHook({
  getMethod: async (): Promise<PermissionResponse> => ({
    status: PermissionStatus.UNDETERMINED,
    granted: false,
    canAskAgain: true,
    expires: 'never',
  }),
  requestMethod: async (): Promise<PermissionResponse> => ({
    status: PermissionStatus.GRANTED,
    granted: true,
    canAskAgain: true,
    expires: 'never',
  }),
});

const expected = 'PermissionStatus 枚举完整，请求结果和 Hook 回显都为 granted。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [permission, request] = useDemoPermission();
  const [log, setLog] = useState<string[]>([]);
  const snapshot = useRef(permission?.status);

  useEffect(() => {
    snapshot.current = permission?.status;
  }, [permission]);

  async function verify() {
    const initialStatus = snapshot.current ?? 'undefined';
    const requested = await request();
    assertResult(
      PermissionStatus.GRANTED === 'granted' &&
        PermissionStatus.UNDETERMINED === 'undetermined' &&
        PermissionStatus.DENIED === 'denied',
      'PermissionStatus 枚举值异常'
    );
    assertResult(
      requested.granted && requested.status === PermissionStatus.GRANTED,
      '请求结果与样本不符'
    );
    await waitForDemoSignal(
      () => snapshot.current === PermissionStatus.GRANTED,
      'Hook 未回显已授权'
    );
    const entries = [
      `1. 初始 Hook 状态：${initialStatus}`,
      `2. 调用 request() -> status=${requested.status}, granted=${String(requested.granted)}`,
      `3. Hook 回显状态：${snapshot.current}`,
    ];
    setLog(entries);
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>权限响应由本页测试函数提供，无需系统权限。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「创建并验证权限 Hook」。</Text>
          <Text style={styles.text}>2. 查看交互测试步骤日志与 Result 自动判定。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="创建并验证权限 Hook">
        <DataRow label="Hook 当前状态" value={permission?.status ?? '等待查询'} />
        {log.length > 0 ? (
          <View style={styles.logBox}>
            {log.map((line, index) => (
              <Text key={`${index}-${line}`} selectable style={styles.logText}>
                {line}
              </Text>
            ))}
          </View>
        ) : null}
        <ActionButton
          label="创建并验证权限 Hook"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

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
    padding: 10,
  },
  logText: { color: palette.text, fontFamily: 'monospace', fontSize: 11, lineHeight: 16 },
});

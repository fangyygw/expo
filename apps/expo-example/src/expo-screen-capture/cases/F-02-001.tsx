import { CaseConditionError, CaseResult, useCaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ActionButton, ActionRow, DataRow, Panel } from '../../ui';

function HookListener({ onScreenshot }: { onScreenshot: () => void }) {
  ScreenCapture.useScreenshotListener(onScreenshot);
  return <DataRow label="Hook 监听" value="已挂载" />;
}

export default function ScreenshotListenerCase() {
  const subscription = useRef<ScreenCapture.Subscription | null>(null);
  const { state, run } = useCaseResult();
  const [listening, setListening] = useState(false);
  const [hook, setHook] = useState(false);
  const [manualEvents, setManualEvents] = useState(0);
  const [hookEvents, setHookEvents] = useState(0);
  const onHookScreenshot = useCallback(() => setHookEvents(value => value + 1), []);

  useEffect(() => () => subscription.current?.remove(), []);

  async function ensureReady() {
    if (!(await ScreenCapture.isAvailableAsync()) || !(await ScreenCapture.getPermissionsAsync()).granted) {
      throw new CaseConditionError('当前平台无截图能力或未授予截图检测权限。');
    }
  }

  async function toggleManual() {
    await ensureReady();
    if (subscription.current) {
      ScreenCapture.removeScreenshotListener(subscription.current);
      subscription.current = null;
      setListening(false);
      return `已移除手动监听（当前手动计数 ${manualEvents}，Hook 计数 ${hookEvents}）。`;
    }
    subscription.current = ScreenCapture.addScreenshotListener(() => setManualEvents(value => value + 1));
    setListening(true);
    return `已添加手动监听（当前手动计数 ${manualEvents}，Hook 计数 ${hookEvents}），请执行系统截图观察计数变化。`;
  }

  async function toggleHook() {
    await ensureReady();
    const next = !hook;
    setHook(next);
    return next
      ? `已挂载监听 Hook（当前手动计数 ${manualEvents}，Hook 计数 ${hookEvents}），请执行系统截图观察计数变化。`
      : `已卸载监听 Hook（当前手动计数 ${manualEvents}，Hook 计数 ${hookEvents}）。`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>系统截图可用，未启用隐私保护，并已具备截图检测权限。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 点击「添加手动监听」和「挂载监听 Hook」。\n2. 执行一次系统截图，观察「手动事件次数」与「Hook 事件次数」均 +1。\n3. 移除其中一个监听后再次截图，确认被移除监听不再增加、保留监听继续 +1。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>两个监听同时启用时均计数，移除后的监听停止计数。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="截图订阅">
        <DataRow label="手动事件次数" value={String(manualEvents)} />
        <DataRow label="Hook 事件次数" value={String(hookEvents)} />
        {hook && <HookListener onScreenshot={onHookScreenshot} />}
        <ActionRow>
          <ActionButton
            label={listening ? '移除手动监听' : '添加手动监听'}
            disabled={state.phase === 'running'}
            onPress={() => void run(toggleManual)}
          />
          <ActionButton
            label={hook ? '卸载监听 Hook' : '挂载监听 Hook'}
            disabled={state.phase === 'running'}
            onPress={() => void run(toggleHook)}
          />
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected="两个监听启用时都计数，移除的监听停止计数。"
          state={state}
          manual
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

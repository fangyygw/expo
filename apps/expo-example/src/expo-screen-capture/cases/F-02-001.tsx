import { CaseResult, useCaseResult } from '@/src/registry';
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

  function toggle() {
    if (subscription.current) {
      ScreenCapture.removeScreenshotListener(subscription.current);
      subscription.current = null;
      setListening(false);
      return '已移除手动监听。';
    }
    subscription.current = ScreenCapture.addScreenshotListener(() => setManualEvents(value => value + 1));
    setListening(true);
    return '已添加手动监听。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>系统截图可用，并已处理所需权限。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>启用手动监听和 Hook，截图后移除其中一个并再截图。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>两个监听启用时都计数，移除的监听停止计数。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="截图订阅">
        <DataRow label="手动事件次数" value={String(manualEvents)} />
        <DataRow label="Hook 事件次数" value={String(hookEvents)} />
        {hook && <HookListener onScreenshot={onHookScreenshot} />}
        <ActionRow>
          <ActionButton label={listening ? '移除手动监听' : '添加手动监听'} onPress={() => void run(toggle)} />
          <ActionButton label={hook ? '卸载监听 Hook' : '挂载监听 Hook'} onPress={() => setHook(value => !value)} />
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="两个监听启用时都计数，移除的监听停止计数。" state={state} manual />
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

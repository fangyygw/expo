import { CaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import * as Orientation from 'expo-screen-orientation';
import { useEffect, useRef, useState } from 'react';

import { ActionButton, DataRow, Panel } from '../../ui';

export default function OrientationListenerCase() {
  const subscription = useRef<ReturnType<typeof Orientation.addOrientationChangeListener> | null>(null);
  const [listening, setListening] = useState(false);
  const [events, setEvents] = useState(0);
  const [latest, setLatest] = useState('尚无事件');

  useEffect(() => () => subscription.current?.remove(), []);

  function toggle() {
    if (subscription.current) {
      subscription.current.remove();
      subscription.current = null;
      setListening(false);
      return;
    }
    subscription.current = Orientation.addOrientationChangeListener(event => {
      setEvents(value => value + 1);
      setLatest(Orientation.Orientation[event.orientationInfo.orientation]);
    });
    setListening(true);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>设备已打开自动旋转。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>添加监听，在横竖屏之间切换；移除监听后再切换。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>订阅后方向与计数随事件更新，移除后计数保持不变。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="方向事件">
        <DataRow label="事件次数" value={String(events)} />
        <DataRow label="最近方向" value={latest} />
        <ActionButton label={listening ? '移除监听' : '添加监听'} onPress={toggle} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="订阅后方向与计数随事件更新，移除后计数保持不变。" manual />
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

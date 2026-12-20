import { CaseConditionError, CaseResult, useCaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import * as Orientation from 'expo-screen-orientation';
import { useEffect, useRef, useState } from 'react';

import { ActionButton, ActionRow, DataRow, Panel } from '../../ui';

export default function OrientationListenerCase() {
  const subscription = useRef<ReturnType<typeof Orientation.addOrientationChangeListener> | null>(null);
  const { state, run } = useCaseResult();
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

  async function verifyAutoRotationEvent() {
    const previous = await Orientation.getOrientationLockAsync();
    const current = await Orientation.getOrientationAsync();
    const target =
      current === Orientation.Orientation.LANDSCAPE_LEFT ||
      current === Orientation.Orientation.LANDSCAPE_RIGHT
        ? Orientation.OrientationLock.PORTRAIT_UP
        : Orientation.OrientationLock.LANDSCAPE_LEFT;

    const received: string[] = [];
    const sub = Orientation.addOrientationChangeListener(event => {
      const name = Orientation.Orientation[event.orientationInfo.orientation];
      received.push(`${name}(lock=${Orientation.OrientationLock[event.orientationLock]})`);
      setEvents(value => value + 1);
      setLatest(name);
    });
    let removedHits = 0;
    try {
      await Orientation.lockAsync(target);
      const deadline = Date.now() + 4000;
      while (received.length === 0 && Date.now() < deadline) {
        await new Promise(resolve => setTimeout(resolve, 150));
      }
      if (received.length === 0) {
        throw new CaseConditionError('未观察到窗口方向变化事件（设备可能处于自由窗口或锁定旋转环境）。');
      }
      sub.remove();
      const countAfterRemove = received.length;
      const restoreTarget =
        target === Orientation.OrientationLock.LANDSCAPE_LEFT
          ? Orientation.OrientationLock.PORTRAIT_UP
          : Orientation.OrientationLock.LANDSCAPE_LEFT;
      await Orientation.lockAsync(restoreTarget);
      await new Promise(resolve => setTimeout(resolve, 500));
      removedHits = received.length - countAfterRemove;
      if (removedHits !== 0) {
        throw new Error(`移除监听后仍收到 ${removedHits} 次事件。`);
      }
      return `收到方向事件 ${received.length} 次（${received.join(', ')}），移除监听后新增 0 次，并已恢复原策略。`;
    } finally {
      sub.remove();
      if (previous === Orientation.OrientationLock.DEFAULT) {
        await Orientation.unlockAsync();
      } else if (await Orientation.supportsOrientationLockAsync(previous)) {
        await Orientation.lockAsync(previous);
      } else {
        await Orientation.unlockAsync();
      }
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>全屏窗口下运行（手动测试时需在系统设置打开自动旋转）。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 点击「自动触发旋转验证」，程序自动订阅、旋转窗口并校验退订后不再触发，结束后恢复原策略。\n2. 也可点击「添加监听」后手动旋转设备，再点击「移除监听」确认计数停止。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>订阅后方向与计数随事件更新，移除后计数保持不变，Result 自动判定 PASS。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="方向事件">
        <DataRow label="事件次数" value={String(events)} />
        <DataRow label="最近方向" value={latest} />
        <ActionRow>
          <ActionButton
            label="自动触发旋转验证"
            disabled={state.phase === 'running'}
            onPress={() => void run(verifyAutoRotationEvent)}
          />
          <ActionButton
            label={listening ? '移除监听' : '添加监听'}
            disabled={state.phase === 'running'}
            onPress={toggle}
          />
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="订阅后方向与计数随事件更新，移除后计数保持不变。" state={state} />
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

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SharedObject } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected =
  'SharedObject 与 globalThis.expo.SharedObject 一致，事件订阅/派发/移除/观察生命周期及 release() 幂等调用均正常。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const started: string[] = [];
    const stopped: string[] = [];
    const values: number[] = [];
    let releasedCount = 0;

    class DemoSharedObject extends SharedObject<{ changed: (n: number) => void }> {
      override startObserving(event: 'changed') {
        started.push(event);
      }
      override stopObserving(event: 'changed') {
        stopped.push(event);
      }
      override release() {
        releasedCount += 1;
        super.release();
      }
    }

    const obj = new DemoSharedObject();
    const listener = (n: number) => values.push(n);
    obj.addListener('changed', listener);
    obj.emit('changed', 10);
    const countOne = obj.listenerCount('changed');
    obj.removeListener('changed', listener);
    const countZero = obj.listenerCount('changed');
    obj.addListener('changed', () => {});
    obj.removeAllListeners('changed');
    obj.release();
    obj.release();

    const entries = [
      `1. SharedObject === globalThis.expo.SharedObject: ${String(SharedObject === globalThis.expo.SharedObject)}`,
      `2. emit('changed', 10) -> [${values.join(', ')}]`,
      `3. listenerCount: ${countOne} -> ${countZero} -> ${obj.listenerCount('changed')}`,
      `4. start/stopObserving: [${started.join(', ')}] / [${stopped.join(', ')}]`,
      `5. 连续两次 release() 调用计数 -> ${releasedCount}`,
    ];
    setLog(entries);
    assertResult(SharedObject === globalThis.expo.SharedObject, 'SharedObject 导出与全局引用不一致');
    assertResult(
      values.join(',') === '10' &&
        countOne === 1 &&
        countZero === 0 &&
        obj.listenerCount('changed') === 0,
      'SharedObject 事件行为异常'
    );
    assertResult(
      started.join(',') === 'changed,changed' && stopped.join(',') === 'changed,changed',
      'SharedObject 观察回调异常'
    );
    assertResult(releasedCount === 2, 'SharedObject.release() 未正常执行');
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>直接使用导出的 SharedObject 基类创建内存子类实例，无需系统权限。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「验证 SharedObject 事件与释放」。</Text>
          <Text style={styles.text}>2. 查看事件投递、监听计数、观察回调与 release() 调用结果。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="SharedObject 事件与 release()">
        <DataRow label="已执行步骤" value={log.length > 0 ? `${log.length} 步` : '未执行'} />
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
          label="验证 SharedObject 事件与释放"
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

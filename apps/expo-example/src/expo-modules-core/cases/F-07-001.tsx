import { useState } from 'react';
import { Platform as RNPlatform, StyleSheet, Text, View } from 'react-native';
import { LegacyEventEmitter, NativeModule } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected =
  '传入带 __expo_module_name__ 的新模块时直接透传原实例；传入旧式模块时支持 addListener/emit/removeSubscription/removeAllListeners，监听数归零。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    class ModernModule extends NativeModule {
      __expo_module_name__ = 'DemoModernModule';
    }
    const modern = new ModernModule();
    const passthrough = new LegacyEventEmitter(
      modern as unknown as ConstructorParameters<typeof LegacyEventEmitter>[0]
    );

    let startCount = 0;
    let stopCount = 0;
    const legacyModule = {
      startObserving: () => {
        startCount += 1;
      },
      stopObserving: () => {
        stopCount += 1;
      },
      addListener: () => {},
      removeListeners: () => {},
    };
    const emitter = new LegacyEventEmitter(legacyModule);
    const values: number[] = [];
    const subA = emitter.addListener<number>('tick', (value) => values.push(value));
    const subB = emitter.addListener<number>('tick', (value) => values.push(value * 2));
    emitter.emit('tick', 21);
    const countBeforeRemove = emitter._listenerCount;
    emitter.removeSubscription(subA);
    emitter.removeSubscription(subA);
    const countAfterSubA = emitter._listenerCount;
    emitter.removeAllListeners('tick');
    const countAfterAll = emitter._listenerCount;
    emitter.emit('tick', 99);

    const isIos = RNPlatform.OS === 'ios';
    const entries = [
      `1. 新模块透传一致：${String((passthrough as unknown) === modern)}`,
      `2. emit('tick', 21) -> [${values.join(', ')}]`,
      `3. _listenerCount: ${countBeforeRemove} -> ${countAfterSubA} -> ${countAfterAll}`,
      `4. startObserving=${startCount}, stopObserving=${stopCount} (ios=${String(isIos)})`,
    ];
    setLog(entries);

    assertResult(
      (passthrough as unknown) === modern,
      'LegacyEventEmitter 未透传新版 NativeModule 实例'
    );
    assertResult(
      values.join(',') === '21,42',
      `LegacyEventEmitter 事件投递异常：${values.join(',')}`
    );
    assertResult(
      countBeforeRemove === 2 && countAfterSubA === 1 && countAfterAll === 0,
      'LegacyEventEmitter 监听计数异常'
    );
    if (!isIos) {
      assertResult(
        startCount === 1 && stopCount === 1,
        `start/stopObserving 调用次数异常：start=${startCount}, stop=${stopCount}`
      );
    }
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>验证已弃用的 LegacyEventEmitter 兼容层行为，无权限依赖。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「核对 LegacyEventEmitter」。</Text>
          <Text style={styles.text}>2. 查看新模块透传、事件投递、重复移除保护与观察回调日志。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="LegacyEventEmitter 兼容验证">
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
          label="核对 LegacyEventEmitter"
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

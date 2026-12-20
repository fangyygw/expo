import { Platform, Text } from 'react-native';
import * as API from 'expo-battery';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { formatBatteryState, observeBatteryChange, useBatteryObservation } from '../batteryChecks';

const expected = '对照监听收到充电事件，已退订监听回调数为 0。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const abortSignal = useBatteryObservation();

  async function verify() {
    if (Platform.OS === 'web') throw new CaseConditionError('Web 不发送充电状态事件。');
    const original = await API.getBatteryStateAsync();
    let removedCount = 0;
    const removed = API.addBatteryStateListener(() => {
      removedCount++;
    });
    try {
      removed.remove();
      const { event, actual } = await observeBatteryChange(
        (receive) => API.addBatteryStateListener((next) => receive(next.batteryState)),
        API.getBatteryStateAsync,
        original,
        25000,
        abortSignal()
      );
      assertResult(event === actual && removedCount === 0, '退订组回调数：' + removedCount);
      return [
        `初始状态：${formatBatteryState(original)}`,
        `对照组回调：${formatBatteryState(event)}`,
        `退订组回调次数：${removedCount}`,
      ].join('\n');
    } finally {
      removed.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用可插拔充电线的真机，测试前保持充电状态稳定。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证电池事件退订」。程序立即移除第一个订阅，同时保留对照订阅。'}</Text>
        <Text>{'2. 在 25 秒内插拔充电线。查看「执行结果」，确认对照组收到事件且已退订组回调次数为 0。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="验证电池事件退订">
        {state.phase === 'running' ? (
          <DataRow label="监听状态" value="已移除对照组外的订阅，请插拔充电线（最长等待 25 秒）…" />
        ) : null}
        <ActionButton
          label="验证电池事件退订"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}

import { Platform, Text } from 'react-native';
import * as API from 'expo-battery';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { formatBatteryState, observeBatteryChange, useBatteryObservation } from '../batteryChecks';

const expected = '收到新充电状态，回调与即时读取匹配。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const abortSignal = useBatteryObservation();

  async function verify() {
    if (Platform.OS === 'web') throw new CaseConditionError('Web 不发送此电池事件。');
    const original = await API.getBatteryStateAsync();
    const { event, actual } = await observeBatteryChange(
      (receive) => API.addBatteryStateListener((e) => receive(e.batteryState)),
      API.getBatteryStateAsync,
      original,
      25000,
      abortSignal()
    );
    assertResult(API.BatteryState[event] !== undefined, '回调值不属于 BatteryState。');
    assertResult(
      event === actual,
      `事件与当前读取不同：${formatBatteryState(event)} / ${formatBatteryState(actual)}`
    );
    return `初始状态：${formatBatteryState(original)}\n事件回调：${formatBatteryState(event)}\n即时读取：${formatBatteryState(actual)}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用鸿蒙、Android 或 iOS 真机。Web 不提供该电池事件。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「等待充电状态事件」。在 25 秒内插拔充电线，保持新状态直到返回结果。'}</Text>
        <Text>{'2. 在「执行结果」核对回调状态枚举与即时读取一致。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="等待充电状态事件">
        {state.phase === 'running' ? (
          <DataRow label="监听状态" value="正在监听充电状态变化，请插拔充电线（最长等待 25 秒）…" />
        ) : null}
        <ActionButton
          label="等待充电状态事件"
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

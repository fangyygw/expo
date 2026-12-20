import { Platform, Text } from 'react-native';
import * as API from 'expo-battery';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { observeBatteryChange, useBatteryObservation } from '../batteryChecks';

const expected = '收到省电模式回调，布尔状态与即时读取匹配。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const abortSignal = useBatteryObservation();

  async function verify() {
    if (Platform.OS === 'web') throw new CaseConditionError('Web 不发送此电池事件。');
    const original = await API.isLowPowerModeEnabledAsync();
    const { event, actual } = await observeBatteryChange(
      (receive) => API.addLowPowerModeListener((e) => receive(e.lowPowerMode)),
      API.isLowPowerModeEnabledAsync,
      original,
      25000,
      abortSignal()
    );
    assertResult(typeof event === 'boolean', '回调字段不是布尔值。');
    assertResult(event === actual, `事件与当前读取不同：${String(event)} / ${String(actual)}`);
    return `初始状态：${original}\n事件回调：${event}\n即时读取：${actual}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用鸿蒙、Android 或 iOS 真机。Web 不提供该电池事件。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「等待省电模式事件」。在 25 秒内下拉控制中心或系统设置切换省电模式，保持新状态。'}</Text>
        <Text>{'2. 回到页面，在「执行结果」核对回调布尔值与即时读取一致。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="等待省电模式事件">
        {state.phase === 'running' ? (
          <DataRow label="监听状态" value="正在监听省电模式切换（最长等待 25 秒）…" />
        ) : null}
        <ActionButton
          label="等待省电模式事件"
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

import { Platform, Text } from 'react-native';
import * as API from 'expo-battery';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import {
  checkLevel,
  formatBatteryLevel,
  observeBatteryChange,
  useBatteryObservation,
} from '../batteryChecks';

const expected = '收到符合约定的电量比例并与即时读数相符。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const abortSignal = useBatteryObservation();

  async function verify() {
    if (Platform.OS === 'web') throw new CaseConditionError('Web 不发送此电池事件。');
    const original = await API.getBatteryLevelAsync();
    const { event, actual } = await observeBatteryChange(
      (receive) => API.addBatteryLevelListener((e) => receive(e.batteryLevel)),
      API.getBatteryLevelAsync,
      original,
      90000,
      abortSignal()
    );
    checkLevel(event);
    assertResult(
      event === actual,
      `事件与当前读取不同：${formatBatteryLevel(event)} / ${formatBatteryLevel(actual)}`
    );
    return `初始电量：${formatBatteryLevel(original)}\n事件回调：${formatBatteryLevel(event)}\n即时读取：${formatBatteryLevel(actual)}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用鸿蒙、Android 或 iOS 真机。Web 不提供该电池事件。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「等待电量事件」。保持前台，等待系统电量百分比变化（最长 90 秒）。Android 需跨越系统低电量阈值才可能触发。'
          }
        </Text>
        <Text>{'2. 在「执行结果」核对回调电量比例与即时读取值一致。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="等待电量事件">
        {state.phase === 'running' ? (
          <DataRow label="监听状态" value="正在等待系统电量变化事件（最长 90 秒）…" />
        ) : null}
        <ActionButton
          label="等待电量事件"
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

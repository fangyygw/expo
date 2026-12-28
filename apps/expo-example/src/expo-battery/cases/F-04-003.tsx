import { Platform, Text } from 'react-native';
import * as API from 'expo-battery';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { formatBatteryState } from '../batteryChecks';

const expected = '返回 BatteryState 枚举，Web 为 UNKNOWN。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    assertResult(
      API.BatteryState.UNKNOWN === 0 &&
        API.BatteryState.UNPLUGGED === 1 &&
        API.BatteryState.CHARGING === 2 &&
        API.BatteryState.FULL === 3 &&
        API.BatteryState.NOT_CHARGING === 4,
      'BatteryState 枚举定义与上游不一致。'
    );
    const value = await API.getBatteryStateAsync();
    assertResult(
      API.BatteryState[value] !== undefined &&
        (Platform.OS !== 'web' || value === API.BatteryState.UNKNOWN),
      '充电状态无效。'
    );
    return `当前充电状态：${formatBatteryState(value)}\nBatteryState 枚举校验：5 项完整 (0–4)`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用安装了电池模块的 Demo，保持当前设备状态。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取充电状态」。'}</Text>
        <Text>{'2. 在「执行结果」核对充电状态与枚举名；插拔充电线后可再次读取对照。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取充电状态">
        <ActionButton
          label="读取充电状态"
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

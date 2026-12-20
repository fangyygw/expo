import { Text } from 'react-native';
import * as API from 'expo-battery';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { checkPower, formatBatteryLevel, formatBatteryState } from '../batteryChecks';

const expected = '电量有效；电池状态属于枚举；省电模式为布尔值。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await API.getPowerStateAsync();
    checkPower(value);
    return [
      `电量：${formatBatteryLevel(value.batteryLevel)}`,
      `充电状态：${formatBatteryState(value.batteryState)}`,
      `省电模式：${value.lowPowerMode ? '已开启 (true)' : '未开启 (false)'}`,
      `原始返回：${JSON.stringify(value)}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用安装了电池模块的 Demo，保持当前设备状态。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取电源快照」。'}</Text>
        <Text>{'2. 在「执行结果」核对电量百分比、充电状态和省电模式；切换充电或省电状态后可再次读取对照。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取电源快照">
        <ActionButton
          label="读取电源快照"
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

import { useRef } from 'react';
import { Text } from 'react-native';
import * as API from 'expo-battery';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { checkPower, formatBatteryLevel, formatBatteryState } from '../batteryChecks';

const expected = 'Hook 的电量、充电状态和省电开关均与即时读取一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const current = API.usePowerState();
  const latestRef = useRef(current);
  latestRef.current = current;

  async function verify() {
    if (latestRef.current.batteryLevel === -1) {
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
    const hookValue = latestRef.current;
    const direct = await API.getPowerStateAsync();
    checkPower(hookValue);
    assertResult(
      hookValue.batteryLevel === direct.batteryLevel &&
        hookValue.batteryState === direct.batteryState &&
        hookValue.lowPowerMode === direct.lowPowerMode,
      `Hook：${JSON.stringify(hookValue)}；即时读取：${JSON.stringify(direct)}`
    );
    return [
      `Hook：电量 ${formatBatteryLevel(hookValue.batteryLevel)} · ${formatBatteryState(hookValue.batteryState)} · 省电 ${hookValue.lowPowerMode}`,
      `即时：电量 ${formatBatteryLevel(direct.batteryLevel)} · ${formatBatteryState(direct.batteryState)} · 省电 ${direct.lowPowerMode}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'打开页面后等待 Hook 同步初始值，读取期间保持充电和省电状态稳定。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 观察「交互测试」中实时显示的电量、充电状态和省电开关。'}</Text>
        <Text>{'2. 点击「核对电源状态 Hook」，程序对比 Hook 聚合状态与 getPowerStateAsync() 结果。'}</Text>
        <Text>{'3. 查看「执行结果」确认三项字段均完全一致。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="核对电源状态 Hook">
        <DataRow label="电量" value={formatBatteryLevel(current.batteryLevel)} />
        <DataRow label="充电状态" value={formatBatteryState(current.batteryState)} />
        <DataRow label="省电模式" value={current.lowPowerMode ? '已开启 (true)' : '未开启 (false)'} />
        <ActionButton
          label="核对电源状态 Hook"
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

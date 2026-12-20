import { useRef } from 'react';
import { Text } from 'react-native';
import * as API from 'expo-battery';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { formatBatteryState } from '../batteryChecks';

const expected = 'Hook 状态与同一时段的充电状态查询一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const current = API.useBatteryState();
  const latestRef = useRef(current);
  latestRef.current = current;

  async function verify() {
    if (latestRef.current === API.BatteryState.UNKNOWN) {
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
    const hookValue = latestRef.current;
    const direct = await API.getBatteryStateAsync();
    assertResult(API.BatteryState[hookValue] !== undefined, '充电状态无效。');
    assertResult(
      hookValue === direct,
      `Hook：${formatBatteryState(hookValue)}；即时读取：${formatBatteryState(direct)}`
    );
    return `Hook 读数：${formatBatteryState(hookValue)}\n即时读取：${formatBatteryState(direct)}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'打开页面后等待 Hook 同步初始值，读取期间保持充电状态稳定。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 观察「交互测试」中实时显示的 Hook 充电状态（插拔充电线时会自动更新）。'}</Text>
        <Text>{'2. 点击「核对充电状态 Hook」，程序对比 Hook 实时值与 getBatteryStateAsync() 即时查询结果。'}</Text>
        <Text>{'3. 查看「执行结果」确认两者完全一致。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="核对充电状态 Hook">
        <DataRow label="useBatteryState 实时值" value={formatBatteryState(current)} />
        <ActionButton
          label="核对充电状态 Hook"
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

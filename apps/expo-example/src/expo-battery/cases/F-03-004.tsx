import { Text } from 'react-native';
import * as API from 'expo-battery';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { checkPower } from '../batteryChecks';

const expected = "Hook 的电量、充电状态和省电开关均与即时读取一致。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const current = API.usePowerState();
  async function verify() {
    const direct = await API.getPowerStateAsync();
    checkPower(current);
    assertResult(current.batteryLevel === direct.batteryLevel && current.batteryState === direct.batteryState && current.lowPowerMode === direct.lowPowerMode, 'Hook：' + JSON.stringify(current) + '；即时读取：' + JSON.stringify(direct));
    return 'Hook：' + JSON.stringify(current) + '\n即时读取：' + JSON.stringify(direct);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"打开页面后等 2 秒，读取期间保持充电和省电状态稳定。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对电源状态 Hook」，程序同时读取 Hook 当前值和对应的查询接口。"}</Text>
        <Text>{"2. 查看「执行结果」中的两组值。调整设备状态后，回到页面等 2 秒再测。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对电源状态 Hook"}>
        <ActionButton
          label={"核对电源状态 Hook"}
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

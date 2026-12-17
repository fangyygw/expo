import { Text } from 'react-native';
import * as API from 'expo-sensors';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireSensor, capture } from '../sensorChecks';

const expected = "收到大于 0 的整数步数。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireSensor(API.Pedometer);
    const [reading] = await capture((receive) => API.Pedometer.watchStepCount((event) => {
      if (event.steps > 0) receive(event);
    }), 1, 25000);
    assertResult(reading && Number.isInteger((reading as API.Pedometer.PedometerResult).steps), '步数不是整数。');
    return JSON.stringify(reading);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在安全平坦的地方手持设备，允许身体活动权限。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「观察走路步数」，开始在原地或平坦路面走几步。"}</Text>
        <Text>{"2. 在「执行结果」核对步数，收集到递增步数后程序结束监听。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"观察走路步数"}>
        <ActionButton
          label={"观察走路步数"}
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

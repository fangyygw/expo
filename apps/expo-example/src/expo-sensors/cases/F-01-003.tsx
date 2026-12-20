import { Text } from 'react-native';
import * as API from 'expo-sensors';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireSensor, capture, useAbortSignal, verifySample } from '../sensorChecks';

const expected = "对照组收到样本，被移除的订阅回调数保持不变。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const { createSignal } = useAbortSignal();

  async function verify() {
    const signal = createSignal();
    await requireSensor(API.Accelerometer);
    let count = 0;
    const removed = API.Accelerometer.addListener(() => { count++; });
    try {
      removed.remove();
      const baseline = count;
      const readings = await capture((receive) => API.Accelerometer.addListener(receive), 3, 5000, signal);
      for (const reading of readings) verifySample('Accelerometer', reading);
      assertResult(count === baseline, '退订后仍收到采样事件。');
      return '对照组收到：' + readings.length + ' 条；退订组新增：' + (count - baseline) + ' 条';
    } finally {
      removed.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"确认加速度计可用。测试期间保持前台。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「退订加速度采样」。程序先注册两组采样，再移除第一组。"}</Text>
        <Text>{"2. 缓慢倾斜设备，在「执行结果」核对两个监听的回调数。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"退订加速度采样"}>
        <ActionButton
          label={"退订加速度采样"}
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

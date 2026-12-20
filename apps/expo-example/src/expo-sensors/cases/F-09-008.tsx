import { Text } from 'react-native';
import * as API from 'expo-sensors';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireSensor, timedCapture, useAbortSignal, verifySample } from '../sensorChecks';

const expected = "两种间隔均收到 3 个有效样本。较慢配置的回调跨度比快配置长。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const { createSignal } = useAbortSignal();

  async function verify() {
    const sensor: API.DeviceSensor<API.AccelerometerMeasurement> = API.Accelerometer;
    const signal = createSignal();

    await requireSensor(sensor);
    if (sensor.getListenerCount() !== 0) throw new CaseConditionError('请先退出其他使用该传感器的页面。');
    try {
      sensor.setUpdateInterval(100);
      const fast = await timedCapture((receive) => sensor.addListener(receive), { signal });
      sensor.setUpdateInterval(400);
      const slow = await timedCapture((receive) => sensor.addListener(receive), { signal });
      for (const { value } of [...fast, ...slow]) verifySample('Accelerometer', value);
      const fastSpan = fast[2]!.at - fast[0]!.at;
      const slowSpan = slow[2]!.at - slow[0]!.at;
      assertResult(slowSpan > fastSpan, `慢配置未拉长回调时间跨度（100ms 跨度 ${fastSpan}ms，400ms 跨度 ${slowSpan}ms）。`);
      return `100 ms：${fast.map((item) => item.at).join(', ')}（跨度 ${fastSpan} ms）；400 ms：${slow.map((item) => item.at).join(', ')}（跨度 ${slowSpan} ms）`;
    } finally {
      sensor.setUpdateInterval(100);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用安装了传感器模块的测试包。 使用 Accelerometer 的继承实现。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「DeviceSensor 基类设置采样间隔」。程序先以 100 ms、再以 400 ms 各采 3 个样本。"}</Text>
        <Text>{"2. 在两轮采样期间保持前台。使用 Accelerometer 的继承实现。"}</Text>
        <Text>{"3. 在「执行结果」比较两轮回调相对时刻。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"DeviceSensor 基类设置采样间隔"}>
        <ActionButton
          label={"DeviceSensor 基类设置采样间隔"}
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

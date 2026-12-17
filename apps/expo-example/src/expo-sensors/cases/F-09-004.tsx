import { Text } from 'react-native';
import * as API from 'expo-sensors';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireSensor } from '../sensorChecks';

const expected = "注册前 0 个。注册后 1 个。退订后恢复为 0。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const sensor: API.DeviceSensor<API.AccelerometerMeasurement> = API.Accelerometer;

    await requireSensor(sensor);
    if (sensor.getListenerCount() !== 0) throw new CaseConditionError('请先退出其他使用该传感器的页面。');

    const before = sensor.getListenerCount();
    const sub = sensor.addListener(() => {});
    let after: number;
    try {
      after = sensor.getListenerCount();
    } finally {
      sub.remove();
    }
    const cleaned = sensor.getListenerCount();
    assertResult(before === 0 && after === 1 && cleaned === 0, '监听数量没有按预期变化。');
    return before + ' → ' + after + ' → ' + cleaned;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用安装了传感器模块的测试包。 使用 Accelerometer 的继承实现。 测试时不打开其他监听该传感器的页面。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「DeviceSensor 基类读取监听数量」。代码创建本轮临时监听，再执行 getListenerCount。"}</Text>
        <Text>{"2. 在「执行结果」核对执行前后值。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"DeviceSensor 基类读取监听数量"}>
        <ActionButton
          label={"DeviceSensor 基类读取监听数量"}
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

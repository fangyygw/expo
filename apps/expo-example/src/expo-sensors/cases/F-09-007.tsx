import { Text } from 'react-native';
import * as API from 'expo-sensors';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireSensor } from '../sensorChecks';

const expected = "两个监听都被移除，数量由 2 变 0。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const sensor: API.DeviceSensor<API.AccelerometerMeasurement> = API.Accelerometer;

    await requireSensor(sensor);
    if (sensor.getListenerCount() !== 0) throw new CaseConditionError('请先退出其他使用该传感器的页面。');

    const first = sensor.addListener(() => {});
    const second = sensor.addListener(() => {});
    try {
      assertResult(sensor.getListenerCount() === 2, '没有成功注册两个监听。');
      sensor.removeAllListeners();
      assertResult(sensor.getListenerCount() === 0, '仍然存在监听。');
      return '监听数量：2 → 0';
    } finally {
      first.remove();
      second.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用安装了传感器模块的测试包。 使用 Accelerometer 的继承实现。 测试时不打开其他监听该传感器的页面。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「DeviceSensor 基类移除全部监听」。代码创建本轮临时监听，再执行 removeAllListeners。"}</Text>
        <Text>{"2. 在「执行结果」核对执行前后值。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"DeviceSensor 基类移除全部监听"}>
        <ActionButton
          label={"DeviceSensor 基类移除全部监听"}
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

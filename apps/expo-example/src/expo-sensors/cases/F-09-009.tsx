import { Text } from 'react-native';
import * as API from 'expo-sensors';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "返回布尔值；硬件缺失时为 false。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const sensor: API.DeviceSensor<API.AccelerometerMeasurement> = API.Accelerometer;

    const value = await sensor.isAvailableAsync();
    assertResult(typeof value === 'boolean', '可用性不是布尔值。');
    return 'available：' + value;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用安装了传感器模块的测试包。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「DeviceSensor 基类可用性」。"}</Text>
        <Text>{"2. 查看「执行结果」，记录该设备是否报告对应硬件。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"DeviceSensor 基类可用性"}>
        <ActionButton
          label={"DeviceSensor 基类可用性"}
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

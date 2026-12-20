import { Text } from 'react-native';
import * as API from 'expo-sensors';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "八个查询都返回布尔值。false 表示当前设备不具备该能力。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const sensors = {
      Accelerometer: API.Accelerometer,
      Barometer: API.Barometer,
      DeviceMotion: API.DeviceMotion,
      Gyroscope: API.Gyroscope,
      LightSensor: API.LightSensor,
      Magnetometer: API.Magnetometer,
      MagnetometerUncalibrated: API.MagnetometerUncalibrated,
      Pedometer: API.Pedometer,
    };
    const values = await Promise.all(Object.entries(sensors).map(async ([name, api]) => {
      const value = await api.isAvailableAsync();
      assertResult(typeof value === 'boolean', name + ' 返回值不是布尔值。');
      return [name, value] as const;
    }));
    const availableCount = values.filter(([, ok]) => ok).length;
    return `可用 ${availableCount}/${values.length}\n` + JSON.stringify(Object.fromEntries(values), null, 2);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用安装了传感器模块的测试包。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「枚举八个传感器」。"}</Text>
        <Text>{"2. 在「执行结果」逐项核对 8 个传感器是否可用。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"枚举八个传感器"}>
        <ActionButton
          label={"枚举八个传感器"}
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

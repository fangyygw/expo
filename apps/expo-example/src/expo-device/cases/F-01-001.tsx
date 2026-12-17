import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "异步结果是 DeviceType 枚举成员。鸿蒙同步与异步结果相同。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const actual = await Device.getDeviceTypeAsync();
    assertResult(Device.DeviceType[actual] !== undefined, '未知枚举值：' + actual);
    if (String(Platform.OS) === 'harmony') {
      assertResult(actual === Device.deviceType, '设备类型与同步常量不同。');
    }
    return '异步：' + Device.DeviceType[actual] + '；同步：' + Device.deviceType;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"启动 Demo。鸿蒙同时核对同步 deviceType。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取设备类型」。"}</Text>
        <Text>{"2. 在「执行结果」核对异步枚举和同步常量。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取设备类型"}>
        <ActionButton
          label={"读取设备类型"}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

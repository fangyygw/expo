import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '异步结果是 DeviceType 枚举成员；鸿蒙同步 deviceType 与异步结果一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    assertResult(
      Device.DeviceType.UNKNOWN === 0 &&
        Device.DeviceType.PHONE === 1 &&
        Device.DeviceType.TABLET === 2 &&
        Device.DeviceType.DESKTOP === 3 &&
        Device.DeviceType.TV === 4,
      'DeviceType 枚举定义不完整。'
    );
    const actual = await Device.getDeviceTypeAsync();
    assertResult(Device.DeviceType[actual] !== undefined, '未知枚举值：' + actual);
    assertResult(Device.deviceType !== undefined, '同步 deviceType 不能为 undefined。');
    if (String(Platform.OS) === 'harmony') {
      assertResult(actual === Device.deviceType, `设备类型与同步常量不同：异步=${actual}，同步=${String(Device.deviceType)}`);
    }
    const syncName = Device.deviceType !== null ? Device.DeviceType[Device.deviceType] : 'null';
    return [
      `异步 getDeviceTypeAsync()：${Device.DeviceType[actual]}（${actual}）`,
      `同步 deviceType：${syncName}（${String(Device.deviceType)}）`,
      `同步与异步一致：${actual === Device.deviceType ? '是' : '否'}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'启动 Demo。鸿蒙同时校验 DeviceType 枚举、同步 deviceType 与异步 getDeviceTypeAsync()。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取设备类型」。'}</Text>
        <Text>{'2. 在「执行结果」核对异步返回值、同步常量是否与当前设备形态（手机/平板/PC/智慧屏）匹配且两者一致。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取设备类型'}>
        <ActionButton
          label={'读取设备类型'}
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

import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLogBox } from '../StepLog';

const expected =
  'DeviceType 全部 5 个枚举成员（0..4）完整导出，异步结果是枚举成员；iOS、Android 与 HarmonyOS 同步 deviceType 与异步结果一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    setLogs([]);
    try {
      entries.push(`1. 当前平台：${Platform.OS}，校验 DeviceType 枚举（0..4）`);
      assertResult(
        Device.DeviceType.UNKNOWN === 0 &&
          Device.DeviceType.PHONE === 1 &&
          Device.DeviceType.TABLET === 2 &&
          Device.DeviceType.DESKTOP === 3 &&
          Device.DeviceType.TV === 4,
        'DeviceType 枚举定义不完整。'
      );
      entries.push('✓ DeviceType 枚举完整：UNKNOWN=0, PHONE=1, TABLET=2, DESKTOP=3, TV=4');

      entries.push('2. 调用 Device.getDeviceTypeAsync() 并读取同步 Device.deviceType');
      const actual = await Device.getDeviceTypeAsync();
      const syncValue = Device.deviceType;
      const asyncName = Device.DeviceType[actual];
      const syncName = syncValue !== null ? Device.DeviceType[syncValue] : 'null';
      entries.push(`3. 异步返回值：${String(asyncName)}（${String(actual)}）；同步常量：${String(syncName)}（${String(syncValue)}）`);

      assertResult(asyncName !== undefined, `未知枚举值：${String(actual)}`);
      assertResult(syncValue !== undefined, '同步 deviceType 不能为 undefined。');
      entries.push('✓ 异步返回值属于 DeviceType 枚举，同步常量不为 undefined');

      if (Platform.OS !== 'web') {
        assertResult(
          actual === syncValue,
          `原生平台设备类型同步与异步不一致：异步=${actual}，同步=${String(syncValue)}`
        );
        entries.push(`✓ 原生平台（${Platform.OS}）同步与异步一致`);
      } else {
        entries.push(`ℹ Web 平台同步/异步是否一致：${actual === syncValue ? '是' : '否'}`);
      }
      return entries.join('\n');
    } finally {
      setLogs([...entries]);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在 iOS、Android、HarmonyOS 或 Web 启动示例应用，原生平台均校验同步 deviceType 与异步 getDeviceTypeAsync() 一致。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取设备类型」。'}</Text>
        <Text>{'2. 在「执行步骤日志」与「执行结果」核对枚举定义、异步返回值、同步常量是否与当前设备形态（手机/平板/PC/智慧屏）匹配且一致。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取设备类型'}>
        <ActionButton
          label={'读取设备类型'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <StepLogBox logs={logs} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} manual={false} state={state} />
      </Panel>
    </>
  );
}

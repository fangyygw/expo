import { Text } from 'react-native';
import * as API from 'expo-sensors';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "标准重力约为 9.80665 m/s²。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const gravity = API.DeviceMotion.Gravity;
    assertResult(Number.isFinite(gravity) && Math.abs(gravity - 9.80665) < 0.02, '标准重力常量不符。');
    return gravity + ' m/s²';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用安装了传感器模块的测试包。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对标准重力常量」。"}</Text>
        <Text>{"2. 在「执行结果」查看 DeviceMotion.Gravity 的数值。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对标准重力常量"}>
        <ActionButton
          label={"核对标准重力常量"}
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

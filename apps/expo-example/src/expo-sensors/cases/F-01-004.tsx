import { Text } from 'react-native';
import * as API from 'expo-sensors';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "标准重力约为 9.80665 m/s²，DeviceMotionOrientation 枚举值完整有效。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const gravity = API.DeviceMotion.Gravity;
    assertResult(Number.isFinite(gravity) && Math.abs(gravity - 9.80665) < 0.02, '标准重力常量不符：' + gravity);
    const orient = API.DeviceMotionOrientation;
    assertResult(
      orient.Portrait === 0 &&
        orient.RightLandscape === 90 &&
        orient.UpsideDown === 180 &&
        orient.LeftLandscape === -90,
      'DeviceMotionOrientation 枚举值不符：' + JSON.stringify(orient)
    );
    return `Gravity=${gravity} m/s²；Orientation={Portrait:${orient.Portrait}, RightLandscape:${orient.RightLandscape}, UpsideDown:${orient.UpsideDown}, LeftLandscape:${orient.LeftLandscape}}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用安装了传感器模块的测试包。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对标准重力常量」。"}</Text>
        <Text>{"2. 在「执行结果」查看 DeviceMotion.Gravity 及 DeviceMotionOrientation 枚举值。"}</Text>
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

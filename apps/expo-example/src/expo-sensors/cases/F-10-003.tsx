import { Text } from 'react-native';
import * as API from 'expo-sensors';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireSensor, capture, useAbortSignal } from '../sensorChecks';

const expected = "手持设备走动几步后，收到大于 0 的整数步数并自动停止监听。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const { createSignal, abort } = useAbortSignal();

  async function verify() {
    const signal = createSignal();
    await requireSensor(API.Pedometer, {
      permissionHint: '未授予身体活动权限（ACTIVITY_MOTION），请先到「F-10-002 申请计步权限」授予权限后再试。',
    });
    const [reading] = await capture(
      (receive) =>
        API.Pedometer.watchStepCount((event) => {
          if (event.steps > 0) receive(event);
        }),
      1,
      25000,
      signal
    );
    const result = reading as API.Pedometer.PedometerResult;
    assertResult(result && Number.isInteger(result.steps) && result.steps > 0, '步数不是大于 0 的整数。');
    return `收到实时计步回调：steps=${result.steps}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"设备具备计步器传感器；请先在「F-10-002 申请计步权限」授予身体活动权限（ACTIVITY_MOTION），并在安全平坦路面手持设备。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「观察走路步数」，开始手持设备自然走动 3~5 步（最多等待 25 秒）。"}</Text>
        <Text>{"2. 如需中途取消，可点击「停止监听」或返回上一页（会自动退订传感器）。"}</Text>
        <Text>{"3. 收到递增步数后程序自动停止监听，并在「执行结果」展示实测步数。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"观察走路步数"}>
        <ActionButton
          label={"观察走路步数"}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        {state.phase === 'running' ? (
          <>
            <Text>{"正在监听计步传感器，请手持设备走动几步（最多等待 25 秒）..."}</Text>
            <ActionButton label={"停止监听"} onPress={abort} />
          </>
        ) : null}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}

import { Platform, Text } from 'react-native';
import * as API from 'expo-sensors';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireSensor } from '../sensorChecks';

const expected = "iOS：起止时间相差 24 小时，返回非负整数步数；Android / HarmonyOS：进入「条件不满足」并说明仅 iOS 支持。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError(
        `Pedometer.getStepCountAsync 为 iOS 平台特有 API（@platform ios），当前平台（${Platform.OS}）不适用（仅支持实时计步，不支持按日期范围查询历史步数）；请改用 Pedometer.watchStepCount。`
      );
    }
    await requireSensor(API.Pedometer);
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
    const value = await API.Pedometer.getStepCountAsync(start, end);
    assertResult(Number.isSafeInteger(value.steps) && value.steps >= 0, '历史步数值无效。');
    return JSON.stringify({ start: start.toISOString(), end: end.toISOString(), steps: value.steps });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"该 API 标注 @platform ios，仅 iOS（CoreMotion）支持历史计步查询；Android / HarmonyOS 上执行本用例应直接进入「条件不满足」。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「回看过去 24 小时计步」。"}</Text>
        <Text>{"2. 在「执行结果」确认 iOS 返回历史步数，Android / HarmonyOS 清晰显示「条件不满足」及替代建议。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"回看过去 24 小时计步"}>
        <ActionButton
          label={"回看过去 24 小时计步"}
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

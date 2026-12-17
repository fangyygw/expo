import { Platform, Text } from 'react-native';
import * as API from 'expo-sensors';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireSensor } from '../sensorChecks';

const expected = "起止时间相差 24 小时；步数为非负整数。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') throw new CaseConditionError('历史计步查询仅 iOS 可用。');
    await requireSensor(API.Pedometer);
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
    const value = await API.Pedometer.getStepCountAsync(start, end);
    assertResult(Number.isSafeInteger(value.steps) && value.steps >= 0, '历史步数值无效。');
    return JSON.stringify({ start, end, steps: value.steps });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅 iOS。允许身体活动权限。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「回看过去 24 小时计步」。"}</Text>
        <Text>{"2. 在「执行结果」查看起止时间和累计步数。"}</Text>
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

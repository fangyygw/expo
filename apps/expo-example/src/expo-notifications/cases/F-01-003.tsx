import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { intervalTrigger } from '../notificationFixtures';

const expected =
  'SchedulableTriggerInputTypes 包含全部 7 个枚举项；单次 60 秒间隔的计算时间比当前时间晚约 60 秒。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const types = [
      API.SchedulableTriggerInputTypes.CALENDAR,
      API.SchedulableTriggerInputTypes.DAILY,
      API.SchedulableTriggerInputTypes.WEEKLY,
      API.SchedulableTriggerInputTypes.MONTHLY,
      API.SchedulableTriggerInputTypes.YEARLY,
      API.SchedulableTriggerInputTypes.DATE,
      API.SchedulableTriggerInputTypes.TIME_INTERVAL,
    ];
    assertResult(
      types.every((item) => typeof item === 'string' && item.length > 0),
      'SchedulableTriggerInputTypes 枚举定义不完整。'
    );
    const before = Date.now();
    const at = await API.getNextTriggerDateAsync(intervalTrigger(60));
    const after = Date.now();
    assertResult(
      at !== null && at >= before + 59000 && at <= after + 61000,
      '计算出的触发时间超出 60 秒窗口：' + String(at)
    );
    return `枚举数：${types.length}；计算触发时间：${new Date(at).toISOString()}（偏差约 ${Math.round((at - before - 60000) / 1000)}s）`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'纯时间计算接口，无需通知权限，不会创建或弹出任何通知。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「核对下一次触发时间」。'}</Text>
        <Text>{'2. 在「执行结果」核对枚举数与计算出的 ISO 时间戳。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="核对下一次触发时间">
        <ActionButton
          label="核对下一次触发时间"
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

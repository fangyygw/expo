import { Text } from 'react-native';
import * as API from 'expo-notifications';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { intervalTrigger } from '../notificationFixtures';

const expected = "有效的 60 秒间隔可计算，合法过去日期不会生成未来通知。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const future = await API.getNextTriggerDateAsync(intervalTrigger(60));
    assertResult(future !== null && future > Date.now(), '无法计算有效间隔的触发时间。');
    const past = new Date(Date.now() - 86400000);
    let previous: number | null = null;
    try {
      previous = await API.getNextTriggerDateAsync({ type: API.SchedulableTriggerInputTypes.DATE, date: past });
    } catch (error) {
      const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      const code = (error as { code?: unknown } | null)?.code;
      if (code === 'ERR_NOTIFICATIONS_INVALID_CALENDAR_TRIGGER' || /Invalid trigger/i.test(msg)) {
        return '未来间隔可计算，过去日期已拒绝（ERR_NOTIFICATIONS_INVALID_CALENDAR_TRIGGER）。';
      }
      throw error;
    }
    assertResult(previous === null || previous < Date.now(), '过去触发器被移到未来。');
    return '未来间隔可计算，过去日期未生成未来预约。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Demo 设备，允许通知权限。涉及清理只操作本页样例通知。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「验证无效触发时间输入」，程序用本次创建的样例执行 None。"}</Text>
        <Text>{"2. 在「执行结果」核对状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"验证无效触发时间输入"}>
        <ActionButton
          label={"验证无效触发时间输入"}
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

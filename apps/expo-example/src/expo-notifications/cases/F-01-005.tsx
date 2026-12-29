import * as API from 'expo-notifications';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withScheduled } from '../notificationFixtures';

const expected =
  '只读查询返回数组；若支持定时预约，系统预约列表中包含本轮临时通知（无代理提醒配额时说明只读查询结果与限制原因）。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const initial = await API.getAllScheduledNotificationsAsync();
    assertResult(Array.isArray(initial), 'getAllScheduledNotificationsAsync 未返回数组。');
    try {
      return await withScheduled(async (id) => {
        const list = await API.getAllScheduledNotificationsAsync();
        assertResult(
          Array.isArray(list) && list.some((item) => item.identifier === id),
          '预约列表缺少本次测试通知。'
        );
        return `初始待发 ${initial.length} 条；预约后识别到本轮通知（ID：${id}，总数：${list.length}）。`;
      });
    } catch (error) {
      if (error instanceof CaseConditionError) {
        throw new CaseConditionError(
          `只读查询 getAllScheduledNotificationsAsync 已成功返回数组（当前 ${initial.length} 条）；但定时预约受限（${Platform.OS}）：${error.message}`
        );
      }
      throw error;
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用真机并允许通知权限（先验证只读查询，再创建临时 60 秒预约验证可见性；HarmonyOS 后台定时提醒需要 reminder_capability）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「筛查待发通知」。'}</Text>
        <Text>{'2. 在「执行结果」核对只读列表条数及本轮预约是否命中。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="筛查待发通知">
        <ActionButton
          label="筛查待发通知"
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

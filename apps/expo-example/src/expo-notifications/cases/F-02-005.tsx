import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withPresented } from '../notificationFixtures';

const expected = '仅在无其他展示通知时执行 dismissAllNotificationsAsync，清理后通知栏列表为空。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withPresented(async (id) => {
      const rows = await API.getPresentedNotificationsAsync();
      if (rows.some((row) => row.request.identifier !== id)) {
        throw new CaseConditionError('仍有其他通知展示，未执行全部关闭。');
      }
      await API.dismissAllNotificationsAsync();
      const after = await API.getPresentedNotificationsAsync();
      assertResult(after.length === 0, '通知栏仍存在本应用展示条目。');
      return `已清空全部展示通知（ID：${id}，清空前 ${rows.length} 条 → 清空后 ${after.length} 条）。`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'可在 iOS / Android / HarmonyOS 真机运行；请先授予系统通知权限。若通知栏有其他通知会跳过清空。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「移除测试设备上的展示通知」。'}</Text>
        <Text>{'2. 在「执行结果」核对清空前后条数。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="移除测试设备上的展示通知">
        <ActionButton
          label="移除测试设备上的展示通知"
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

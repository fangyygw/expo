import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withPresented } from '../notificationFixtures';

const expected = '临时即时通知投递后，getPresentedNotificationsAsync 返回数组中包含本轮通知 ID，随后自动移除。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withPresented(async (id) => {
      const list = await API.getPresentedNotificationsAsync();
      assertResult(Array.isArray(list), 'getPresentedNotificationsAsync 未返回数组。');
      const found = list.find((row) => row.request.identifier === id);
      assertResult(found !== undefined, '通知栏列表缺少本轮临时通知：' + id);
      return `已命中本轮展示通知（ID：${id}，当前通知栏共 ${list.length} 条），随后自动清理。`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'可在 iOS / Android / HarmonyOS 真机运行；请先授予系统通知权限。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取当前通知栏条目」，程序会投递一条临时通知并立即查询通知栏。'}</Text>
        <Text>{'2. 在「执行结果」核对命中 ID 与总数。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取当前通知栏条目">
        <ActionButton
          label="读取当前通知栏条目"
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

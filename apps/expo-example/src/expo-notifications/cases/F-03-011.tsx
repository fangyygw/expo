import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { testCategoryId } from '../notificationFixtures';

const expected = '删除已存在类别返回 true 并从列表移除；删除不存在的类别返回 false。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const id = testCategoryId();
    await API.setNotificationCategoryAsync(id, [
      { identifier: 'demo_open', buttonTitle: 'Demo 操作' },
    ]);
    let deleted = false;
    try {
      const removed = await API.deleteNotificationCategoryAsync(id);
      deleted = true;
      assertResult(removed === true, `删除已存在类别预期返回 true，实际：${String(removed)}`);
      const removedAgain = await API.deleteNotificationCategoryAsync(id);
      assertResult(removedAgain === false, `删除不存在类别预期返回 false，实际：${String(removedAgain)}`);
      const list = await API.getNotificationCategoriesAsync();
      assertResult(!list.some((row) => row.identifier === id), '删除后列表中仍存在该类别。');
      return `已删除类别（ID：${id}）：首次=${String(removed)}，再次=${String(removedAgain)}，剩余 ${list.length} 项。`;
    } finally {
      if (!deleted) {
        await API.deleteNotificationCategoryAsync(id).catch(() => {});
      }
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'可在 iOS / Android / HarmonyOS 三端运行；临时类别 ID 不包含 "-" 或 ":"。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「删除动作类别」。'}</Text>
        <Text>{'2. 在「执行结果」核对首次删除 true、再次删除 false 及剩余条数。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="删除动作类别">
        <ActionButton
          label="删除动作类别"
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

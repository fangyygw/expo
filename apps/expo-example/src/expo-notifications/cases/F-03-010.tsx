import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { testCategoryId } from '../notificationFixtures';

const expected = '枚举动作类别返回数组，并包含本次创建的临时类别 ID。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const id = testCategoryId();
    await API.setNotificationCategoryAsync(id, [
      { identifier: 'demo_open', buttonTitle: 'Demo 操作' },
    ]);
    try {
      const list = await API.getNotificationCategoriesAsync();
      assertResult(
        Array.isArray(list) && list.some((row) => row.identifier === id),
        '类别列表没有包含测试记录。'
      );
      return `枚举命中临时动作类别（ID：${id}，总数：${list.length}），随后自动清理。`;
    } finally {
      await API.deleteNotificationCategoryAsync(id).catch(() => {});
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'可在 iOS / Android / HarmonyOS 三端运行；临时类别 ID 不包含 "-" 或 ":"。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「枚举动作类别」。'}</Text>
        <Text>{'2. 在「执行结果」核对命中 ID 与总数。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="枚举动作类别">
        <ActionButton
          label="枚举动作类别"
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

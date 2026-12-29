import * as API from 'expo-notifications';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { testNotificationId } from '../notificationFixtures';

const expected = 'Android / HarmonyOS 删除临时频道分组后列表中不再包含该 ID；iOS 提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError(`当前平台（${Platform.OS}）不支持通知频道分组（仅 Android / HarmonyOS 支持）。`);
    }
    const id = testNotificationId('group');
    await API.setNotificationChannelGroupAsync(id, { name: id });
    let deleted = false;
    try {
      await API.deleteNotificationChannelGroupAsync(id);
      deleted = true;
      const list = await API.getNotificationChannelGroupsAsync();
      assertResult(!list.some((row) => row.id === id), '删除后仍存在临时分组。');
      return `已删除临时分组（ID：${id}），剩余分组 ${list.length} 个。`;
    } finally {
      if (!deleted) {
        await API.deleteNotificationChannelGroupAsync(id).catch(() => {});
      }
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'Android / HarmonyOS 创建并删除临时频道分组；iOS 返回条件不满足。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「删除频道分组」。'}</Text>
        <Text>{'2. 在「执行结果」核对删除后的分组总数。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="删除频道分组">
        <ActionButton
          label="删除频道分组"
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

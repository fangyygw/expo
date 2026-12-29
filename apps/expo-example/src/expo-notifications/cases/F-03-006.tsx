import * as API from 'expo-notifications';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { testNotificationId } from '../notificationFixtures';

const expected =
  'Android / HarmonyOS 按 ID 回读临时频道分组，id / name 匹配且 channels 为包含关联频道的数组；iOS 提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError(`当前平台（${Platform.OS}）不支持通知频道分组（仅 Android / HarmonyOS 支持）。`);
    }
    const id = testNotificationId('group');
    const channelId = testNotificationId('ch');
    await API.setNotificationChannelGroupAsync(id, { name: id });
    try {
      await API.setNotificationChannelAsync(channelId, {
        name: channelId,
        importance: API.AndroidImportance.DEFAULT,
        groupId: id,
      });
      const found = await API.getNotificationChannelGroupAsync(id);
      assertResult(
        found?.id === id &&
          found.name === id &&
          Array.isArray(found.channels) &&
          found.channels.some((ch) => ch.id === channelId),
        '读回的分组名称、ID 或关联 channels 数组不匹配。'
      );
      return `按 ID 回读成功（分组：${found.id}，关联频道数：${found.channels.length}），随后自动清理。`;
    } finally {
      await API.deleteNotificationChannelAsync(channelId).catch(() => {});
      await API.deleteNotificationChannelGroupAsync(id).catch(() => {});
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'Android / HarmonyOS 创建临时分组与关联频道并回读校验，结束后自动清理；iOS 返回条件不满足。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「按 ID 读频道分组」。'}</Text>
        <Text>{'2. 在「执行结果」核对分组 ID 与关联频道数。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="按 ID 读频道分组">
        <ActionButton
          label="按 ID 读频道分组"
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

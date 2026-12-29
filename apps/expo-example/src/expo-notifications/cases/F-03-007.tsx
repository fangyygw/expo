import * as API from 'expo-notifications';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { testNotificationId } from '../notificationFixtures';

const expected = 'Android / HarmonyOS 枚举频道分组包含本次临时 ID 且含 channels 数组；iOS 提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError(`当前平台（${Platform.OS}）不支持通知频道分组（仅 Android / HarmonyOS 支持）。`);
    }
    const id = testNotificationId('group');
    await API.setNotificationChannelGroupAsync(id, { name: id });
    try {
      const list = await API.getNotificationChannelGroupsAsync();
      const found = list.find((row) => row.id === id);
      assertResult(found !== undefined && Array.isArray(found.channels), '列表缺少测试分组或 channels 字段。');
      return `枚举命中临时分组（ID：${id}，分组总数：${list.length}，channels：${found.channels.length}）。`;
    } finally {
      await API.deleteNotificationChannelGroupAsync(id).catch(() => {});
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'Android / HarmonyOS 创建临时频道分组并枚举验证，结束后自动清理；iOS 返回条件不满足。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「枚举频道分组」。'}</Text>
        <Text>{'2. 在「执行结果」核对分组总数与命中 ID。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="枚举频道分组">
        <ActionButton
          label="枚举频道分组"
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

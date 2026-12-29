import * as API from 'expo-notifications';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { testNotificationId } from '../notificationFixtures';

const expected = 'Android / HarmonyOS 创建临时频道分组后返回匹配 ID 与 channels 数组；iOS 提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError(`当前平台（${Platform.OS}）不支持通知频道分组（仅 Android / HarmonyOS 支持）。`);
    }
    const id = testNotificationId('group');
    const created = await API.setNotificationChannelGroupAsync(id, { name: id });
    try {
      assertResult(
        created?.id === id && Array.isArray(created.channels),
        '写入结果缺少测试标识或 channels 数组。'
      );
      return `已创建临时分组（ID：${id}，channels 长度：${created.channels.length}），随后自动清理。`;
    } finally {
      await API.deleteNotificationChannelGroupAsync(id).catch(() => {});
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'Android / HarmonyOS 执行真实频道分组创建与清理；iOS 返回条件不满足。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「设置频道分组」。'}</Text>
        <Text>{'2. 在「执行结果」核对返回 ID 与 channels 数组字段。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="设置频道分组">
        <ActionButton
          label="设置频道分组"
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

import { Platform, Text } from 'react-native';
import * as API from 'expo-notifications';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { testNotificationId } from '../notificationFixtures';

const expected = "仅使用专用测试 ID，注册、读取或删除可以从返回结果核对。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony') throw new CaseConditionError(`当前平台（${Platform.OS}）不支持通知频道管理（仅 Android / HarmonyOS 支持）。`);
    const id = testNotificationId('channel');
    const created = await API.setNotificationChannelAsync(id, { name: id, importance: API.AndroidImportance.DEFAULT });
    try {
      await API.deleteNotificationChannelAsync(id);
      assertResult(!(await API.getNotificationChannelsAsync()).some((row) => row.id === id), '删除后仍存在。');
      return '临时频道已移除。';
    } finally {
      await API.deleteNotificationChannelAsync(id);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Demo 设备，允许通知权限。涉及清理只操作本页样例通知。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「删除频道」，程序用本次创建的样例执行 deleteNotificationChannelAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"删除频道"}>
        <ActionButton
          label={"删除频道"}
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

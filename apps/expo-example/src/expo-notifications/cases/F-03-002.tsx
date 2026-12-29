import * as API from 'expo-notifications';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { testNotificationId } from '../notificationFixtures';

const expected = 'Android / HarmonyOS 按 ID 回读临时频道且 id / name 匹配；iOS 提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError(`当前平台（${Platform.OS}）不支持通知频道管理（仅 Android / HarmonyOS 支持）。`);
    }
    const id = testNotificationId('channel');
    await API.setNotificationChannelAsync(id, {
      name: id,
      importance: API.AndroidImportance.DEFAULT,
    });
    try {
      const found = await API.getNotificationChannelAsync(id);
      assertResult(found?.id === id && found.name === id, '读回的名称或 ID 不匹配。');
      return `按 ID 回读成功（ID：${found.id}，importance：${found.importance}，sound：${String(found.sound)}）。`;
    } finally {
      await API.deleteNotificationChannelAsync(id).catch(() => {});
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'Android / HarmonyOS 执行真实频道写入、回读与清理；iOS 返回条件不满足。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「按 ID 读频道」。'}</Text>
        <Text>{'2. 在「执行结果」核对回读频道字段。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="按 ID 读频道">
        <ActionButton
          label="按 ID 读频道"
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

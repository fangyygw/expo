import * as API from 'expo-notifications';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { testNotificationId } from '../notificationFixtures';

const expected =
  'Android / HarmonyOS 创建临时频道后返回匹配 ID 与 importance，且相关 Android 枚举完整导出；iOS 提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    assertResult(
      API.AndroidImportance.DEFAULT !== undefined &&
        API.AndroidAudioContentType.SONIFICATION !== undefined &&
        API.AndroidAudioUsage.NOTIFICATION !== undefined &&
        API.AndroidNotificationPriority.DEFAULT !== undefined &&
        API.AndroidNotificationVisibility.PRIVATE !== undefined,
      'Android 通知频道/优先级枚举导出不完整。'
    );
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError(`当前平台（${Platform.OS}）不支持通知频道管理（仅 Android / HarmonyOS 支持）。`);
    }
    const id = testNotificationId('channel');
    const created = await API.setNotificationChannelAsync(id, {
      name: id,
      importance: API.AndroidImportance.DEFAULT,
    });
    try {
      assertResult(created?.id === id && created.importance === API.AndroidImportance.DEFAULT, '写入结果没有返回匹配的频道 ID 或 importance。');
      return `已创建临时频道（ID：${id}，importance：${created.importance}，showBadge：${created.showBadge}），随后自动清理。`;
    } finally {
      await API.deleteNotificationChannelAsync(id).catch(() => {});
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'Android / HarmonyOS 执行真实频道写入与清理；iOS 不支持频道管理（返回条件不满足）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「设置频道」。'}</Text>
        <Text>{'2. 在「执行结果」核对返回频道 ID 与重要级别，或 iOS 不适用说明。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="设置频道">
        <ActionButton
          label="设置频道"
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

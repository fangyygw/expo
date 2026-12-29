import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { testCategoryId } from '../notificationFixtures';

const expected = '使用无连字符的合法类别 ID 创建动作类别，返回匹配 identifier 且 actions 包含 1 项。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const id = testCategoryId();
    const created = await API.setNotificationCategoryAsync(id, [
      { identifier: 'demo_open', buttonTitle: 'Demo 操作' },
    ]);
    try {
      assertResult(
        created?.identifier === id &&
          Array.isArray(created.actions) &&
          created.actions.length === 1 &&
          created.actions[0]?.identifier === 'demo_open',
        '写入结果缺少匹配的 identifier 或 actions：' + JSON.stringify(created)
      );
      return `已创建临时动作类别（ID：${id}，actions：${created.actions.length} 项），随后自动清理。`;
    } finally {
      await API.deleteNotificationCategoryAsync(id).catch(() => {});
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'可在 iOS / Android / HarmonyOS 三端运行；遵循官方限制，类别 ID 不包含 "-" 或 ":"。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「设置动作类别」。'}</Text>
        <Text>{'2. 在「执行结果」核对返回类别 ID 与动作数量。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="设置动作类别">
        <ActionButton
          label="设置动作类别"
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

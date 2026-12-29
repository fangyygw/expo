import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { checkTestTopic } from '../notificationFixtures';

const expected = 'Android（已配 Firebase）订阅并取消订阅临时主题均返回 null；iOS / HarmonyOS 提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return checkTestTopic(true);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'依赖 Android FCM 主题订阅（@platform android）；iOS / HarmonyOS 或未配置 Firebase 时返回条件不满足。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「取消专用测试主题」。'}</Text>
        <Text>{'2. 在「执行结果」核对订阅及取消订阅结果。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="取消专用测试主题">
        <ActionButton
          label="取消专用测试主题"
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

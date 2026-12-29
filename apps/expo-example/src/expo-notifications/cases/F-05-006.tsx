import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { checkTestTopic } from '../notificationFixtures';

const expected = 'Android（已配 Firebase）订阅临时主题返回 null 并自动清理；iOS / HarmonyOS 提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return checkTestTopic(false);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'依赖 Android FCM 主题订阅（@platform android）；iOS / HarmonyOS 或未配置 Firebase 时返回条件不满足。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「订阅专用测试主题」。'}</Text>
        <Text>{'2. 在「执行结果」核对返回状态或平台限制说明。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="订阅专用测试主题">
        <ActionButton
          label="订阅专用测试主题"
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

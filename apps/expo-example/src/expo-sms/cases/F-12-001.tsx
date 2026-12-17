import { Platform, Text } from 'react-native';
import * as API from 'expo-sms';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "包含附件的调用在打开短信界面前被拒绝。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (String(Platform.OS) !== 'harmony') throw new CaseConditionError('仅测试鸿蒙的附件限制。');
    try {
      await API.sendSMSAsync('2025550100', 'Expo SMS Demo', {
        attachments: { uri: 'file:///expo-demo-unused.png', mimeType: 'image/png', filename: 'sample.png' },
      });
    } catch (error) {
      assertResult(/ERR_SMS_ATTACHMENT|MMS attachments are not supported/i.test(String(error)), '拒绝原因不符合附件限制。');
      return '鸿蒙拒绝 MMS 附件。';
    }
    throw new Error('携带附件未触发预期拒绝。');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"鸿蒙宿主暂不支持 MMS 附件。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「检查鸿蒙短信附件边界」。"}</Text>
        <Text>{"2. 查看「执行结果」中的拒绝原因。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"检查鸿蒙短信附件边界"}>
        <ActionButton
          label={"检查鸿蒙短信附件边界"}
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

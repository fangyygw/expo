import * as MailComposer from 'expo-mail-composer';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'isAvailableAsync 返回布尔值，MailComposerStatus 包含 undetermined、sent、saved、cancelled。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const available = await MailComposer.isAvailableAsync();
    assertResult(typeof available === 'boolean', 'isAvailableAsync 应返回布尔值');
    const statuses = {
      UNDETERMINED: MailComposer.MailComposerStatus.UNDETERMINED,
      SENT: MailComposer.MailComposerStatus.SENT,
      SAVED: MailComposer.MailComposerStatus.SAVED,
      CANCELLED: MailComposer.MailComposerStatus.CANCELLED,
    };
    assertResult(statuses.UNDETERMINED === 'undetermined', 'UNDETERMINED 值异常');
    assertResult(statuses.SENT === 'sent', 'SENT 值异常');
    assertResult(statuses.SAVED === 'saved', 'SAVED 值异常');
    assertResult(statuses.CANCELLED === 'cancelled', 'CANCELLED 值异常');
    return `isAvailableAsync() = ${available}\nMailComposerStatus = ${JSON.stringify(statuses)}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在已安装示例应用的 iOS、Android 或 HarmonyOS 设备上运行，无需发送邮件。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「检测邮件服务与枚举」。'}</Text>
        <Text>{'2. 在 Result 中核对可用性布尔值与 MailComposerStatus 枚举字段。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="检测邮件服务可用性与状态枚举">
        <ActionButton
          label="检测邮件服务与枚举"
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

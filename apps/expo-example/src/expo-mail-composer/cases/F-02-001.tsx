import * as MailComposer from 'expo-mail-composer';
import { Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const validStatuses = new Set<string>(Object.values(MailComposer.MailComposerStatus));
const expected =
  '成功调起系统邮件草稿界面并填充收件人、抄送、密送、主题和正文，返回合法 MailComposerStatus，人工核对后关闭即可（无需发送）。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!(await MailComposer.isAvailableAsync())) {
      throw new CaseConditionError('当前设备未安装或未配置可用邮件客户端。');
    }
    const result = await MailComposer.composeAsync({
      recipients: ['qa-demo@example.com'],
      ccRecipients: ['cc-demo@example.com'],
      bccRecipients: ['bcc-demo@example.com'],
      subject: 'Expo SDK 57 邮件测试草稿',
      body: '这是一封自动填充的测试草稿，无需发送，核对字段后关闭即可。',
    });
    assertResult(
      Boolean(result) && validStatuses.has(result.status),
      '返回了无效的邮件状态：' + JSON.stringify(result)
    );
    return `composeAsync 返回 status=${result.status}。请人工确认邮件界面已填充收件人与主题/正文。`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'设备需安装可用邮件客户端，支持 iOS、Android 与 HarmonyOS。本用例不会自动发送邮件。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「打开纯文本邮件草稿」。'}</Text>
        <Text>{'2. 核对邮件界面已填充测试收件人、抄送、密送、主题和正文，随后取消或返回 Demo。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="拉起纯文本邮件草稿">
        <ActionButton
          label="打开纯文本邮件草稿"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}

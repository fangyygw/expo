import { File, Paths } from 'expo-file-system';
import * as MailComposer from 'expo-mail-composer';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const validStatuses = new Set<string>(Object.values(MailComposer.MailComposerStatus));
const expected =
  '支持富文本与附件的平台拉起邮件草稿并返回合法状态；基于 mailto: 协议的平台拦截并返回 ERR_MAIL_FORMAT。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!(await MailComposer.isAvailableAsync())) {
      throw new CaseConditionError('当前设备未安装或未配置可用邮件客户端。');
    }
    const tempFile = new File(Paths.cache, `expo-mail-demo-${Date.now()}.txt`);
    try {
      tempFile.create({ overwrite: true });
      tempFile.write('Expo SDK 57 MailComposer attachment probe.');
      const result = await MailComposer.composeAsync({
        recipients: ['qa-demo@example.com'],
        subject: 'HTML 与附件测试',
        body: '<b>Expo</b> 附件测试',
        isHtml: true,
        attachments: [tempFile.uri],
      });
      assertResult(
        Boolean(result) && validStatuses.has(result.status),
        '返回了无效的邮件状态：' + JSON.stringify(result)
      );
      return `composeAsync(HTML + 附件) 返回 status=${result.status}。请人工核对正文格式与附件后关闭草稿。`;
    } catch (error) {
      const code = (error as { code?: string })?.code;
      const msg = error instanceof Error ? error.message : String(error);
      if (code === 'ERR_MAIL_FORMAT') {
        throw new CaseConditionError(
          `当前平台（${Platform.OS}）基于标准 mailto: 协议拉起邮件客户端，不支持 HTML 富文本或本地文件附件，已按预期拦截并返回 ERR_MAIL_FORMAT（${msg}）。`
        );
      }
      throw error;
    } finally {
      try {
        if (tempFile.exists) tempFile.delete();
      } catch {}
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'设备需安装可用邮件客户端。临时附件创建于 Paths.cache 并在结束后自动清理，支持 iOS、Android 与 HarmonyOS。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「测试 HTML 与附件草稿」。'}</Text>
        <Text>{'2. 在支持平台核对富文本与附件；在基于 mailto: 的平台核对 ERR_MAIL_FORMAT 条件提示。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="HTML 正文与附件草稿边界校验">
        <ActionButton
          label="测试 HTML 与附件草稿"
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

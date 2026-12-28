import { File, Paths } from 'expo-file-system';
import * as API from 'expo-sms';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'iOS / Android 使用临时 PNG 拉起彩信草稿（取消返回 cancelled 或 unknown）；HarmonyOS 拦截附件并返回 ERR_SMS_ATTACHMENT（条件不满足）。';

const SAMPLE_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function base64ToBytes(input: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = input.replace(/=+$/, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let pos = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = alphabet.indexOf(clean[i]!);
    const b = alphabet.indexOf(clean[i + 1]!);
    const c = i + 2 < clean.length ? alphabet.indexOf(clean[i + 2]!) : 0;
    const d = i + 3 < clean.length ? alphabet.indexOf(clean[i + 3]!) : 0;
    const triple = (a << 18) | (b << 12) | (c << 6) | d;
    if (pos < out.length) out[pos++] = (triple >> 16) & 0xff;
    if (pos < out.length) out[pos++] = (triple >> 8) & 0xff;
    if (pos < out.length) out[pos++] = triple & 0xff;
  }
  return out;
}

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!(await API.isAvailableAsync())) {
      throw new CaseConditionError(`当前设备（${Platform.OS}）未提供短信服务。`);
    }
    const tempFile = new File(Paths.cache, 'expo-sms-sample.png');
    tempFile.write(base64ToBytes(SAMPLE_PNG_BASE64));
    try {
      let result: API.SMSResponse;
      try {
        const attachmentUri =
          Platform.OS === 'android' && tempFile.contentUri ? tempFile.contentUri : tempFile.uri;
        result = await API.sendSMSAsync('2025550100', 'Expo SMS Attachment Demo', {
          attachments: {
            uri: attachmentUri,
            mimeType: 'image/png',
            filename: 'expo-sms-sample.png',
          },
        });
      } catch (error) {
        if (String(Platform.OS) === 'harmony') {
          assertResult(
            /ERR_SMS_ATTACHMENT|MMS attachments are not supported/i.test(String(error)),
            `HarmonyOS 拒绝原因不符合附件限制：${String(error)}`
          );
          throw new CaseConditionError(
            'HarmonyOS 系统短信（sms: URI）暂不支持携带彩信附件，已按预期拦截并返回 ERR_SMS_ATTACHMENT。'
          );
        }
        if (Platform.OS === 'android' && /FileUriExposedException/i.test(String(error))) {
          throw new CaseConditionError(
            'Android 7+ 跨应用分享附件必须使用 content://（FileProvider）URI，当前缓存文件未暴露为 content://。'
          );
        }
        throw error;
      }
      if (String(Platform.OS) === 'harmony') {
        throw new Error('HarmonyOS 携带附件未触发预期的 ERR_SMS_ATTACHMENT 拒绝。');
      }
      assertResult(
        result.result === 'cancelled' || result.result === 'unknown',
        `本用例仅验证彩信草稿与取消，实际返回：${result.result}`
      );
      return `已拉起带附件短信草稿并取消（result=${result.result}）。`;
    } finally {
      if (tempFile.exists) {
        tempFile.delete();
      }
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          {'使用支持短信服务的测试设备。用例会在缓存目录临时生成 1×1 PNG 附件并在结束后清理。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {'1. 点击「发送带附件短信草稿」。\n2. iOS / Android 核对彩信草稿附件后取消返回；HarmonyOS 查看系统能力限制说明（ERR_SMS_ATTACHMENT）。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="发送带附件短信草稿">
        <ActionButton
          label="发送带附件短信草稿"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          expected={expected}
          manual={String(Platform.OS) !== 'harmony' && state.phase === 'success'}
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

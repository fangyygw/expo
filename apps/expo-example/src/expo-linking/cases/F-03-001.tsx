import { useState } from 'react';
import { Platform } from 'react-native';
import * as API from 'expo-linking';

import { assertResult } from '../../validation/publicTypes';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-03-001']!;

export default function TestCase() {
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];

    const ownSupported = await API.canOpenURL('expoexample:///');
    entries.push(`[1] canOpenURL("expoexample:///") => ${String(ownSupported)} (期望 true)`);
    assertResult(ownSupported === true, '本应用已登记的 expoexample:/// 协议未返回 true。');

    const telSupported = await API.canOpenURL('tel:10086');
    entries.push(`[2] canOpenURL("tel:10086") => ${String(telSupported)} (期望 true)`);
    assertResult(telSupported === true, 'tel:10086 协议未返回 true。');

    const smsSupported = await API.canOpenURL('sms:10086');
    entries.push(`[3] canOpenURL("sms:10086") => ${String(smsSupported)} (期望 true)`);
    assertResult(smsSupported === true, 'sms:10086 协议未返回 true。');

    // RN on iOS resolves a relative string as a file URL and rejects the
    // query. A rejection for some unrelated error must still fail this case.
    const invalidSupported = await API.canOpenURL('not a valid url').catch((error) => {
      if (Platform.OS === 'ios' && /Unable to open URL: file:/i.test(String(error))) {
        entries.push('[4] iOS 拒绝解析为本地文件的无协议地址');
        return false;
      }
      throw error;
    });
    const expectedInvalid = Platform.OS === 'web';
    entries.push(`[4] canOpenURL("not a valid url") => ${String(invalidSupported)} (期望 ${String(expectedInvalid)})`);
    assertResult(
      invalidSupported === expectedInvalid,
      `非法无协议地址返回异常，期望 ${String(expectedInvalid)}，实际 ${String(invalidSupported)}`
    );

    let rejectedEmpty = false;
    try {
      await API.canOpenURL('');
    } catch (error) {
      rejectedEmpty = true;
      entries.push(`[5] canOpenURL("") => 按预期抛出异常 (${error instanceof Error ? error.message : String(error)})`);
    }
    assertResult(rejectedEmpty, '传入空字符串时 canOpenURL 未抛出参数校验错误。');

    setLogs(entries);
    return 'expoexample:///=true，tel/sms=true，非法链接安全返回 false，空链接拦截通过';
  }

  return (
    <LinkingCase spec={spec} execute={verify}>
      <StepLogBox lines={logs} />
    </LinkingCase>
  );
}

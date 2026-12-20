import { useState } from 'react';
import { Platform } from 'react-native';
import * as API from 'expo-linking';

import { CaseConditionError } from '../../registry';
import { ActionButton } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-03-002']!;

export default function TestCase() {
  const [logs, setLogs] = useState<string[]>([]);
  const [openingWeb, setOpeningWeb] = useState(false);

  async function openExternalDoc() {
    setOpeningWeb(true);
    try {
      const target = 'https://docs.expo.dev/versions/latest/sdk/linking/';
      const ok = await API.openURL(target);
      setLogs((prev) => [...prev, `[外部网页] openURL("${target}") => ${String(ok)}，请目视确认系统浏览器已打开。`]);
    } catch (error) {
      setLogs((prev) => [...prev, `[外部网页] 打开失败: ${error instanceof Error ? error.message : String(error)}`]);
    } finally {
      setOpeningWeb(false);
    }
  }

  async function verify() {
    if (Platform.OS === 'web') {
      throw new CaseConditionError('Web 端 openURL 会直接跳转当前标签页，请在移动端客户端测试本应用深链。');
    }

    const entries: string[] = [];
    const stamp = String(Date.now());
    const targetUrl = API.createURL('case/F-03-002', {
      scheme: 'expoexample',
      isTripleSlashed: true,
      queryParams: { module: 'expo-linking', openProbe: stamp },
    });
    entries.push(`[1] 生成本应用自环深链: ${targetUrl}`);

    const canOpen = await API.canOpenURL(targetUrl);
    entries.push(`[2] canOpenURL 检查: ${String(canOpen)}`);
    assertResult(canOpen === true, `canOpenURL 未识别本应用测试深链: ${targetUrl}`);

    let receivedUrl: string | null = null;
    const subscription = API.addEventListener('url', ({ url }) => {
      const parsed = API.parse(url);
      if (parsed.scheme === 'expoexample' && parsed.queryParams?.openProbe === stamp) {
        receivedUrl = url;
      }
    });

    try {
      const opened = await API.openURL(targetUrl);
      entries.push(`[3] openURL 返回值: ${String(opened)} (期望 true)`);
      assertResult(opened === true, `openURL 未返回 true，实际返回 ${String(opened)}`);

      for (let tick = 0; tick < 30 && !receivedUrl; tick++) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      entries.push(`[4] 系统回传深链校验: ${receivedUrl ?? '超时未收到'}`);
      assertResult(receivedUrl !== null, 'openURL 返回成功但未收到系统回传的本轮深链事件。');

      setLogs(entries);
      return `openURL 返回 true 且系统成功回传深链（openProbe=${stamp}）`;
    } finally {
      subscription.remove();
    }
  }

  return (
    <LinkingCase
      spec={spec}
      execute={verify}
      extraActions={
        <ActionButton
          label="打开外部网页"
          tone="secondary"
          disabled={openingWeb}
          onPress={() => void openExternalDoc()}
        />
      }
    >
      <StepLogBox lines={logs} />
    </LinkingCase>
  );
}

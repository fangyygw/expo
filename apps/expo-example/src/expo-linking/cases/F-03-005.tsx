import { useState } from 'react';
import { Platform } from 'react-native';
import * as API from 'expo-linking';

import { CaseConditionError } from '../../registry';
import { assertResult } from '../../validation/publicTypes';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-03-005']!;

export default function TestCase() {
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    if (Platform.OS === 'web') {
      throw new CaseConditionError('Web 端不会派发原生深链事件，请在 HarmonyOS / Android / iOS 客户端测试。');
    }

    const entries: string[] = [];
    const stamp = String(Date.now());
    const url = API.createURL('case/F-03-005', {
      scheme: 'expoexample',
      isTripleSlashed: true,
      queryParams: { module: 'expo-linking', demoMarker: stamp },
    });
    entries.push(`[1] 生成测试深链: ${url}`);

    let matchedUrl: string | null = null;
    const subscription = API.addEventListener('url', ({ url: received }) => {
      const parsed = API.parse(received);
      if (parsed.scheme === 'expoexample' && parsed.queryParams?.demoMarker === stamp) {
        matchedUrl = received;
      }
    });
    entries.push('[2] 已注册 addEventListener("url", handler)');

    try {
      const opened = await API.openURL(url);
      entries.push(`[3] 调用 openURL 触发派发 => ${String(opened)}`);
      for (let tick = 0; tick < 30 && !matchedUrl; tick++) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      entries.push(`[4] 监听回调结果: ${matchedUrl ?? '3 秒内未收到匹配事件'}`);
      assertResult(matchedUrl !== null, '没有收到与本轮 demoMarker 匹配的 URL 事件。');
    } finally {
      subscription.remove();
      entries.push('[5] 已调用 subscription.remove() 清理监听');
      setLogs(entries);
    }

    return `收到匹配事件（scheme=expoexample, demoMarker=${stamp}），监听已清理`;
  }

  return (
    <LinkingCase spec={spec} execute={verify}>
      <StepLogBox lines={logs} />
    </LinkingCase>
  );
}

import { useState } from 'react';
import { Platform } from 'react-native';
import * as API from 'expo-linking';

import { ActionButton } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-02-003']!;

export default function TestCase() {
  const current = API.useLinkingURL();
  const [logs, setLogs] = useState<string[]>([]);
  const [injecting, setInjecting] = useState(false);

  async function triggerSelfLink() {
    setInjecting(true);
    try {
      const hookProbe = String(Date.now());
      const url = API.createURL('case/F-02-003', {
        scheme: 'expoexample',
        isTripleSlashed: true,
        queryParams: { module: 'expo-linking', hookProbe },
      });
      await API.openURL(url);
      setLogs((prev) => [...prev, `[辅助] 已派发测试深链: ${url}，上方 Hook 实时值应自动刷新。`]);
    } catch (error) {
      setLogs((prev) => [...prev, `[辅助] 派发失败: ${error instanceof Error ? error.message : String(error)}`]);
    } finally {
      setInjecting(false);
    }
  }

  async function verify() {
    const entries: string[] = [];
    const latest = API.getLinkingURL();
    entries.push(`[1] Hook 当前值 useLinkingURL() => ${current === null ? 'null' : current}`);
    entries.push(`[2] 同步缓存 getLinkingURL() => ${latest === null ? 'null' : latest}`);

    if (current === null) {
      assertResult(latest === null, `Hook 返回 null，但原生缓存为 ${latest}。`);
      entries.push('[3] 判定: 两者均为 null，状态一致');
      setLogs(entries);
      return 'null（当前没有深链，与 getLinkingURL 一致）';
    }

    const parsed = API.parse(current);
    entries.push(`[3] parse 结果: scheme=${parsed.scheme}, path=${parsed.path}, queryParams=${JSON.stringify(parsed.queryParams)}`);
    assertResult(typeof current === 'string' && Boolean(parsed.scheme), `Hook 地址无法解析: ${current}`);
    setLogs(entries);
    return `Hook=${current}（协议=${parsed.scheme}，路径=${parsed.path ?? 'null'}）`;
  }

  return (
    <LinkingCase
      spec={spec}
      execute={verify}
      statusRows={[
        { label: 'Hook 当前实时值', value: current ?? 'null（未收到深链）' },
      ]}
      extraActions={
        Platform.OS !== 'web' ? (
          <ActionButton
            label="发送测试深链观察更新"
            tone="secondary"
            disabled={injecting}
            onPress={() => void triggerSelfLink()}
          />
        ) : null
      }
    >
      <StepLogBox lines={logs} />
    </LinkingCase>
  );
}

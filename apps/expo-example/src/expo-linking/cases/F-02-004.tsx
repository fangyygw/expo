import { useState } from 'react';
import { Platform } from 'react-native';
import * as API from 'expo-linking';

import { ActionButton } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-02-004']!;

export default function TestCase() {
  const current = API.useURL();
  const [logs, setLogs] = useState<string[]>([]);
  const [injecting, setInjecting] = useState(false);

  async function triggerSelfLink() {
    setInjecting(true);
    try {
      const hookProbe = String(Date.now());
      const url = API.createURL('case/F-02-004', {
        scheme: 'expoexample',
        isTripleSlashed: true,
        queryParams: { module: 'expo-linking', hookProbe },
      });
      await API.openURL(url);
      setLogs((prev) => [...prev, `[辅助] 已派发测试深链: ${url}，上方 useURL() 实时值应自动刷新。`]);
    } catch (error) {
      setLogs((prev) => [...prev, `[辅助] 派发失败: ${error instanceof Error ? error.message : String(error)}`]);
    } finally {
      setInjecting(false);
    }
  }

  async function verify() {
    const entries: string[] = [];
    entries.push(`[1] Hook 当前值 useURL() => ${current === null ? 'null' : current}`);

    if (current === null) {
      entries.push('[2] 判定: 当前未收到深链，返回 null 符合预期');
      setLogs(entries);
      return 'null（当前没有深链）';
    }

    const parsed = API.parse(current);
    entries.push(`[2] parse 结果: scheme=${parsed.scheme}, path=${parsed.path}, queryParams=${JSON.stringify(parsed.queryParams)}`);
    assertResult(typeof current === 'string' && Boolean(parsed.scheme), `useURL 返回地址无法解析: ${current}`);
    setLogs(entries);
    return `useURL=${current}（协议=${parsed.scheme}，路径=${parsed.path ?? 'null'}）`;
  }

  return (
    <LinkingCase
      spec={spec}
      execute={verify}
      statusRows={[
        { label: 'useURL() 实时值', value: current ?? 'null（未收到深链）' },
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

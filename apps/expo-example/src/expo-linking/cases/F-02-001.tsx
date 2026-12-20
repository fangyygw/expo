import { useState } from 'react';
import { Platform } from 'react-native';
import * as API from 'expo-linking';

import { ActionButton } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-02-001']!;

export default function TestCase() {
  const [logs, setLogs] = useState<string[]>([]);
  const [injecting, setInjecting] = useState(false);

  async function triggerSelfLink() {
    setInjecting(true);
    try {
      const probe = String(Date.now());
      const url = API.createURL('case/F-02-001', {
        scheme: 'expoexample',
        isTripleSlashed: true,
        queryParams: { module: 'expo-linking', probe },
      });
      await API.openURL(url);
      setLogs((prev) => [...prev, `[辅助] 已触发测试深链: ${url}，请再次点击「${spec.action}」校验。`]);
    } catch (error) {
      setLogs((prev) => [...prev, `[辅助] 触发失败: ${error instanceof Error ? error.message : String(error)}`]);
    } finally {
      setInjecting(false);
    }
  }

  async function verify() {
    const entries: string[] = [];
    const value = await API.getInitialURL();
    entries.push(`[1] await getInitialURL() => ${value === null ? 'null' : value}`);

    if (value === null) {
      entries.push('[2] 判定: 当前未通过深链启动，返回 null 符合预期');
      setLogs(entries);
      return 'null（当前没有深链缓存）';
    }

    const parsed = API.parse(value);
    entries.push(`[2] parse 结果: scheme=${parsed.scheme}, path=${parsed.path}, queryParams=${JSON.stringify(parsed.queryParams)}`);
    assertResult(typeof value === 'string' && Boolean(parsed.scheme), `初始地址无法解析有效协议: ${value}`);
    setLogs(entries);
    return `URL=${value}（协议=${parsed.scheme}，路径=${parsed.path ?? 'null'}）`;
  }

  return (
    <LinkingCase
      spec={spec}
      execute={verify}
      extraActions={
        Platform.OS !== 'web' ? (
          <ActionButton
            label="触发测试深链"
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

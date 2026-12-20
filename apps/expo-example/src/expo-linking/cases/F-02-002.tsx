import { useState } from 'react';
import { Platform } from 'react-native';
import * as API from 'expo-linking';

import { ActionButton } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-02-002']!;

export default function TestCase() {
  const [logs, setLogs] = useState<string[]>([]);
  const [injecting, setInjecting] = useState(false);

  async function triggerSelfLink() {
    setInjecting(true);
    try {
      const probe = String(Date.now());
      const url = API.createURL('case/F-02-002', {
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
    const syncValue = API.getLinkingURL();
    const asyncValue = await API.getInitialURL();
    entries.push(`[1] 同步 getLinkingURL() => ${syncValue === null ? 'null' : syncValue}`);
    entries.push(`[2] 异步 getInitialURL() => ${asyncValue === null ? 'null' : asyncValue}`);
    if (String(Platform.OS) === 'harmony') {
      assertResult(
        syncValue === asyncValue,
        `HarmonyOS 同步与异步启动地址不一致: sync=${String(syncValue)}, async=${String(asyncValue)}`
      );
      entries.push('[3] 一致性校验: getLinkingURL() === await getInitialURL() 通过');
    }

    if (syncValue === null) {
      entries.push('[4] 判定: 当前没有深链缓存，返回 null 符合预期');
      setLogs(entries);
      return 'null（当前没有深链缓存，且与 getInitialURL() 一致）';
    }

    const parsed = API.parse(syncValue);
    entries.push(`[4] parse 结果: scheme=${parsed.scheme}, path=${parsed.path}, queryParams=${JSON.stringify(parsed.queryParams)}`);
    assertResult(typeof syncValue === 'string' && Boolean(parsed.scheme), `同步地址无法解析: ${syncValue}`);
    setLogs(entries);
    return `URL=${syncValue}（协议=${parsed.scheme}，路径=${parsed.path ?? 'null'}）`;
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

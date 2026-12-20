import { useState } from 'react';
import { Platform } from 'react-native';
import * as API from 'expo-linking';

import { CaseConditionError } from '../../registry';
import { ActionButton } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-02-006']!;

export default function TestCase() {
  const hookUrl = API.useLinkingURL();
  const [cached, setCached] = useState<string | null>(() => API.getLinkingURL());
  const [logs, setLogs] = useState<string[]>([]);
  const [injecting, setInjecting] = useState(false);

  const displayedCache = cached ?? hookUrl;

  async function seedInitialURL() {
    setInjecting(true);
    try {
      const clearProbe = String(Date.now());
      const url = API.createURL('case/F-02-006', {
        scheme: 'expoexample',
        isTripleSlashed: true,
        queryParams: { module: 'expo-linking', clearProbe },
      });
      await API.openURL(url);
      for (let i = 0; i < 20; i++) {
        const current = API.getLinkingURL();
        if (current && current.includes(clearProbe)) {
          setCached(current);
          setLogs([`[前置] 已成功写入测试深链缓存: ${current}`, '[提示] 现在请点击「清除缓存启动地址」执行验证。']);
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      const fallback = API.getLinkingURL();
      setCached(fallback);
      setLogs([`[前置] 已触发深链，当前缓存: ${fallback ?? 'null'}`]);
    } catch (error) {
      setLogs([`[前置] 写入深链失败: ${error instanceof Error ? error.message : String(error)}`]);
    } finally {
      setInjecting(false);
    }
  }

  async function verify() {
    if (Platform.OS === 'web') {
      throw new CaseConditionError('Web 平台不支持清除当前浏览器地址栏（clearInitialURL 为空操作）。');
    }
    const entries: string[] = [];
    const before = API.getLinkingURL();
    setCached(before);
    entries.push(`[1] 清除前 getLinkingURL() => ${before ?? 'null'}`);
    if (!before) {
      setLogs(entries);
      throw new CaseConditionError(
        '当前没有可清除的深链缓存：请先点击上方「1. 写入测试深链缓存」按钮，或通过 expoexample:/// 拉起应用后再测。'
      );
    }

    API.clearInitialURL();
    entries.push('[2] 已调用 clearInitialURL()');

    const afterSync = API.getLinkingURL();
    const afterAsync = await API.getInitialURL();
    setCached(afterSync);
    entries.push(`[3] 清除后 getLinkingURL() => ${afterSync ?? 'null'}`);
    entries.push(`[4] 清除后 getInitialURL() => ${afterAsync ?? 'null'}`);

    assertResult(afterSync === null, `清除后 getLinkingURL() 仍返回 ${afterSync}`);
    if (String(Platform.OS) === 'harmony') {
      assertResult(afterAsync === null, `HarmonyOS 清除后 getInitialURL() 仍返回 ${afterAsync}`);
    }

    setLogs(entries);
    return `清除前=${before} → 清除后 getLinkingURL()=null`;
  }

  return (
    <LinkingCase
      spec={spec}
      execute={verify}
      statusRows={[
        { label: '当前缓存深链', value: displayedCache ?? 'null（需先写入深链）' },
      ]}
      extraActions={
        Platform.OS !== 'web' ? (
          <ActionButton
            label="1. 写入测试深链缓存"
            tone="secondary"
            disabled={injecting}
            onPress={() => void seedInitialURL()}
          />
        ) : null
      }
    >
      <StepLogBox lines={logs} />
    </LinkingCase>
  );
}

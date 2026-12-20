import { useState } from 'react';
import { Platform } from 'react-native';
import * as API from 'expo-linking';

import { assertResult } from '../../validation/publicTypes';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-01-001']!;

export default function TestCase() {
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];

    const cnUrl = 'expoexample://host/path?q=%E4%B8%AD%E6%96%87';
    const parsedCn = API.parse(cnUrl);
    entries.push(`[1] 输入: ${cnUrl}`);
    entries.push(`    解析: scheme=${parsedCn.scheme}, hostname=${parsedCn.hostname}, path=${parsedCn.path}, q=${parsedCn.queryParams?.q}`);
    assertResult(
      parsedCn.scheme === 'expoexample' &&
        parsedCn.hostname === 'host' &&
        parsedCn.path === 'path' &&
        parsedCn.queryParams?.q === '中文',
      `中文深链解析不符: ${JSON.stringify(parsedCn)}`
    );

    const isHarmony = String(Platform.OS) === 'harmony';
    const tripleUrl = isHarmony
      ? 'expoexample:///details/42?ratio=100%25&tag=a%2Bb'
      : 'expoexample:///details/42?tag=a%2Bb';
    const parsedTriple = API.parse(tripleUrl);
    entries.push(`[2] 输入: ${tripleUrl}`);
    entries.push(
      `    解析: scheme=${parsedTriple.scheme}, path=${parsedTriple.path}, tag=${parsedTriple.queryParams?.tag}` +
        (isHarmony ? `, ratio=${parsedTriple.queryParams?.ratio}` : '')
    );
    assertResult(
      parsedTriple.scheme === 'expoexample' &&
        parsedTriple.path === 'details/42' &&
        parsedTriple.queryParams?.tag === 'a+b' &&
        (!isHarmony || parsedTriple.queryParams?.ratio === '100%'),
      `三斜杠或特殊参数解析不符: ${JSON.stringify(parsedTriple)}`
    );

    let rejectedEmpty = false;
    try {
      API.parse('');
    } catch (error) {
      rejectedEmpty = true;
      entries.push(`[3] 空地址校验: 按预期抛出异常 (${error instanceof Error ? error.message : String(error)})`);
    }
    assertResult(rejectedEmpty, '传入空字符串时未抛出校验异常。');

    setLogs(entries);
    return `3 组解析与校验全部通过（q="${parsedCn.queryParams?.q}", tag="${parsedTriple.queryParams?.tag}", 空链拦截=true）`;
  }

  return (
    <LinkingCase spec={spec} execute={verify}>
      <StepLogBox lines={logs} />
    </LinkingCase>
  );
}

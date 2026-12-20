import { useState } from 'react';
import * as API from 'expo-linking';

import { assertResult } from '../../validation/publicTypes';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-01-002']!;

export default function TestCase() {
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    const value = '中文 a+b';

    const doubleSlash = API.createURL('verification', {
      scheme: 'expoexample',
      queryParams: { value, empty: '', skipped: undefined },
    });
    const parsedDouble = API.parse(doubleSlash);
    entries.push(`[1] 双斜杠生成: ${doubleSlash}`);
    entries.push(`    反向解析: scheme=${parsedDouble.scheme}, value="${parsedDouble.queryParams?.value}", empty="${parsedDouble.queryParams?.empty}"`);
    assertResult(doubleSlash.startsWith('expoexample://'), `未生成双斜杠协议头: ${doubleSlash}`);
    assertResult(!doubleSlash.includes('skipped='), 'undefined 参数未被过滤。');
    assertResult(parsedDouble.queryParams?.value === value, `参数丢失或转义不符: ${parsedDouble.queryParams?.value}`);
    assertResult(parsedDouble.queryParams?.empty === '', '空字符串参数未保留。');

    const tripleSlash = API.createURL('nested/page', {
      scheme: 'expoexample',
      isTripleSlashed: true,
      queryParams: { from: 'qa' },
    });
    const parsedTriple = API.parse(tripleSlash);
    entries.push(`[2] 三斜杠生成: ${tripleSlash}`);
    entries.push(`    反向解析: scheme=${parsedTriple.scheme}, path=${parsedTriple.path}, from=${parsedTriple.queryParams?.from}`);
    assertResult(tripleSlash.startsWith('expoexample:///'), `未生成三斜杠协议头: ${tripleSlash}`);
    assertResult(parsedTriple.path === 'nested/page' && parsedTriple.queryParams?.from === 'qa', '三斜杠路径或参数不符。');

    setLogs(entries);
    return `双斜杠(${doubleSlash}) 与三斜杠(${tripleSlash}) 均通过往返解析校验`;
  }

  return (
    <LinkingCase spec={spec} execute={verify}>
      <StepLogBox lines={logs} />
    </LinkingCase>
  );
}

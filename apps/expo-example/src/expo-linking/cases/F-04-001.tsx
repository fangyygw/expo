import { useState } from 'react';
import { Platform } from 'react-native';
import * as API from 'expo-linking';

import { assertResult } from '../../validation/publicTypes';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-04-001']!;

export default function TestCase() {
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const isHarmony = String(Platform.OS) === 'harmony';
    const samples = [
      { label: '中文+空格+加号', value: '中文 a+b' },
      { label: '查询分隔符', value: 'hello world&ok=1' },
      ...(isHarmony ? [{ label: '字面百分号(Harmony)', value: '100% 通过' }] : []),
    ];
    const entries: string[] = [];

    for (let index = 0; index < samples.length; index++) {
      const sample = samples[index]!;
      const url = API.createURL('verification', {
        scheme: 'expoexample',
        queryParams: { value: sample.value },
      });
      const parsed = API.parse(url);
      const actual = parsed.queryParams?.value;
      entries.push(`[${index + 1}] ${sample.label}: "${sample.value}"`);
      entries.push(`    生成: ${url}`);
      entries.push(`    还原: "${String(actual)}" (${actual === sample.value ? '匹配' : '不匹配'})`);
      assertResult(
        parsed.scheme === 'expoexample' && actual === sample.value,
        `样例「${sample.label}」还原失败: 期望 "${sample.value}"，实际 "${String(actual)}"`
      );
    }

    setLogs(entries);
    return `全部 ${samples.length} 组特殊字符往返解析一致`;
  }

  return (
    <LinkingCase spec={spec} execute={verify}>
      <StepLogBox lines={logs} />
    </LinkingCase>
  );
}

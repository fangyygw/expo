import { useState } from 'react';
import * as API from 'expo-linking';

import { assertResult } from '../../validation/publicTypes';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-02-005']!;

export default function TestCase() {
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    const url = await API.getInitialURL();
    const parsedInitial = await API.parseInitialURLAsync();

    entries.push(`[1] getInitialURL() => ${url === null ? 'null' : url}`);
    entries.push(
      `[2] parseInitialURLAsync() => scheme=${String(parsedInitial.scheme)}, hostname=${String(parsedInitial.hostname)}, path=${String(parsedInitial.path)}, queryParams=${JSON.stringify(parsedInitial.queryParams)}`
    );

    if (url === null) {
      assertResult(
        [parsedInitial.scheme, parsedInitial.hostname, parsedInitial.path, parsedInitial.queryParams].every(
          (item) => item === null
        ),
        `没有初始地址却返回非空字段: ${JSON.stringify(parsedInitial)}`
      );
      entries.push('[3] 校验: 初始地址为空时，四个字段均为 null');
      setLogs(entries);
      return '无初始地址，scheme/hostname/path/queryParams 均为 null';
    }

    const expectedParsed = API.parse(url);
    entries.push(`[3] 参照 parse(url) => scheme=${String(expectedParsed.scheme)}, path=${String(expectedParsed.path)}`);
    assertResult(
      typeof parsedInitial.scheme === 'string' &&
        url.startsWith(`${parsedInitial.scheme}:`) &&
        parsedInitial.scheme === expectedParsed.scheme &&
        parsedInitial.path === expectedParsed.path,
      `启动地址解析与 parse(url) 不一致: ${JSON.stringify(parsedInitial)}`
    );
    setLogs(entries);
    return `协议=${parsedInitial.scheme}，主机=${parsedInitial.hostname ?? 'null'}，路径=${parsedInitial.path ?? 'null'}`;
  }

  return (
    <LinkingCase spec={spec} execute={verify}>
      <StepLogBox lines={logs} />
    </LinkingCase>
  );
}

import { useState } from 'react';
import * as API from 'expo-linking';

import { assertResult } from '../../validation/publicTypes';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-01-003']!;

export default function TestCase() {
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const schemes = API.collectManifestSchemes();
    const entries = [
      `[1] 调用 collectManifestSchemes()`,
      `[2] 返回类型: Array=${Array.isArray(schemes)}, 数量=${schemes.length}`,
      `[3] 协议列表: ${JSON.stringify(schemes)}`,
      `[4] 包含 "expoexample": ${schemes.includes('expoexample')}`,
    ];
    assertResult(
      Array.isArray(schemes) &&
        schemes.includes('expoexample') &&
        schemes.every((item) => typeof item === 'string' && item.length > 0),
      `清单未包含 expoexample 或存在非法项: ${JSON.stringify(schemes)}`
    );
    setLogs(entries);
    return `已注册协议列表: ${JSON.stringify(schemes)}`;
  }

  return (
    <LinkingCase spec={spec} execute={verify}>
      <StepLogBox lines={logs} />
    </LinkingCase>
  );
}

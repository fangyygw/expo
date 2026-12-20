import { useState } from 'react';
import * as API from 'expo-linking';

import { assertResult } from '../../validation/publicTypes';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-01-006']!;

export default function TestCase() {
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const value = API.hasCustomScheme();
    const schemes = API.collectManifestSchemes();
    const entries = [
      `[1] 调用 hasCustomScheme() => ${String(value)}`,
      `[2] 关联清单协议 collectManifestSchemes() => ${JSON.stringify(schemes)}`,
    ];
    assertResult(value === true, `Demo 未检测到自定义协议，实际返回 ${String(value)}。`);
    setLogs(entries);
    return `hasCustomScheme() === true（已配置协议: ${schemes.join(', ')}）`;
  }

  return (
    <LinkingCase spec={spec} execute={verify}>
      <StepLogBox lines={logs} />
    </LinkingCase>
  );
}

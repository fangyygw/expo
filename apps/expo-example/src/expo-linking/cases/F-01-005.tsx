import { useState } from 'react';
import * as API from 'expo-linking';

import { assertResult } from '../../validation/publicTypes';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-01-005']!;

export default function TestCase() {
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const value = API.hasConstantsManifest();
    const entries = [
      `[1] 调用 hasConstantsManifest()`,
      `[2] 返回值: ${String(value)} (typeof=${typeof value})`,
      `[3] 说明: true 表示 expo-constants 已成功挂载 app.json 配置清单`,
    ];
    assertResult(value === true, `Demo 常量清单不可读，实际返回 ${String(value)}。`);
    setLogs(entries);
    return 'hasConstantsManifest() === true';
  }

  return (
    <LinkingCase spec={spec} execute={verify}>
      <StepLogBox lines={logs} />
    </LinkingCase>
  );
}

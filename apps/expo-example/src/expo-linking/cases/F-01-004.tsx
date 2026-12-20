import { useState } from 'react';
import * as API from 'expo-linking';

import { assertResult } from '../../validation/publicTypes';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-01-004']!;

export default function TestCase() {
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const defaultResolved = API.resolveScheme({ isSilent: true });
    const explicitMatched = API.resolveScheme({ scheme: 'expoexample' });
    const explicitCustom = API.resolveScheme({ scheme: 'custom-test', isSilent: true });

    const entries = [
      `[1] 默认清单解析 resolveScheme({ isSilent: true }) => "${defaultResolved}"`,
      `[2] 显式匹配协议 resolveScheme({ scheme: 'expoexample' }) => "${explicitMatched}"`,
      `[3] 显式自定义协议 resolveScheme({ scheme: 'custom-test', isSilent: true }) => "${explicitCustom}"`,
    ];

    assertResult(defaultResolved === 'expoexample', `默认协议解析不符，期望 expoexample，实际 ${defaultResolved}`);
    assertResult(explicitMatched === 'expoexample', `显式协议匹配失败，实际 ${explicitMatched}`);
    assertResult(explicitCustom === 'custom-test', `自定义协议透传失败，实际 ${explicitCustom}`);

    setLogs(entries);
    return `默认=${defaultResolved}，显式=${explicitMatched}，自定义=${explicitCustom}`;
  }

  return (
    <LinkingCase spec={spec} execute={verify}>
      <StepLogBox lines={logs} />
    </LinkingCase>
  );
}

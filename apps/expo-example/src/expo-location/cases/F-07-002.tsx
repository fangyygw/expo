import { useState } from 'react';
import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Note, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '返回布尔值，与系统定位开关一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const steps: string[] = ['[步骤1] 调用 hasServicesEnabledAsync()'];
    const value = await API.hasServicesEnabledAsync();
    steps.push(`[步骤2] 返回值=${String(value)} (type=${typeof value})`);
    assertResult(typeof value === 'boolean', '服务状态不是布尔值。');
    steps.push('[步骤3] 布尔类型校验通过');
    setLogs(steps);
    return steps.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用安装了定位模块的测试设备（iOS / Android / HarmonyOS 通用）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「检查系统定位开关」，记下返回值。'}</Text>
        <Text>{'2. 在系统设置切换定位开关，回到页面重新读取，核对「交互测试」日志与「执行结果」。验完恢复原设置。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="检查系统定位开关">
        <ActionButton
          label="检查系统定位开关"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        {logs.length > 0 ? <Note>{logs.join('\n')}</Note> : null}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}

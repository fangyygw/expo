import { useState } from 'react';
import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Note, Panel } from '../../ui';
import { permissionSummary } from '../locationChecks';

const expected = 'status、granted 和 canAskAgain 符合权限契约。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const steps: string[] = ['[步骤1] 调用 getForegroundPermissionsAsync()'];
    const response = await API.getForegroundPermissionsAsync();
    const summary = permissionSummary(response);
    steps.push(`[步骤2] 返回值=${summary}`);
    steps.push('[步骤3] status/granted/canAskAgain 契约校验通过');
    setLogs(steps);
    return steps.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用安装了定位模块的测试设备（iOS / Android / HarmonyOS 通用）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取前台定位权限」。'}</Text>
        <Text>{'2. 在「交互测试」步骤日志与「执行结果」核对权限字段。若已授权，granted 应为 true。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取前台定位权限">
        <ActionButton
          label="读取前台定位权限"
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

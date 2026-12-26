import { useState } from 'react';
import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Note, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { names } from '../../backgroundTestTasks';
import {
  errorCode,
  formatBackgroundConditionError,
  isBackgroundConditionCode,
} from '../locationChecks';

const expected = '返回布尔值。若已启动对应任务为 true，停止后为 false。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const steps: string[] = [`[步骤1] 调用 hasStartedGeofencingAsync("${names.fence}")`];
    let result: boolean;
    try {
      result = await API.hasStartedGeofencingAsync(names.fence);
    } catch (err) {
      const code = errorCode(err);
      if (isBackgroundConditionCode(code)) {
        const msg = formatBackgroundConditionError(code, 'fence');
        steps.push(`[步骤2] 条件不满足：${msg}`);
        setLogs(steps);
        throw new CaseConditionError(msg);
      }
      steps.push(`[步骤2] 异常：${err instanceof Error ? err.message : String(err)}`);
      setLogs(steps);
      throw err;
    }
    steps.push(`[步骤2] 返回值=${String(result)} (type=${typeof result})`);
    assertResult(typeof result === 'boolean', '任务状态不是布尔值。');
    steps.push('[步骤3] 布尔类型校验通过');
    setLogs(steps);
    return steps.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用安装了定位模块的测试设备（iOS / Android / HarmonyOS 通用）。使用已有后台测试任务名，查询不会启动任务。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「确认待测任务状态 · 地理围栏」。'}</Text>
        <Text>{'2. 查看「交互测试」中的步骤日志及「执行结果」中对应任务的状态。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="确认待测任务状态 · 地理围栏">
        <ActionButton
          label="确认待测任务状态 · 地理围栏"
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

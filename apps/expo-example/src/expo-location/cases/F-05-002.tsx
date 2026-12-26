import { useState } from 'react';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Note, Panel } from '../../ui';
import { checkTaskLifecycle } from '../locationChecks';

const expected = '通过注册状态确认任务已启动。本页创建的任务最后会清理并验证已停止。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    try {
      const output = await checkTaskLifecycle('location', false);
      setLogs(output.split('\n'));
      return output;
    } catch (err) {
      setLogs([`[结果] ${err instanceof Error ? err.message : String(err)}`]);
      throw err;
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          {'使用定位服务已开启的设备（iOS / Android / HarmonyOS 通用），先授予前台与后台定位权限，并停止同名手动任务。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「启动后检查注册 · 后台定位」。如果任务已在运行，先到后台定位场景停止它。'}</Text>
        <Text>{'2. 查看「交互测试」中的步骤日志及「执行结果」中对应任务的状态。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="启动后检查注册 · 后台定位">
        <ActionButton
          label="启动后检查注册 · 后台定位"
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

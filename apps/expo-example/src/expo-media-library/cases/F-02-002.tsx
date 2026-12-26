import { useState } from 'react';
import { Text } from 'react-native';
import { usePermissions } from 'expo-media-library';
import { permissionSummary } from '../mediaFixtures';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'usePermissions 返回完整三元组 [permissionResponse, requestPermission, getPermission]，状态与 granted / canAskAgain 字段一致。';

export default function TestCase() {
  const [steps, setSteps] = useState<string[]>([]);
  const { state, run } = useCaseResult();
  const [permissionResponse, requestPermission, getPermission] = usePermissions({
    writeOnly: false,
    granularPermissions: ['photo'],
  });

  async function verify() {
    const logs: string[] = [];
    assertResult(
      typeof requestPermission === 'function',
      'usePermissions[1] requestPermission 应为函数'
    );
    assertResult(
      typeof getPermission === 'function',
      'usePermissions[2] getPermission 应为函数'
    );
    if (permissionResponse !== null) {
      logs.push('初始 permissionResponse：' + permissionSummary(permissionResponse));
    } else {
      logs.push('初始 permissionResponse：null（尚未完成首轮查询）');
    }
    const fetched = await getPermission();
    logs.push('getPermission()：' + permissionSummary(fetched));
    const requested = await requestPermission();
    logs.push('requestPermission()：' + permissionSummary(requested));
    setSteps(logs);
    return logs.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'适用于 iOS / Android / HarmonyOS 移动端测试包，保持应用在前台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取权限 Hook」，校验 usePermissions 返回的 [permissionResponse, requestPermission, getPermission] 三元组。'}</Text>
        <Text>{'2. 程序会依次核对初始响应、调用 getPermission() 与 requestPermission()；若弹出系统权限窗，请允许或拒绝。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取权限 Hook'}>
        <ActionButton
          label={'读取权限 Hook'}
          disabled={state.phase === 'running'}
          onPress={() => {
            setSteps([]);
            void run(verify);
          }}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        {steps.map((step, index) => (
          <DataRow key={index} label={String(index + 1)} value={step} />
        ))}
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}

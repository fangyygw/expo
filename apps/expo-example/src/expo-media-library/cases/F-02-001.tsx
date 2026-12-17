import { Text } from 'react-native';
import { requestPermissionsAsync } from 'expo-media-library';
import { permissionSummary } from '../mediaFixtures';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "返回有效的授权状态以及 granted、canAskAgain。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const result = await requestPermissionsAsync(false, ['photo']);
    return permissionSummary(result);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用移动端测试包。若已授权，系统可能直接返回当前状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「请求照片权限」，如有系统提示，选择允许或拒绝。"}</Text>
        <Text>{"2. 在「执行结果」核对 status 与 granted 是否一致。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"请求照片权限"}>
        <ActionButton
          label={"请求照片权限"}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}

import { Text } from 'react-native';
import { usePermissions } from 'expo-media-library';
import { permissionSummary } from '../mediaFixtures';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "Hook 的刷新函数返回有效状态。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [, , refresh] = usePermissions({ writeOnly: false, granularPermissions: ['photo'] });

  async function verify() {
    return permissionSummary(await refresh());
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用移动端测试包，保持应用在前台。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取权限 Hook」，代码执行 usePermissions。"}</Text>
        <Text>{"2. 在「执行结果」核对实际返回和判定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取权限 Hook"}>
        <ActionButton
          label={"读取权限 Hook"}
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

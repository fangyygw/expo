import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { permissionSummary } from '../locationChecks';

const expected = "status、granted 和 canAskAgain 符合权限契约。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return permissionSummary(await API.getForegroundPermissionsAsync());
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用安装了定位模块的测试设备。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取前台定位权限」。"}</Text>
        <Text>{"2. 在「执行结果」核对权限字段。若已通过其他场景授权，granted 应为 true。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取前台定位权限"}>
        <ActionButton
          label={"读取前台定位权限"}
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

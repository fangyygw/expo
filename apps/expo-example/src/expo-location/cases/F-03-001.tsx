import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { permissionSummary } from '../locationChecks';

const expected = "授权状态字段有效且相互一致。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return permissionSummary(await API.requestForegroundPermissionsAsync());
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用安装了定位模块的测试设备。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「申请前台定位」。若出现系统授权提示，根据测试目标允许或拒绝。"}</Text>
        <Text>{"2. 在「执行结果」核对 status、granted 和 canAskAgain。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"申请前台定位"}>
        <ActionButton
          label={"申请前台定位"}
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

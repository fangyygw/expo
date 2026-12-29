import { Text } from 'react-native';
import * as API from 'expo-contacts';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { checkPermission } from '../contactFixtures';

const expected = "权限字段符合约定。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return checkPermission(await API.requestPermissionsAsync());
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"点击后会弹出系统通讯录权限弹窗，无需提前授权。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「requestPermissionsAsync」。程序弹出或查询系统通讯录权限状态。"}</Text>
        <Text>{"2. 在「执行结果」核对返回的权限字段是否符合约定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"requestPermissionsAsync"}>
        <ActionButton
          label={"requestPermissionsAsync"}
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

import { Text } from 'react-native';
import * as API from 'expo-screen-capture';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "status、granted 与 canAskAgain 符合权限返回约定。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [, , refresh] = API.usePermissions({ get: false });
  async function verify() {
    const value = await refresh();
    assertResult(['granted', 'denied', 'undetermined'].includes(value.status) &&
      value.granted === (value.status === 'granted') && typeof value.canAskAgain === 'boolean', '权限字段不一致。');
    return JSON.stringify(value);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用装有截图检测模块的移动测试包。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「刷新截图检测权限 Hook」。"}</Text>
        <Text>{"2. 查看「执行结果」，核对授权字段。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"刷新截图检测权限 Hook"}>
        <ActionButton
          label={"刷新截图检测权限 Hook"}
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

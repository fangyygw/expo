import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "可生成包含起始路由的栈状态。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const router = API.StackRouter({ initialRouteName: 'first' });
    const value = router.getInitialState({ routeNames: ['first','second'], routeParamList: { first: undefined, second: undefined }, routeGetIdList: {} });
    assertResult(value.type === 'stack' && value.routes[0]?.name === 'first' && value.index === 0, '初始化栈状态不符。');
    return '栈起始状态：' + value.routes[0]?.name;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Expo Router 测试应用。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「验证栈路由工厂」。"}</Text>
        <Text>{"2. 在「执行结果」核对调用返回或原生行为。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"验证栈路由工厂"}>
        <ActionButton
          label={"验证栈路由工厂"}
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

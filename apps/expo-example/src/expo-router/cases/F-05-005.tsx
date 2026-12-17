import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "初始化后焦点落在选定标签。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const router = API.TabRouter({ initialRouteName: 'second' });
    const value = router.getInitialState({ routeNames: ['first','second'], routeParamList: { first: undefined, second: undefined }, routeGetIdList: {} });
    assertResult(value.type === 'tab' && value.routes.length === 2 && value.routes[value.index]?.name === 'second', '标签初始状态不符。');
    return '初始标签：' + value.routes[value.index]?.name;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Expo Router 测试应用。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「验证标签路由工厂」。"}</Text>
        <Text>{"2. 在「执行结果」核对调用返回或原生行为。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"验证标签路由工厂"}>
        <ActionButton
          label={"验证标签路由工厂"}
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

import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "useCurrentRouteInfo() 返回的 pathname 以 /case/ 开头且 segments 包含 [id]。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const current = API.useCurrentRouteInfo();
  async function verify() {
    assertResult(current && current.pathname.startsWith('/case/') && current.segments.includes('[id]'), '当前路由信息与用例文件不一致。');
    return current.pathname + '；' + current.segments.join('/');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用项目 Demo，从路由导航模块进入此用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取当前路由信息」。"}</Text>
        <Text>{"2. 查看「执行结果」中的路由状态或字段回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取当前路由信息"}>
        <ActionButton
          label={"读取当前路由信息"}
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

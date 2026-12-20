import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "useRouter() 返回的实例与全局导出 router 引用一致且包含 push 方法。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const router = API.useRouter();
  async function verify() {
    assertResult(router === API.router && typeof router.push === 'function', 'Hook 未复用项目的命令式路由。');
    return '实例与 expo-router 的 router 导出一致。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用项目 Demo，从路由导航模块进入此用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「检查命令式路由对象」。"}</Text>
        <Text>{"2. 查看「执行结果」中的路由状态或字段回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"检查命令式路由对象"}>
        <ActionButton
          label={"检查命令式路由对象"}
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

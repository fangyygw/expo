import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "测试路由回显 label 和 count，正式的路由结果在该页面判定。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  function verify(): never {
    API.router.push('/router-lab/loader');
    throw new CaseConditionError('请在 Loader 样例页面点击核对按钮。');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用项目 Demo，从路由导航模块进入此用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「打开带 Loader 的路由」。"}</Text>
        <Text>{"2. 目标页点击「核对 Loader 数据」，核对 label 与 42。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"打开带 Loader 的路由"}>
        <ActionButton
          label={"打开带 Loader 的路由"}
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

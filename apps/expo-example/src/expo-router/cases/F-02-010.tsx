import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { labRoute } from '../routerLab';

const expected = "当前路径与栈深保持，查询参数更新为中文 a+b。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  function verify(): never {
    API.router.push(labRoute('base', 'setParams'));
    throw new CaseConditionError('操作和判定在独立路由栈中进行。');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用项目 Demo，从路由导航模块进入此用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「打开 setParams 测试栈」，进入 /router-lab/base。"}</Text>
        <Text>{"2. 点击「执行 setParams」，观察查询参数 marker 更新为「中文 a+b」。"}</Text>
        <Text>{"3. 点击「核对路径与栈」，确认路径与栈深不变且 Result 为 PASS。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"打开 setParams 测试栈"}>
        <ActionButton
          label={"打开 setParams 测试栈"}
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

import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { labRoute } from '../routerLab';

const expected = "在三层栈顶关闭到栈首，回到 base，栈深为 1。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  function verify(): never {
    API.router.push(labRoute('base', 'dismissAll'));
    throw new CaseConditionError('操作和判定在独立路由栈中进行。');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用项目 Demo，从路由导航模块进入此用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「打开 dismissAll 测试栈」。"}</Text>
        <Text>{"2. 如显示「准备栈」，依次打开 first 和 second。"}</Text>
        <Text>{"3. 点击「执行 dismissAll」。导航完成后点击「核对路径与栈」，查看目标位置。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"打开 dismissAll 测试栈"}>
        <ActionButton
          label={"打开 dismissAll 测试栈"}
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

import { execute } from '../../validation/checks';
import { scenarios } from '../../validation/scenarios';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "查询应返回 id=1、label=「示例」 的行对象。";

export default function TestCase() {
  const { run, state } = useCaseResult();

  async function test() {
    return execute(scenarios['expo-sqlite']![1]!);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用示例宿主内的 SQLite 模块。用例在临时内存库中执行。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「运行getFirstAsync」。程序自动创建临时表并插入 id=1、label=「示例」，再调用 getFirstAsync 查询该行。\n2. 在「执行结果」核对断言是否通过。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="运行getFirstAsync">
        <ActionButton
          label="运行getFirstAsync"
          disabled={state.phase === 'running'}
          onPress={() => void run(test)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

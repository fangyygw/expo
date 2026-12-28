import { execute } from '../../validation/checks';
import { scenarios } from '../../validation/scenarios';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "两次回滚都保留原始数据，数据库退出事务。";

export default function TestCase() {
  const { run, state } = useCaseResult();

  async function test() {
    return execute(scenarios['expo-sqlite']![6]!);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用示例宿主内的 SQLite 模块。用例在临时内存库中执行。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「运行事务提交与异常回滚」。程序自动同步与异步各提交一条记录，再分别中断删除和插入事务。\n2. 在「执行结果」核对断言是否通过。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="运行事务提交与异常回滚">
        <ActionButton
          label="运行事务提交与异常回滚"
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

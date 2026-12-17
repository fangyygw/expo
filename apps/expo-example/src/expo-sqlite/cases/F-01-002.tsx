import { checks, execute } from '../../validation/checks';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "捕获 rollback-check，记录数为 0，数据库退出事务。";

export default function TestCase() {
  const { run, state } = useCaseResult();

  async function test() {
    return execute(checks['expo-sqlite']![1]!);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用示例宿主内的 SQLite 模块。用例在临时内存库中执行。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「运行事务回滚」。程序自动创建 entries 表，自动开启事务并插入 id=1，抛出 rollback-check 并回读记录数。\n2. 在「执行结果」核对断言是否通过。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="运行事务回滚">
        <ActionButton
          label="运行事务回滚"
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

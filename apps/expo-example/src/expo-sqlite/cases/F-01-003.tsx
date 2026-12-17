import { checks, execute } from '../../validation/checks';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "快照有内容；副本在备份前为「原始」，备份后为「已改」。";

export default function TestCase() {
  const { run, state } = useCaseResult();

  async function test() {
    return execute(checks['expo-sqlite']![2]!);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用示例宿主内的 SQLite 模块。用例在临时内存库中执行。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「运行序列化、反序列化和备份」。程序自动创建 label 为「原始」的内存库并生成快照，反序列化后修改源库的 label 为「已改」，最后备份到副本。\n2. 在「执行结果」核对断言是否通过。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="运行序列化、反序列化和备份">
        <ActionButton
          label="运行序列化、反序列化和备份"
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

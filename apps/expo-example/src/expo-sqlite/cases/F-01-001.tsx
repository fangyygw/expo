import { checks, execute } from '../../validation/checks';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "写入影响 1 行；label 为「中文」、blank 为 null，payload 为 0、42、255。";

export default function TestCase() {
  const { run, state } = useCaseResult();

  async function test() {
    return execute(checks['expo-sqlite']![0]!);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用示例宿主内的 SQLite 模块。用例在临时内存库中执行。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「运行参数绑定与二进制列」。程序自动创建 data 表，插入「中文」与字节 0、42、255，再用返回的行号查询该行。\n2. 在「执行结果」核对断言是否通过。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="运行参数绑定与二进制列">
        <ActionButton
          label="运行参数绑定与二进制列"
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

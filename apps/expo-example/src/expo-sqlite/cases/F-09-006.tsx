import { execute } from '../../validation/checks';
import { scenarios } from '../../validation/scenarios';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected =
  '写入行号为 1 和 2；列名 id,label；分别通过 Array.from、getFirstSync、getAllSync 均完整读回预期行；旧游标 resetSync 被拒绝；重绑后仅返回第二行；空查询返回 []。';

export default function TestCase() {
  const { run, state } = useCaseResult();

  async function test() {
    return execute(scenarios['expo-sqlite']![5]!);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用示例宿主内的 SQLite 模块。用例在临时内存库中执行。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「运行同步游标与参数重绑定」。程序自动预处理插入两行，分别以新的 executeSync 校验 Array.from、getFirstSync、getAllSync，再重绑参数并尝试重置旧游标，最后查询空结果。\n2. 在「执行结果」核对断言是否通过。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="运行同步游标与参数重绑定">
        <ActionButton
          label="运行同步游标与参数重绑定"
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

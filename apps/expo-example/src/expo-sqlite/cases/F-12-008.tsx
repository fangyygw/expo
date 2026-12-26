import { execute } from '../../validation/checks';
import { scenarios } from '../../validation/scenarios';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected =
  'AsyncStorage 默认/命名导出引用一致且可异步读写删；localStorage 与 KV 读到相同文字；Proxy 属性赋值、in 与 delete 生效；更新不增加键数，删除后恢复原始键数。';

export default function TestCase() {
  const { run, state } = useCaseResult();

  async function test() {
    return execute(scenarios['expo-sqlite']![7]!);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅在没有全局 localStorage 时安装；重复执行复用已安装的适配器。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「运行安装存储适配器并交叉读写」。程序自动核验 kv-store 的 default / AsyncStorage / Storage 引用一致性与异步往返，加载 localStorage 安装入口后立即移除新增全局属性，再与 SQLite KV 双向读写并验证 Proxy 属性赋值、in 检测与 delete 删除。\n2. 在「执行结果」核对断言是否通过。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="运行安装存储适配器并交叉读写">
        <ActionButton
          label="运行安装存储适配器并交叉读写"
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

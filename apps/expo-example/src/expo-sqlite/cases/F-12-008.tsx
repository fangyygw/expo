import { execute } from '../../validation/checks';
import { scenarios } from '../../validation/scenarios';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "两端读到相同文字，更新不增加键数，删除后恢复原始键数。";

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
        <Text>{"1. 点击「运行安装存储适配器并交叉读写」。程序自动加载 localStorage 安装入口，移除新增的全局属性，再通过返回的适配器与 SQLite KV 分别写入、回读和删除临时键。\n2. 在「执行结果」核对断言是否通过。"}</Text>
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

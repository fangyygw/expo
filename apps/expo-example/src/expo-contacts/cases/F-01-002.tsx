import { checks, execute } from '../../validation/checks';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "重复电话有不同且稳定的 ID；公司为 Expo，备注为「测试」，城市为「南京」；空 ID 被拒绝。";

export default function TestCase() {
  const { run, state } = useCaseResult();

  async function test() {
    return execute(checks['expo-contacts']![1]!);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用内置合成联系人，不需要访问个人通讯录。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「运行联系人快照与重复号码」。程序自动构造带两个 5550100 电话的合成联系人，重复读回号码，并检查公司、备注和地址，最后尝试传入空 ID。\n2. 在「执行结果」核对断言是否通过。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="运行联系人快照与重复号码">
        <ActionButton
          label="运行联系人快照与重复号码"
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

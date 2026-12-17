import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "列表先向下滚动，再通过重选标签回到顶部。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  function verify(): never {
    API.router.push('/router-lab-scroll');
    throw new CaseConditionError('请在标签页点「核对滚动位置」完成判定。');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Demo 路由。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「打开重选标签的回顶用例」。"}</Text>
        <Text>{"2. 依次点击「滚动到 400」、底部「滚动样例」和「核对滚动位置」。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"打开重选标签的回顶用例"}>
        <ActionButton
          label={"打开重选标签的回顶用例"}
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

import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "受保护的标签隐藏，允许访问的标签仍显示。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    API.router.push('/router-lab-scroll');
    return '已打开带保护路由的标签布局。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Demo 路由。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「检查禁止标签是否隐藏」。"}</Text>
        <Text>{"2. 核对“受保护测试页”不在底部标签中，“滚动样例”仍显示。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"检查禁止标签是否隐藏"}>
        <ActionButton
          label={"检查禁止标签是否隐藏"}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual ready={state.phase === "success"} />
      </Panel>
    </>
  );
}

import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "动态路径替换为目标 ID，中文查询字段可解码。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const url = API.Link.resolveHref({ pathname: '/router-lab/[step]', params: { step: 'base', probe: '中文+a' } });
    const parsed = new URL(url, 'https://example.invalid');
    assertResult(parsed.pathname === '/router-lab/base' && parsed.searchParams.get('probe') === '中文+a', '路径插值或查询参数编码不符。');
    return url;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用项目 Demo，从路由导航模块进入此用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「解析动态链接参数」。"}</Text>
        <Text>{"2. 查看「执行结果」中的路由状态或字段回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"解析动态链接参数"}>
        <ActionButton
          label={"解析动态链接参数"}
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

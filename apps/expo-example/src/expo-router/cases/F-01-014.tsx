import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "useSitemap() 返回非空路由树，且根节点子项包含 /router-lab 测试栈。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const sitemap = API.useSitemap();
  async function verify() {
    assertResult(sitemap && sitemap.children.some((child) => String(child.href).includes('router-lab')), '路由树中找不到新增测试栈。');
    return '已找到独立测试栈，根节点子项数：' + sitemap.children.length;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用项目 Demo，从路由导航模块进入此用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取已注册路由树」。"}</Text>
        <Text>{"2. 查看「执行结果」中的路由状态或字段回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取已注册路由树"}>
        <ActionButton
          label={"读取已注册路由树"}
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

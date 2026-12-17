import { useRef } from 'react';
import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "更新查询参数后，Hook 回读原样中文、空格和加号。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const router = API.useRouter();
  const { probe } = API.useGlobalSearchParams<{ probe?: string }>();
  const latest = useRef(probe);
  latest.current = probe;
  async function verify() {
    const expectedValue = '中文 a+b';
    router.setParams({ probe: expectedValue });
    for (let tick = 0; tick < 20 && latest.current !== expectedValue; tick++) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    assertResult(latest.current === expectedValue, 'Hook 没有读到更新后的参数。');
    return 'probe：' + latest.current;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用项目 Demo，从路由导航模块进入此用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「观察 useGlobalSearchParams」。"}</Text>
        <Text>{"2. 查看「执行结果」中的路由状态或字段回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"观察 useGlobalSearchParams"}>
        <ActionButton
          label={"观察 useGlobalSearchParams"}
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

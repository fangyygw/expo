import { useRef } from 'react';
import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "收到目标页面的 pagePreloaded，当前页面没有跳转。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const currentLocation = API.usePathname();
  const currentFocus = useRef(currentLocation);
  currentFocus.current = currentLocation;
  async function verify() {
    const pathname = currentLocation;
    let observed = false;
    const target = '/router-lab/prefetch-target';
    API.unstable_navigationEvents.enable();
    const remove = API.unstable_navigationEvents.addListener('pagePreloaded', (event) => {
      if (event.pathname === target) observed = true;
    });
    try {
      API.router.prefetch(target);
      for (let tick = 0; tick < 30 && !observed; tick++) await new Promise((resolve) => setTimeout(resolve, 100));
      assertResult(observed && currentFocus.current === pathname, '没有收到预加载事件或当前页面发生跳转。');
      return '收到 pagePreloaded；当前页面：' + currentFocus.current;
    } finally {
      remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用项目 Demo，从路由导航模块进入此用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「验证预加载事件」。"}</Text>
        <Text>{"2. 查看「执行结果」中的路由状态或字段回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"验证预加载事件"}>
        <ActionButton
          label={"验证预加载事件"}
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

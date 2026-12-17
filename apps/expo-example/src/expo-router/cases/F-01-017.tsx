import { useCallback, useRef } from 'react';
import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "离开并返回后焦点计数递增。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const router = API.useRouter();
  const visits = useRef(0);
  API.useFocusEffect(useCallback(() => { visits.current++; }, []));
  async function verify() {
    assertResult(visits.current >= 2, '请先打开子页并返回，再检查焦点计数。');
    return '焦点次数：' + visits.current;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用项目 Demo，从路由导航模块进入此用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「打开焦点子页」，再使用系统返回回到本页。"}</Text>
        <Text>{"2. 点击「观察焦点生命周期」，查看焦点次数。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"观察焦点生命周期"}>
        <ActionButton label="打开焦点子页" onPress={() => router.push('/router-lab/focus-sample')} />
        <ActionButton
          label={"观察焦点生命周期"}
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

import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "useNavigation().getState() 返回有效导航栈状态且包含当前 case 路由。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const nav = API.useNavigation();
  async function verify() {
    const value = nav.getState();
    assertResult(value && value.routes.some((row) => row.name.includes('case')), '导航栈缺少用例路由。');
    return '导航状态类型：' + value.type + '；路由数：' + value.routes.length;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用项目 Demo，从路由导航模块进入此用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「查找屏幕导航对象」。"}</Text>
        <Text>{"2. 查看「执行结果」中的路由状态或字段回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"查找屏幕导航对象"}>
        <ActionButton
          label={"查找屏幕导航对象"}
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

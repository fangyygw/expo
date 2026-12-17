import { Text } from 'react-native';
import * as API from 'expo-task-manager';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { definitionProbe } from '../taskFixtures';

const expected = "模块顶层已经执行 defineTask，读取已定义状态且任务无需注册。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    assertResult(API.isTaskDefined(definitionProbe), '模块顶层定义的任务未注册到 JS 任务表。');
    const registered = await API.isTaskRegisteredAsync(definitionProbe);
    assertResult(!registered, '只有定义、未注册的任务变成了已调度任务。');
    return '已定义：true；已注册：false';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用已配置后台任务的开发版 Demo。此用例只使用专用任务标识。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「验证全局任务定义」。"}</Text>
        <Text>{"2. 查看「执行结果」中的任务状态和配置断言。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"验证全局任务定义"}>
        <ActionButton
          label={"验证全局任务定义"}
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

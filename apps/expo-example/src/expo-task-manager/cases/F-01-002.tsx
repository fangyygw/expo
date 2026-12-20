import { Text } from 'react-native';
import * as API from 'expo-task-manager';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { definitionProbe } from '../taskFixtures';

const expected = '模块顶层执行 defineTask 后 isTaskDefined 为 true，且未调用注册接口前 isTaskRegisteredAsync 为 false。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const defined = API.isTaskDefined(definitionProbe);
    assertResult(defined === true, '模块顶层定义的任务未写入 JS 任务表。');
    const registered = await API.isTaskRegisteredAsync(definitionProbe);
    assertResult(registered === false, '仅定义未注册的任务不应处于已注册状态。');
    return [
      `1. 全局任务名：${definitionProbe}`,
      `2. isTaskDefined => ${defined}`,
      `3. isTaskRegisteredAsync => ${registered}（仅定义不自动调度）`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'已安装示例应用。本用例在模块顶层已调用 TaskManager.defineTask 定义专用探针任务，不向系统注册调度。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击下方「验证全局任务定义」按钮。'}</Text>
        <Text>{'2. 查看「执行结果」中的步骤日志，确认已定义但未注册，且 Result 自动判定为 PASS。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="验证全局任务定义">
        <ActionButton
          label="验证全局任务定义"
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

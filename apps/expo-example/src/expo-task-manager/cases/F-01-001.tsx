import { Text } from 'react-native';
import * as API from 'expo-task-manager';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { registrationProbes } from '../../backgroundTestTasks';

const expected = '入口定义的后台任务返回 true，未定义的虚构任务返回 false。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const unknownName = 'expo-example.task.not-defined';
    const defined = API.isTaskDefined(registrationProbes.worker);
    const unknown = API.isTaskDefined(unknownName);
    assertResult(defined === true && unknown === false, '已定义和未知任务的 isTaskDefined 结果不符合预期。');
    return [
      `1. isTaskDefined("${registrationProbes.worker}") => ${defined}`,
      `2. isTaskDefined("${unknownName}") => ${unknown}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'已安装包含 expo-task-manager 原生模块的示例应用，且应用入口已在全局作用域定义专用测试任务。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击下方「检查已知与未知任务」按钮。'}</Text>
        <Text>{'2. 查看「执行结果」中的步骤日志，确认 Result 自动判定为 PASS。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="检查已知与未知任务">
        <ActionButton
          label="检查已知与未知任务"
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

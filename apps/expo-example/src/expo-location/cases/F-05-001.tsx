import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { names } from '../../backgroundTestTasks';

const expected = "返回布尔值。若已启动对应任务为 true，停止后为 false。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const result = await API.hasStartedLocationUpdatesAsync(names.location);
    assertResult(typeof result === 'boolean', '任务状态不是布尔值。');
    return '当前 Demo 的任务正在运行：' + result;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用安装了定位模块的测试设备。 使用已有后台点测任务名，查询不会启动任务。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「确认待测任务状态 · 后台定位」。"}</Text>
        <Text>{"2. 查看「执行结果」中对应任务的状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"确认待测任务状态 · 后台定位"}>
        <ActionButton
          label={"确认待测任务状态 · 后台定位"}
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

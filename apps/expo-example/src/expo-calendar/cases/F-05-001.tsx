import { Text } from 'react-native';
import * as API from 'expo-calendar';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "系统选择器或表单正常打开并返回取消或关闭的结果。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const chosen = await API.presentPicker();
    assertResult(chosen === null || chosen.id, '选择器返回无效日历 ID。');
    return chosen ? '选择了日历。' : '已取消选择。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权日历访问。此用例仅写入本次创建的临时数据。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「打开系统日历选择器」。"}</Text>
        <Text>{"2. 观察系统界面，取消或返回。不保存额外日程。"}</Text>
        <Text>{"3. 查看「执行结果」中的系统 action 或选择状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"打开系统日历选择器"}>
        <ActionButton
          label={"打开系统日历选择器"}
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

import { Platform, Text } from 'react-native';
import * as API from 'expo-background-fetch';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { checkRegistration } from '../../backgroundTestTasks';

const expected = "重复注册只生成一条任务，测试宿主回送匹配事件后自动注销。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (String(Platform.OS) !== 'harmony') throw new CaseConditionError('本场景使用鸿蒙测试扩展投递模拟事件。');
    return checkRegistration('fetch');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用启用对应原生后台模块的独立开发版 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「注册并验证测试任务」。"}</Text>
        <Text>{"2. 查看「执行结果」中的调度状态、选项或事件。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"注册并验证测试任务"}>
        <ActionButton
          label={"注册并验证测试任务"}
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

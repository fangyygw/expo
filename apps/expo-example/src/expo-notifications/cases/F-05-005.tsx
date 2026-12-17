import { useState } from 'react';
import { Text } from 'react-native';
import * as API from 'expo-notifications';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "获得匹配的原生返回或任务状态。涉及远程推送的场景需用专用测试项目复核投递。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [approved, setApproved] = useState(false);
  async function verify() {
    if (!approved) throw new CaseConditionError('只在专用测试安装执行，并先选择确认。');
    await API.unregisterForNotificationsAsync();
    return '原生注销接口已完成。请用专用测试服务验证停止投递。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅使用专用测试包和有权操作的测试推送项目。用例不会展示推送标识内容。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「注销当前测试安装的推送注册」，程序用本次创建的样例执行 unregisterForNotificationsAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"注销当前测试安装的推送注册"}>
        <ActionButton label={approved ? "已确认，点击取消确认" : "确认注销当前测试安装"} onPress={() => setApproved(!approved)} disabled={state.phase === "running"} />
        <ActionButton
          label={"注销当前测试安装的推送注册"}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual ready={state.phase === "success"} />
      </Panel>
    </>
  );
}

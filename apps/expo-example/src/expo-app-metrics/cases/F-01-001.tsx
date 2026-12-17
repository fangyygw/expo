import { Text } from 'react-native';
import * as API from 'expo-app-metrics';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "两次读取返回同一个主会话。会话 ID 非空、开始时间有效、类型为 main。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const first = API.default.getMainSession();
    const second = API.default.getMainSession();
    assertResult(first === second && first.id.length > 0 && first.type === 'main' &&
      Number.isFinite(Date.parse(first.startDate)) && await first.isActive(), '主会话字段或引用错误。');
    return '主会话类型：' + first.type + '；开始时间：' + first.startDate + '；活动状态：true';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用配备 ExpoAppMetrics 原生模块的独立 Demo。请勿在生产应用运行。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取主会话信息」。"}</Text>
        <Text>{"2. 查看「执行结果」中的会话类型、开始时间和活动状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取主会话信息"}>
        <ActionButton
          label={"读取主会话信息"}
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

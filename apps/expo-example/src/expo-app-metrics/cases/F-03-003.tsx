import { useState } from 'react';
import { Text } from 'react-native';
import * as API from 'expo-app-metrics';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Field, Panel } from '../../ui';
import { requireNativeMetrics, checkRequest } from '../metricsChecks';

const expected = "结束事件的 HTTP 状态与响应一致，耗时是非负数。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [address, setAddress] = useState('');
  async function verify() {
    requireNativeMetrics();
    return checkRequest(address, 'completed');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用配备 ExpoAppMetrics 原生模块的独立 Demo。请勿在生产应用运行。 准备自己有权调用的 HTTPS 小文件地址。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 填写「HTTPS 测试地址」，使用无登录凭据、查询参数或片段的测试 URL。"}</Text>
        <Text>{"2. 点击「核对请求结束事件」。程序向该地址发起用于验证的 GET。"}</Text>
        <Text>{"3. 在「执行结果」核对事件字段。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对请求结束事件"}>
        <Field label="HTTPS 测试地址" value={address} onChangeText={setAddress} editable={state.phase !== 'running'} />
        <ActionButton
          label={"核对请求结束事件"}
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

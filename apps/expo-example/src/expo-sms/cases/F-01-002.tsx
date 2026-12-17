import { useState } from 'react';
import { Text } from 'react-native';
import * as API from 'expo-sms';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "短信面板能预填指定测试内容，取消返回 cancelled 或 unknown。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [asArray, setAsArray] = useState(false);
  async function verify() {
    if (!(await API.isAvailableAsync())) throw new CaseConditionError('未安装可处理短信的应用。');
    const address = '2025550100';
    const result = await API.sendSMSAsync(asArray ? [address] : address, 'Expo SMS Demo');
    assertResult(result.result === 'cancelled' || result.result === 'unknown', '本用例只验证草稿和取消。');
    return '入参：' + (asArray ? '数组' : '单字符串') + '；取消后返回：' + result.result;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用支持短信应用的设备。接收方使用保留的虚构号码。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 先点击「打开固定样本短信草稿」，核对收件人为 2025550100，正文为 Expo SMS Demo。"}</Text>
        <Text>{"2. 取消并返回本页。按钮可切换单字符串和数组两种入参后重复验证。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"打开固定样本短信草稿"}>
        <ActionButton label={asArray ? "当前数组，切换为单字符串" : "当前单字符串，切换为数组"} disabled={state.phase === "running"} onPress={() => setAsArray(!asArray)} />
        <ActionButton
          label={"打开固定样本短信草稿"}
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

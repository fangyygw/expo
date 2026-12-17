import { Platform, Text } from 'react-native';
import * as API from 'expo-network-addons';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const harmonyAPI = API as unknown as typeof import('expo-network-addons/src/index.harmony');
const expected = "原生接口以 ERR_NETWORK_URL 拒绝非 HTTPS 地址。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (String(Platform.OS) !== 'harmony') throw new CaseConditionError('该显式检查接口由鸿蒙版本提供。');
    try {
      await harmonyAPI.inspectEncodingAsync('invalid:fixture');
    } catch (error) {
      const code = typeof error === 'object' && error && 'code' in error ? error.code : undefined;
      assertResult(code === 'ERR_NETWORK_URL' || /ERR_NETWORK_URL|HTTPS URL is required/i.test(String(error)), '拒绝原因与协议校验不符。');
      return '收到 HTTPS 参数校验错误：' + String(error);
    }
    throw new Error('非法协议没有被拒绝。');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用鸿蒙测试包。程序传入 invalid:fixture，原生参数校验会在创建网络请求前拒绝该输入。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「拒绝不支持的协议」。"}</Text>
        <Text>{"2. 查看「执行结果」中的错误码和说明。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"拒绝不支持的协议"}>
        <ActionButton
          label={"拒绝不支持的协议"}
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

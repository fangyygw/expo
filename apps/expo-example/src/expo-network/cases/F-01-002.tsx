import { Text } from 'react-native';
import * as API from 'expo-network';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "结果是 IPv4 点分十进制形式，四段均在 0 至 255。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const address = await API.getIpAddressAsync();
    const octets = address.split('.');
    assertResult(octets.length === 4 && octets.every((value) => /^\d{1,3}$/.test(value) && Number(value) <= 255), '无效 IPv4：' + address);
    return address === '0.0.0.0' ? '0.0.0.0（没有取得 IPv4）' : address;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"连接带 IPv4 的网络。Web 会向文档注明的 ipify 服务查询公网 IPv4。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「查询 IPv4 地址」。"}</Text>
        <Text>{"2. 查看「执行结果」，对照系统网络详情。断网或仅有 IPv6 时允许返回 0.0.0.0。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"查询 IPv4 地址"}>
        <ActionButton
          label={"查询 IPv4 地址"}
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

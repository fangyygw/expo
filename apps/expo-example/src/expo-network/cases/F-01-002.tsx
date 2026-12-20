import { StyleSheet, Text, View } from 'react-native';
import * as API from 'expo-network';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '返回合法点分十进制 IPv4 字符串（4 段均为 0~255，无 IPv6 冒号）；断网或无 IPv4 时允许返回 0.0.0.0。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const netState = await API.getNetworkStateAsync();
    const started = Date.now();
    const address = await API.getIpAddressAsync();
    const elapsedMs = Date.now() - started;

    assertResult(typeof address === 'string', `返回值应为 string，实际为 ${typeof address}。`);
    assertResult(!address.includes(':'), `不应返回 IPv6 或映射地址：${address}`);
    const octets = address.split('.');
    assertResult(
      octets.length === 4 && octets.every((value) => /^\d{1,3}$/.test(value) && Number(value) <= 255),
      `无效 IPv4 格式：${address}`
    );

    return [
      `1. 当前网络类型：${String(netState.type)}（isConnected=${String(netState.isConnected)}）`,
      `2. getIpAddressAsync() 返回（耗时 ${elapsedMs}ms）：${address === '0.0.0.0' ? '0.0.0.0（当前无可用 IPv4）' : address}`,
      '3. IPv4 四段范围（0~255）校验通过',
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            连接分配了 IPv4 的 Wi-Fi 或移动网络（Web 端会通过文档注明的 ipify 服务查询公网 IPv4）。
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 点击「查询 IPv4 地址」。\n2. 查看 Result 面板中的实测 IPv4，可与系统 WLAN 详情中的 IP 地址对照。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="查询 IPv4 地址">
        <ActionButton
          label="查询 IPv4 地址"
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

const styles = StyleSheet.create({
  specBlock: {
    gap: 4,
  },
  specHeading: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  specText: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 20,
  },
});

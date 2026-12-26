import { StyleSheet, Text, View } from 'react-native';
import * as API from 'expo-network';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { checkNetworkState } from '../networkChecks';

const expected =
  'useNetworkState() 实时返回的 type、isConnected、isInternetReachable 已就绪且与主动调用 getNetworkStateAsync() 完全一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const current = API.useNetworkState();

  async function verify() {
    assertResult(current.type !== undefined, 'useNetworkState() 尚未获取到初始网络状态，请稍候重试。');
    const started = Date.now();
    const direct = await API.getNetworkStateAsync();
    const elapsedMs = Date.now() - started;

    checkNetworkState(current);
    checkNetworkState(direct);
    assertResult(
      current.type === direct.type
        && current.isConnected === direct.isConnected
        && current.isInternetReachable === direct.isInternetReachable,
      `Hook 与即时查询不一致：Hook=${JSON.stringify(current)}，即时查询=${JSON.stringify(direct)}。`
    );

    return [
      '1. useNetworkState() 实时值：',
      `   - type: ${String(current.type)}`,
      `   - isConnected: ${String(current.isConnected)}`,
      `   - isInternetReachable: ${String(current.isInternetReachable)}`,
      `2. getNetworkStateAsync() 即时值（耗时 ${elapsedMs}ms）：`,
      `   - type: ${String(direct.type)}`,
      `   - isConnected: ${String(direct.isConnected)}`,
      `   - isInternetReachable: ${String(direct.isInternetReachable)}`,
      '3. 校验结论：type / isConnected / isInternetReachable 三项字段完全一致',
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            进入页面后等待下方实时状态展示就绪，点击核对按钮时请保持网络稳定。
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 观察「实时 Hook 状态」卡片中的 type、isConnected 和 isInternetReachable。\n2. 点击「核对实时网络 Hook」，自动与 getNetworkStateAsync() 对比。\n3. 可选：切换 Wi-Fi / 移动数据 / 断网后观察实时卡片自动刷新，再点击核对一次。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="核对实时网络 Hook">
        <View style={styles.liveCard}>
          <Text style={styles.liveTitle}>实时 Hook 状态（useNetworkState）</Text>
          <Text style={styles.liveLine}>type: {current.type ?? '加载中...'}</Text>
          <Text style={styles.liveLine}>
            isConnected: {current.isConnected === undefined ? '加载中...' : String(current.isConnected)}
          </Text>
          <Text style={styles.liveLine}>
            isInternetReachable:{' '}
            {current.isInternetReachable === undefined
              ? '加载中...'
              : String(current.isInternetReachable)}
          </Text>
        </View>
        <ActionButton
          label={current.type === undefined ? '等待初始网络状态...' : '核对实时网络 Hook'}
          disabled={state.phase === 'running' || current.type === undefined}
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
  liveCard: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 12,
    gap: 4,
    marginBottom: 8,
  },
  liveTitle: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  liveLine: {
    color: '#374151',
    fontSize: 13,
  },
});

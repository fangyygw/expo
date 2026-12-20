import { StyleSheet, Text, View } from 'react-native';
import * as API from 'expo-network';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { useNetworkObservation } from '../networkChecks';

const expected =
  '对照订阅收到有效的网络变更事件，而已调用 remove() 退订的订阅回调次数必须为 0。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const observeNetworkChange = useNetworkObservation();

  async function verify() {
    let removedCalls = 0;
    const removed = API.addNetworkStateListener(() => {
      removedCalls++;
    });
    try {
      removed.remove();

      const { original, observed, elapsedMs } = await observeNetworkChange();
      assertResult(removedCalls === 0, `退订后的监听仍收到 ${removedCalls} 次事件。`);

      return [
        '1. 注册第 1 组监听并立即调用 subscription.remove() 退订',
        `2. 保留对照监听（初始状态：${JSON.stringify(original)}）`,
        `3. 对照监听收到变更事件（耗时 ${elapsedMs}ms）：${JSON.stringify(observed)}`,
        '4. 校验已退订监听回调次数：0（清理生效）',
      ].join('\n');
    } finally {
      removed.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            使用可从控制中心快速开关 Wi-Fi / 移动数据的设备，开始前保持网络稳定。
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 点击「验证网络退订」，代码先移除第 1 组订阅，再启用对照订阅（限时 25 秒）。\n2. 下拉控制中心切换或断开网络，再返回应用。\n3. 查看 Result 自动判定结果，测试完成后恢复原网络。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="验证网络退订">
        <ActionButton
          label={state.phase === 'running' ? '监听中（请在 25 秒内切换网络）...' : '验证网络退订'}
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

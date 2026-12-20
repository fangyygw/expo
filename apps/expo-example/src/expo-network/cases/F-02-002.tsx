import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { useNetworkObservation } from '../networkChecks';

const expected =
  '切换或断开网络后 25 秒内收到合法的网络变更事件（字段校验通过），且测试结束后自动释放订阅。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const observeNetworkChange = useNetworkObservation();

  async function verify() {
    const { original, observed, elapsedMs } = await observeNetworkChange();
    return [
      `1. 监听前初始状态：${JSON.stringify(original)}`,
      `2. 收到网络变更事件（耗时 ${elapsedMs}ms）：${JSON.stringify(observed)}`,
      '3. 事件字段校验通过，已在 finally 中调用 subscription.remove() 清理监听',
    ].join('\n');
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
            {'1. 点击「等待网络切换事件」，页面开始监听（限时 25 秒）。\n2. 下拉系统控制中心，关闭 Wi-Fi（或切换至移动数据/断网），随后返回应用。\n3. 查看 Result 面板自动判定结果，测试完成后恢复原网络。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="等待网络切换事件">
        <ActionButton
          label={state.phase === 'running' ? '监听中（请在 25 秒内切换网络）...' : '等待网络切换事件'}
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

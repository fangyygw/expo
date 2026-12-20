import { Platform, StyleSheet, Text, View } from 'react-native';
import * as API from 'expo-network';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { assertNetworkStateTypeEnum, checkNetworkState } from '../networkChecks';

const expected =
  'NetworkStateType 枚举完整，type 属于合法枚举值，isConnected 与 isInternetReachable 均为布尔值且满足连通性约束（无网络时为 NONE / false / false）。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    assertNetworkStateTypeEnum();
    const started = Date.now();
    const value = await API.getNetworkStateAsync();
    const elapsedMs = Date.now() - started;

    checkNetworkState(value);
    if (String(Platform.OS) === 'harmony') {
      assertResult(
        value.type !== undefined
          && typeof value.isConnected === 'boolean'
          && typeof value.isInternetReachable === 'boolean',
        '鸿蒙返回字段不完整。'
      );
    }

    return [
      '1. NetworkStateType 枚举检查通过（9 项）',
      `2. getNetworkStateAsync() 返回（耗时 ${elapsedMs}ms）：`,
      `   - type: ${String(value.type)}`,
      `   - isConnected: ${String(value.isConnected)}`,
      `   - isInternetReachable: ${String(value.isInternetReachable)}`,
      '3. 连通性不变量断言通过',
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            设备正常连接 Wi-Fi 或移动网络；如需验证断网分支，可关闭 Wi-Fi 与移动数据后再测。
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 点击「读取当前网络状态」。\n2. 核对 Result 日志中的 type、isConnected 和 isInternetReachable 是否与当前系统网络一致。\n3. 可选：关闭所有网络再次点击确认返回 NONE / false / false，测完恢复网络。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="读取当前网络状态">
        <ActionButton
          label="读取当前网络状态"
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

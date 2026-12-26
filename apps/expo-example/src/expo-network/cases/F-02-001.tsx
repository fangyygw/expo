import { Platform, StyleSheet, Text, View } from 'react-native';
import * as API from 'expo-network';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'Android 平台调用 isAirplaneModeEnabledAsync() 并返回布尔值；当前平台若非 Android（如 iOS、HarmonyOS 或 Web）则进入「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') {
      throw new CaseConditionError(
        `isAirplaneModeEnabledAsync 为 Android 平台特有 API（@platform android），当前平台（${String(Platform.OS)}）不适用；如需判断设备断网状态，请改用 getNetworkStateAsync() 或 addNetworkStateListener()。`
      );
    }

    const started = Date.now();
    const value = await API.isAirplaneModeEnabledAsync();
    const elapsedMs = Date.now() - started;
    assertResult(typeof value === 'boolean', `飞行模式返回值类型无效：${typeof value}`);
    return `1. isAirplaneModeEnabledAsync() 返回 ${String(value)}（耗时 ${elapsedMs}ms）`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            仅 Android 平台支持该 API（@platform android）；在 iOS / HarmonyOS / Web 上不适用。
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {Platform.OS === 'android'
              ? '1. 点击「读取飞行模式」。\n2. 核对 Result 面板返回的布尔值与当前系统飞行模式开关一致；可切换飞行模式后复测。'
              : '1. 点击「读取飞行模式」。\n2. 观察 Result 面板是否进入「条件不满足」并准确显示当前平台名称。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="读取飞行模式">
        <ActionButton
          label="读取飞行模式"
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

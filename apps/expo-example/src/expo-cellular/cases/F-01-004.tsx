import { Platform, StyleSheet, Text, View } from 'react-native';
import * as API from 'expo-cellular';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'MCC 为三位数字（如 460），无 SIM 卡或无法获取时安全返回 null。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS === 'ios' || Platform.OS === 'web') {
      const fallback = await API.getMobileCountryCodeAsync();
      assertResult(fallback === null, `当前平台（${Platform.OS}）预期返回 null，实际返回 ${String(fallback)}。`);
      throw new CaseConditionError(`getMobileCountryCodeAsync 在当前平台（${Platform.OS}）不适用（已验证安全返回 null）。`);
    }
    const value = await API.getMobileCountryCodeAsync();
    assertResult(value === null || /^\d{3}$/.test(value), 'MCC 格式不符，应为 3 位数字或 null。');
    return value === null
      ? 'getMobileCountryCodeAsync() → null（当前无可用 SIM 或 MCC）'
      : `getMobileCountryCodeAsync() → "${value}"`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'Android / HarmonyOS 支持读取 MCC（有卡需已激活 SIM；无卡安全返回 null）；iOS / Web 校验安全返回 null 并报条件不满足。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「读取移动国家代码」，在 Result 中核对 MCC 格式。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{`• ${expected}`}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="读取移动国家代码">
        <ActionButton
          label="读取移动国家代码"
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
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});

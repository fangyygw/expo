import * as AgeRange from 'expo-age-range';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'isEligibleForAgeFeaturesAsync() 返回 boolean 或 null。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await AgeRange.isEligibleForAgeFeaturesAsync();
    assertResult(
      typeof value === 'boolean' || value === null,
      `返回值类型异常：${typeof value}`
    );
    return `platform=${Platform.OS}\nisEligibleForAgeFeaturesAsync()=${String(value)}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS / Android / HarmonyOS 三端通用，仅查询系统是否支持/适用年龄保护特性。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「查询年龄特性适用性」。'}</Text>
          <Text style={styles.text}>{'2. 在 Result 核对返回的布尔值或 null。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="查询年龄特性适用性">
        <ActionButton
          label="查询年龄特性适用性"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});

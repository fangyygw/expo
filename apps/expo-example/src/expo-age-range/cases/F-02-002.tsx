import * as AgeRange from 'expo-age-range';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'Android Debug 包设置模拟信号后调用 requestAgeSignalsAccessAsync 并恢复 null；非 Android 平台显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') {
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）不支持 Android Play Age Signals API（setFakeAgeSignals / requestAgeSignalsAccessAsync 仅 Android 支持）。`
      );
    }
    try {
      if (__DEV__) {
        AgeRange.setFakeAgeSignals({
          ageSignalsStatus: 'SHARED',
          lowerBound: 13,
          upperBound: 15,
          ageRangeSource: 'TIER_B',
          significantChangeStatus: 'PENDING',
        });
      }
      const status = await AgeRange.requestAgeSignalsAccessAsync();
      assertResult(
        status === null || ['SHARED', 'NOT_SHARED', 'VERIFICATION_REQUIRED'].includes(status),
        `未知 AgeSignalsStatus：${String(status)}`
      );
      return `requestAgeSignalsAccessAsync()=${String(status)}`;
    } finally {
      if (__DEV__) {
        AgeRange.setFakeAgeSignals(null);
      }
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'仅 Android（模拟信号需 Debug 包）；iOS / HarmonyOS 显示条件不满足。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证 Android Age Signals」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的状态或平台条件不满足说明。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="Android Age Signals 模拟与授权">
        <ActionButton
          label="验证 Android Age Signals"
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

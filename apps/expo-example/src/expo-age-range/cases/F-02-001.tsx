import * as AgeRange from 'expo-age-range';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'iOS 查询监管特征数组或 null（更新确认仅在需要时展示）；非 iOS 平台显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）不支持 iOS 年龄监管特征与重大更新确认 API（仅 iOS 26.4+ 支持）。`
      );
    }
    const features = await AgeRange.getRequiredRegulatoryFeaturesAsync();
    assertResult(features === null || Array.isArray(features), '监管特征返回值不是数组或 null。');
    if (features?.includes('significantAppChangeRequiresAdultNotification')) {
      await AgeRange.showSignificantUpdateAcknowledgmentAsync('Expo 示例重大更新确认测试');
    }
    return `getRequiredRegulatoryFeaturesAsync()=${JSON.stringify(features)}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'仅 iOS 26.4+ 支持；Android / HarmonyOS 显示条件不满足。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「查询 iOS 监管特征」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的返回值或平台条件不满足说明。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="iOS 监管义务与更新确认">
        <ActionButton
          label="查询 iOS 监管特征"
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

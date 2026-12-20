import { CaseConditionError, CaseResult, useCaseResult } from '@/src/registry';
import * as Haptics from 'expo-haptics';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'Android 平台可触发 performAndroidHapticsAsync；HarmonyOS / iOS / Web 平台直接进入「条件不满足」。';

export default function AndroidHapticsCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') {
      throw new CaseConditionError(
        `performAndroidHapticsAsync 为 Android 平台特有 API（@platform android），当前平台（${String(Platform.OS)}）不适用；跨平台触感反馈请改用 impactAsync / notificationAsync / selectionAsync。`
      );
    }

    const enumValues = Object.values(Haptics.AndroidHaptics);
    assertResult(enumValues.length === 19, `AndroidHaptics 枚举数量应为 19，实际为 ${enumValues.length}。`);

    const noHapticsRet = await Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.No_Haptics);
    assertResult(noHapticsRet === undefined, `No_Haptics 返回值异常：${String(noHapticsRet)}`);

    const started = Date.now();
    const confirmRet = await Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm);
    const elapsedMs = Date.now() - started;
    assertResult(confirmRet === undefined, `Confirm 返回值异常：${String(confirmRet)}`);

    return [
      `1. AndroidHaptics 枚举检查通过（共 ${enumValues.length} 项）`,
      '2. performAndroidHapticsAsync(No_Haptics) 返回 undefined',
      `3. performAndroidHapticsAsync(Confirm) 返回 undefined（耗时 ${elapsedMs}ms）`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            仅 Android 平台支持该 API（@platform android）；在 HarmonyOS / iOS / Web 上不适用。
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 点击下方「检查 Android 触感反馈」按钮。\n2. 观察 Result 面板状态与说明文字。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="Android 触感反馈">
        <ActionButton
          label="检查 Android 触感反馈"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult
          expected={expected}
          state={state}
          manual={Platform.OS === 'android'}
          ready={state.phase === 'success'}
        />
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

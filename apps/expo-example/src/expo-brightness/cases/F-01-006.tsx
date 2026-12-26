import { Platform, StyleSheet, Text, View } from 'react-native';
import * as Brightness from 'expo-brightness';
import { withWindowBrightness } from '../brightnessChecks';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '覆盖时为 false，恢复跟随时为 true，最后恢复原状态（iOS 标记条件不满足）。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    if (Platform.OS === 'ios' || Platform.OS === 'web') {
      const value = await Brightness.isUsingSystemBrightnessAsync();
      if (value !== false) throw new Error(`非 Android/HarmonyOS 平台预期返回 false，实际返回 ${String(value)}。`);
      throw new CaseConditionError(
        `isUsingSystemBrightnessAsync 为 Android（及 HarmonyOS 适配）平台能力，当前平台（${Platform.OS}）不适用（已验证安全返回 false）。`
      );
    }
    return await withWindowBrightness(async () => {
      await Brightness.setBrightnessAsync(0.5);
      const overridden = await Brightness.isUsingSystemBrightnessAsync();
      await Brightness.restoreSystemBrightnessAsync();
      const following = await Brightness.isUsingSystemBrightnessAsync();
      if (overridden !== false || following !== true) throw new Error('窗口跟随状态未按预期切换。');
      return `1) setBrightnessAsync(0.5) 后 isUsingSystemBrightnessAsync=${overridden} → 2) restoreSystemBrightnessAsync() 后=${following}（已还原初始状态）`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'Android / HarmonyOS 验证窗口覆盖与跟随系统切换；iOS / Web 校验安全返回 false 后报条件不满足。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「检查窗口跟随状态」。页面依次设置窗口覆盖、查询状态、清除覆盖并再次查询。'}
          </Text>
          <Text style={styles.text}>{'2. 等执行结束，在 Result 比较设置前后的两条状态。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 设置覆盖后显示 false，移除覆盖后显示 true。'}</Text>
          <Text style={styles.text}>{'• 结束时恢复窗口原先的设置。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="检查窗口是否跟随系统">
        <ActionButton
          label="检查窗口跟随状态"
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
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});

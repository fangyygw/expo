import { Platform, StyleSheet, Text, View } from 'react-native';
import * as Brightness from 'expo-brightness';
import { withWindowBrightness } from '../brightnessChecks';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '窗口重新跟随系统，并恢复用例打开前的状态（iOS 标记条件不满足）。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    if (Platform.OS === 'ios' || Platform.OS === 'web') {
      await Brightness.restoreSystemBrightnessAsync();
      throw new CaseConditionError(
        `restoreSystemBrightnessAsync 为 Android（及 HarmonyOS 适配）平台能力，当前平台（${Platform.OS}）不适用（已验证调用安全返回无崩溃）。`
      );
    }
    return await withWindowBrightness(async () => {
      await Brightness.setBrightnessAsync(0.5);
      const beforeRestore = await Brightness.isUsingSystemBrightnessAsync();
      await Brightness.restoreSystemBrightnessAsync();
      const afterRestore = await Brightness.isUsingSystemBrightnessAsync();
      if (beforeRestore !== false || afterRestore !== true) {
        throw new Error(`窗口未恢复跟随系统（恢复前=${beforeRestore}，恢复后=${afterRestore}）。`);
      }
      return `1) 设 0.5 后跟随系统=${beforeRestore} → 2) 调用 restoreSystemBrightnessAsync 后跟随系统=${afterRestore}（已还原初始状态）`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'Android / HarmonyOS 验证恢复窗口跟随系统亮度；iOS / Web 校验调用无崩溃后报条件不满足。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「验证恢复窗口亮度」。页面先把窗口亮度设为 0.5，再调用恢复。'}
          </Text>
          <Text style={styles.text}>{'2. 查看 Result 是否显示窗口已恢复跟随系统。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 恢复后 isUsingSystemBrightnessAsync 返回 true。'}</Text>
          <Text style={styles.text}>{'• 用例结束时还原打开前的窗口状态。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="恢复窗口跟随系统">
        <ActionButton
          label="验证恢复窗口亮度"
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

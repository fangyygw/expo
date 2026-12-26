import { StyleSheet, Text, View } from 'react-native';
import * as Brightness from 'expo-brightness';
import { requireKnownMode, requireSystemWrite } from '../brightnessChecks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '模式读回与设置一致，结束后恢复原模式与亮度。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    await requireSystemWrite();
    const old = await Brightness.getSystemBrightnessModeAsync();
    requireKnownMode(old);
    const oldLevel = await Brightness.getSystemBrightnessAsync();
    const target =
      old === Brightness.BrightnessMode.AUTOMATIC
        ? Brightness.BrightnessMode.MANUAL
        : Brightness.BrightnessMode.AUTOMATIC;
    try {
      await Brightness.setSystemBrightnessModeAsync(target);
      if ((await Brightness.getSystemBrightnessModeAsync()) !== target)
        throw new Error('读回的模式与设置不符。');
      return '读回 ' + Brightness.BrightnessMode[target] + '，已恢复原亮度与模式。';
    } finally {
      try {
        await Brightness.setSystemBrightnessAsync(oldLevel);
      } finally {
        await Brightness.setSystemBrightnessModeAsync(old);
      }
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'Android 需授予 WRITE_SETTINGS；HarmonyOS 需系统级权限 MANAGE_SETTINGS（普通应用显示条件不满足）；iOS 不适用。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 先确认设备允许应用写入系统设置，且原亮度模式不是 UNKNOWN。'}
          </Text>
          <Text style={styles.text}>
            {'2. 点击「临时切换模式后恢复」，在 Result 查看切换后的模式及恢复信息。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 读回模式是刚切换的 AUTOMATIC 或 MANUAL。'}</Text>
          <Text style={styles.text}>
            {'• 随后恢复原系统亮度和模式；权限不足或原模式未知时不执行写入。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="写入并恢复系统亮度模式">
        <ActionButton
          label="临时切换模式后恢复"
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

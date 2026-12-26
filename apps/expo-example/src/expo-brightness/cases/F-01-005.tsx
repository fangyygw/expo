import { StyleSheet, Text, View } from 'react-native';
import * as Brightness from 'expo-brightness';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回 UNKNOWN、AUTOMATIC 或 MANUAL。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    const mode = await Brightness.getSystemBrightnessModeAsync();
    if (
      ![
        Brightness.BrightnessMode.UNKNOWN,
        Brightness.BrightnessMode.AUTOMATIC,
        Brightness.BrightnessMode.MANUAL,
      ].includes(mode)
    )
      throw new Error('系统亮度模式无效。');
    return '亮度模式：' + Brightness.BrightnessMode[mode];
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'Android / HarmonyOS 读取系统自动/手动亮度模式；iOS 固定返回 BrightnessMode.UNKNOWN。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「读取系统亮度模式」，记录当前模式。'}</Text>
          <Text style={styles.text}>{'2. 在设备设置切换自动亮度后回来再读取一次。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• Result 显示 AUTOMATIC、MANUAL 或 UNKNOWN。'}</Text>
          <Text style={styles.text}>
            {'• 系统提供明确状态时，开启自动亮度读到 AUTOMATIC，关闭时读到 MANUAL。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="读取系统亮度模式">
        <ActionButton
          label="读取系统亮度模式"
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

import { Platform, StyleSheet, Text, View } from 'react-native';
import * as Brightness from 'expo-brightness';
import { checkLevel } from '../brightnessChecks';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回归一化系统亮度。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    const value = await Brightness.getSystemBrightnessAsync();
    if (Platform.OS === 'android' && Number.isFinite(value) && value > 1) {
      throw new CaseConditionError(
        `上游 expo-brightness Android 按 0–255 归一化，但当前设备（如 12 位 0–4095 亮度范围机型）返回了 ${value.toFixed(2)}（> 1）。`
      );
    }
    checkLevel(value);
    return '系统亮度：' + value;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'Android / HarmonyOS 支持读取全局系统亮度；iOS 上会回退为 getBrightnessAsync()。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「读取系统亮度」，记下显示的数值。'}</Text>
          <Text style={styles.text}>
            {'2. 在系统面板手动改变亮度后返回，点击同一按钮再次读取。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 两次结果均为 0 到 1 的数值。'}</Text>
          <Text style={styles.text}>{'• 调整幅度足够时，后一次系统亮度读数相应变化。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="读取系统亮度">
        <ActionButton
          label="读取系统亮度"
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

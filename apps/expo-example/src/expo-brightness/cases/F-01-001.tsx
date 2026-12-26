import { Platform, StyleSheet, Text, View } from 'react-native';
import * as Brightness from 'expo-brightness';
import { checkLevel } from '../brightnessChecks';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回 0–1 的有限数值。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    const value = await Brightness.getBrightnessAsync();
    if (Platform.OS === 'android' && Number.isFinite(value) && value > 1) {
      throw new CaseConditionError(
        `上游 expo-brightness Android 按 0–255 归一化，但当前设备（如 12 位 0–4095 亮度范围机型）返回了 ${value.toFixed(2)}（> 1）。`
      );
    }
    checkLevel(value);
    return '窗口亮度：' + value;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用真机，保持 Demo 在前台。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「读取窗口亮度」，记下 Result 中的窗口亮度。'}</Text>
          <Text style={styles.text}>
            {'2. 如果当前窗口跟随系统，在系统面板手动改变亮度，再回到 Demo 点同一按钮。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 得到 0 到 1 的数值。'}</Text>
          <Text style={styles.text}>
            {'• 跟随系统时前后读数应体现亮度变化；应用窗口有覆盖时读数可保持不变。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="读取当前窗口亮度">
        <ActionButton
          label="读取窗口亮度"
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

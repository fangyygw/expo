import { StyleSheet, Text, View } from 'react-native';
import { checks, execute } from '../../validation/checks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = 'iOS / Android / HarmonyOS 上原生 UI 模块与关键视图配置均已注册。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return execute(checks['expo-ui']![0]!);
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'在已集成 @expo/ui 的 iOS / Android / HarmonyOS 示例应用中运行。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「检查控件配置」。'}</Text>
          <Text style={styles.text}>
            {
              '2. 查看 Result：HarmonyOS 核对 ArkUI Control 的 value 属性与 topValueChange 事件；iOS / Android 核对 ExpoUI 原生模块及 ObservableState 注册。'
            }
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'检查原生控件注册'}>
        <ActionButton
          label={'检查控件配置'}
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
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});

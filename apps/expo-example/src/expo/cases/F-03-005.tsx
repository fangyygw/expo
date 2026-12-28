import { StyleSheet, Text, View } from 'react-native';
import { verifyUIRefs } from '../../validation/workletChecks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = 'Worklet 可解析仍有效的图片引用，释放后旧引用不可用。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return verifyUIRefs();
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'当前平台的 Demo 宿主已集成 react-native-worklets（Android / iOS / HarmonyOS 均适用）。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「安装并使用 UI Runtime」。'}</Text>
          <Text style={styles.text}>{'2. 对照 Result 中的返回值或事件与下方预期。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'安装并使用 UI Runtime'}>
        <ActionButton
          label={'安装并使用 UI Runtime'}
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

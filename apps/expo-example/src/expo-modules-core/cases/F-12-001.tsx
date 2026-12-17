import { StyleSheet, Text, View } from 'react-native';
import { execute } from '../../validation/checks';
import { scenarios } from '../../validation/scenarios';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = 'v4 两次互异；v5 与固定向量 2ed6657d-e927-568b-95e1-2665a8aea6a2 一致。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return execute(scenarios['expo-modules-core']![0]!);
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用内置 DNS 命名空间与 www.example.com 测试样本。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「核对 v4 和 v5」。'}</Text>
          <Text style={styles.text}>{'2. 代码分别执行随机生成和固定命名，再对照结果。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'原生 UUID 已知向量'}>
        <ActionButton
          label={'核对 v4 和 v5'}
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

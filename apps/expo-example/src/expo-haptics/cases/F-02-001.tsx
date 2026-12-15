import { CaseResult, useCaseResult } from '@/src/registry';
import { selectionAsync } from 'expo-haptics';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, Panel } from '../../ui';
import { runHapticsArgumentProbe } from '../probe';

export default function HapticsArgumentsCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const argumentResult = await runHapticsArgumentProbe();
    await selectionAsync();
    return `${argumentResult}
后续 selectionAsync 调用已完成。`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>应用已加载 Harmony 触感模块。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>点击「检查错误码」。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>非法输入返回预期的原生错误码，后续有效调用完成。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="非法参数">
        <ActionButton label={'检查错误码'} disabled={state.phase === 'running'} onPress={() => void run(verify)} />
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult expected="非法输入返回预期的原生错误码，后续有效调用完成。" state={state} />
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

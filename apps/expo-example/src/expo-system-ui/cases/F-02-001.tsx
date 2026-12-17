import { CaseResult, useCaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, Panel } from '../../ui';
import * as SystemUI from 'expo-system-ui';

export async function verify() {
  const previous = await SystemUI.getBackgroundColorAsync();
  let rejection: string | undefined;
  try {
    await SystemUI.setBackgroundColorAsync('invalid-color-value');
  } catch (error) {
    rejection = error instanceof Error ? error.message : String(error);
  }
  const actual = await SystemUI.getBackgroundColorAsync();
  if (actual !== previous) {
    await SystemUI.setBackgroundColorAsync(previous);
    throw new Error('非法颜色改变了背景色。');
  }
  if (rejection === undefined) throw new Error('非法颜色未被拒绝。');
  return `非法颜色已被拒绝，原背景色保持为 ${String(actual)}。
${rejection}`;
}

export default function InvalidBackgroundCase() {
  const { state, run } = useCaseResult();

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>应用已加载 SystemUI 模块。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>点击「检查非法输入」。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>非法颜色被拒绝，读回值与操作前一致。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="非法颜色">
        <ActionButton label={'检查非法输入'} disabled={state.phase === 'running'} onPress={() => void run(verify)} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="非法颜色被拒绝，读回值与操作前一致。" state={state} />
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

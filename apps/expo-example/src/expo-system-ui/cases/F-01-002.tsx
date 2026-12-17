import { CaseResult, useCaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, Panel } from '../../ui';
import * as SystemUI from 'expo-system-ui';

export async function verify() {
  const previous = await SystemUI.getBackgroundColorAsync();
  try {
    await SystemUI.setBackgroundColorAsync(null);
    const baseline = await SystemUI.getBackgroundColorAsync();
    await SystemUI.setBackgroundColorAsync(baseline === '#1f6feb' ? '#2e7d32' : '#1f6feb');
    const temporary = await SystemUI.getBackgroundColorAsync();
    if (temporary === baseline) throw new Error('临时背景色没有生效。');
    await SystemUI.setBackgroundColorAsync(null);
    const actual = await SystemUI.getBackgroundColorAsync();
    if (actual !== baseline) throw new Error(`重置后 ${String(actual)}，预期 ${String(baseline)}。`);
    return `临时颜色 ${String(temporary)}，重置后回到 ${String(actual)}。`;
  } finally {
    await SystemUI.setBackgroundColorAsync(previous);
  }
}

export default function BackgroundResetCase() {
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
          <Text style={styles.specText}>点击「验证颜色回落」。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>写入临时颜色后，清除覆盖应回到首次清除覆盖时的颜色。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="重置背景色">
        <ActionButton label={'验证颜色回落'} disabled={state.phase === 'running'} onPress={() => void run(verify)} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="写入临时颜色后，清除覆盖应回到首次清除覆盖时的颜色。" state={state} />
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

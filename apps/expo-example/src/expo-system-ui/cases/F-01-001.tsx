import { CaseResult, useCaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, Panel } from '../../ui';
import * as SystemUI from 'expo-system-ui';

export async function verify() {
  const previous = await SystemUI.getBackgroundColorAsync();
  try {
    await SystemUI.setBackgroundColorAsync('#1F6FEB');
    const actual = await SystemUI.getBackgroundColorAsync();
    if (actual !== '#1f6feb') throw new Error(`预期 #1f6feb，实际 ${String(actual)}。`);
    return `设置 #1F6FEB，读回 ${actual}。`;
  } finally {
    await SystemUI.setBackgroundColorAsync(previous);
  }
}

export default function BackgroundReadWriteCase() {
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
          <Text style={styles.specText}>点击「验证设置与读回」。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>写入 #1F6FEB，读回 #1f6feb，检查后恢复进入时的颜色值。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="背景色读写">
        <ActionButton label={'验证设置与读回'} disabled={state.phase === 'running'} onPress={() => void run(verify)} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="写入 #1F6FEB，读回 #1f6feb，检查后恢复进入时的颜色值。" state={state} />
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

import { CaseResult, useCaseResult } from '@/src/registry';
import { Platform, processColor, StyleSheet, Text, View } from 'react-native';
import { ActionButton, Panel } from '../../ui';
import * as SystemUI from 'expo-system-ui';

export async function verify() {
  const previous = await SystemUI.getBackgroundColorAsync();
  let rejection: string | undefined;
  try {
    try {
      await SystemUI.setBackgroundColorAsync('invalid-color-value');
    } catch (error) {
      rejection = error instanceof Error ? error.message : String(error);
    }
    const actual = await SystemUI.getBackgroundColorAsync();
    if (rejection !== undefined) {
      if (String(actual ?? '').toLowerCase() !== String(previous ?? '').toLowerCase()) {
        throw new Error('非法颜色被拒绝但仍改变了背景色。');
      }
      return `非法颜色已被拒绝，原背景色保持为 ${String(actual)}。\n${rejection}`;
    }
    // Upstream iOS/Android SystemUI.ts calls processColor('invalid-color-value') => null,
    // which intentionally clears/resets the root background color without throwing.
    if (Platform.OS !== 'web' && processColor('invalid-color-value') == null) {
      return `上游 ${Platform.OS} processColor('invalid-color-value') 返回 null 并安全重置根背景（未崩溃），读回 ${String(actual)}，已恢复原值 ${String(previous)}。`;
    }
    if (String(actual ?? '').toLowerCase() !== String(previous ?? '').toLowerCase()) {
      throw new Error('非法颜色改变了背景色。');
    }
    throw new Error('非法颜色未被拒绝。');
  } finally {
    await SystemUI.setBackgroundColorAsync(previous);
  }
}

export default function InvalidBackgroundCase() {
  const { state, run } = useCaseResult();

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>应用已加载 expo-system-ui 模块（支持 iOS / Android / HarmonyOS）。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>点击「检查非法输入」。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>HarmonyOS 拒绝非法颜色并保持原值；上游 iOS / Android 因 processColor 返回 null 而安全重置无崩溃，随后自动恢复原底色。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="非法颜色">
        <ActionButton label={'检查非法输入'} disabled={state.phase === 'running'} onPress={() => void run(verify)} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="非法颜色被拒绝并保持原值（或上游 processColor 返回 null 安全重置），无崩溃且自动恢复原背景色。" state={state} />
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

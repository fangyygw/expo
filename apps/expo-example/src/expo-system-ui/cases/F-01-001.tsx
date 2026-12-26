import { CaseResult, useCaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, Panel } from '../../ui';
import * as SystemUI from 'expo-system-ui';

export async function verify() {
  const previous = await SystemUI.getBackgroundColorAsync();
  const steps: string[] = [`初始值: ${String(previous)}`];
  try {
    await SystemUI.setBackgroundColorAsync('#1F6FEB');
    const hexActual = await SystemUI.getBackgroundColorAsync();
    if (String(hexActual ?? '').toLowerCase() !== '#1f6feb') {
      throw new Error(`预期 #1f6feb（忽略大小写），实际 ${String(hexActual)}。`);
    }
    steps.push(`写入 #1F6FEB → 读回 ${String(hexActual)}`);

    await SystemUI.setBackgroundColorAsync('rgba(51, 102, 204, 0.5)');
    const alphaActual = await SystemUI.getBackgroundColorAsync();
    if (String(alphaActual ?? '').toLowerCase() !== '#3366cc') {
      throw new Error(`半透明色预期读回 #3366cc（忽略大小写），实际 ${String(alphaActual)}。`);
    }
    steps.push(`写入 rgba(51,102,204,0.5) → 读回 ${String(alphaActual)}`);

    return `${steps.join('\n')}\n已恢复原底色 ${String(previous)}。`;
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
          <Text style={styles.specText}>应用已加载 expo-system-ui 模块。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 点击「验证设置与读回」。\n2. 查看 Result 中的步骤日志，确认不透明色与半透明色均按规范化六位小写 hex 读回并自动恢复原底色。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>写入 #1F6FEB 读回 #1f6feb，写入 rgba(51,102,204,0.5) 读回 #3366cc，结束后恢复原值且 Result 自动判定 PASS。</Text>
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

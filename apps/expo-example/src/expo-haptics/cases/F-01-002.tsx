import { CaseResult, useCaseResult } from '@/src/registry';
import * as Haptics from 'expo-haptics';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, ActionRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { HAPTICS_MANUAL_CASES } from '../probe';

const EXPECTED_STYLES: readonly Haptics.ImpactFeedbackStyle[] = [
  Haptics.ImpactFeedbackStyle.Light,
  Haptics.ImpactFeedbackStyle.Medium,
  Haptics.ImpactFeedbackStyle.Heavy,
  Haptics.ImpactFeedbackStyle.Soft,
  Haptics.ImpactFeedbackStyle.Rigid,
];

function assertImpactEnum() {
  const values = Object.values(Haptics.ImpactFeedbackStyle);
  assertResult(values.length === 5, `ImpactFeedbackStyle 枚举数量应为 5，实际为 ${values.length}。`);
  for (const style of EXPECTED_STYLES) {
    assertResult(values.includes(style), `ImpactFeedbackStyle 缺少枚举值 ${style}。`);
  }
}

const impactCases = HAPTICS_MANUAL_CASES.filter(item => item.id.startsWith('impact-'));

export default function FeedbackCase() {
  const { state, run } = useCaseResult();

  async function triggerSingle(label: string, detail: string, invoke: () => Promise<void>) {
    assertImpactEnum();
    const started = Date.now();
    const ret = await invoke();
    const elapsedMs = Date.now() - started;
    assertResult(ret === undefined, `impactAsync 应返回 undefined，实际返回 ${String(ret)}。`);

    return [
      '1. 前置校验：ImpactFeedbackStyle 5 个枚举值完整',
      `2. 调用完成：「${label}」返回 undefined（耗时 ${elapsedMs}ms）`,
      `3. 体感核对：${detail}`,
    ].join('\n');
  }

  async function triggerAll() {
    assertImpactEnum();
    const logs: string[] = ['1. 前置校验：ImpactFeedbackStyle 5 个枚举值完整'];
    for (const [i, item] of impactCases.entries()) {
      if (i > 0) {
        await new Promise(resolve => setTimeout(resolve, 260));
      }
      const started = Date.now();
      const ret = await item.run();
      assertResult(ret === undefined, `${item.label} 返回值异常：${String(ret)}`);
      logs.push(`2.${i + 1} 「${item.label}」调用完成（${Date.now() - started}ms）`);
    }
    logs.push('3. 体感核对：确认 5 种样式依次触发且轻/中/重/柔和/刚性存在强度或质感区分。');
    return logs.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>使用带马达的真机（iOS / Android / HarmonyOS），并在系统设置中开启触感反馈与系统振动。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 手持设备，依次点击「轻度」「中度」「重度」「柔和」「刚性」以及「默认参数」，或点击「依次测试全部」。\n2. 确认每次点击后 Result 前置断言通过并进入「待人工审核」。\n3. 对比不同样式的振动强度与清脆程度差异。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            所有样式及无参默认调用均返回 undefined 且无报错；轻度/柔和偏轻，中度适中，重度更强，刚性更锐利。
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="冲击反馈">
        <ActionRow>
          {impactCases.map(item => (
            <ActionButton
              key={item.label}
              label={item.label}
              disabled={state.phase === 'running'}
              onPress={() => void run(() => triggerSingle(item.label, item.detail, item.run))}
            />
          ))}
          <ActionButton
            label="默认参数"
            disabled={state.phase === 'running'}
            onPress={() =>
              void run(() =>
                triggerSingle(
                  '默认参数 (Medium)',
                  '不传参数调用 impactAsync()，默认对应 Medium 中度冲击。',
                  () => Haptics.impactAsync()
                )
              )
            }
          />
          <ActionButton
            label="依次测试全部"
            disabled={state.phase === 'running'}
            onPress={() => void run(triggerAll)}
          />
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult
          expected="各冲击样式及默认调用均返回 undefined，且手持设备可感受到不同强度的碰撞触感。"
          state={state}
          manual
          ready={state.phase === 'success'}
        />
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

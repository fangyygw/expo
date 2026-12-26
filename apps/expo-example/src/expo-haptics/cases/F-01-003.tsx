import { CaseResult, useCaseResult } from '@/src/registry';
import * as Haptics from 'expo-haptics';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, ActionRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { HAPTICS_MANUAL_CASES } from '../probe';

const EXPECTED_TYPES: readonly Haptics.NotificationFeedbackType[] = [
  Haptics.NotificationFeedbackType.Success,
  Haptics.NotificationFeedbackType.Warning,
  Haptics.NotificationFeedbackType.Error,
];

function assertNotificationEnum() {
  const values = Object.values(Haptics.NotificationFeedbackType);
  assertResult(values.length === 3, `NotificationFeedbackType 枚举数量应为 3，实际为 ${values.length}。`);
  for (const type of EXPECTED_TYPES) {
    assertResult(values.includes(type), `NotificationFeedbackType 缺少枚举值 ${type}。`);
  }
}

const notificationCases = HAPTICS_MANUAL_CASES.filter(item => item.id.startsWith('notification-'));

export default function FeedbackCase() {
  const { state, run } = useCaseResult();

  async function triggerSingle(label: string, detail: string, invoke: () => Promise<void>) {
    assertNotificationEnum();
    const started = Date.now();
    const ret = await invoke();
    const elapsedMs = Date.now() - started;
    assertResult(ret === undefined, `notificationAsync 应返回 undefined，实际返回 ${String(ret)}。`);

    return [
      '1. 前置校验：NotificationFeedbackType 3 个枚举值完整',
      `2. 调用完成：「${label}」返回 undefined（耗时 ${elapsedMs}ms）`,
      `3. 体感核对：${detail}`,
    ].join('\n');
  }

  async function triggerAll() {
    assertNotificationEnum();
    const logs: string[] = ['1. 前置校验：NotificationFeedbackType 3 个枚举值完整'];
    for (const [i, item] of notificationCases.entries()) {
      if (i > 0) {
        await new Promise(resolve => setTimeout(resolve, 350));
      }
      const started = Date.now();
      const ret = await item.run();
      assertResult(ret === undefined, `${item.label} 返回值异常：${String(ret)}`);
      logs.push(`2.${i + 1} 「${item.label}」调用完成（${Date.now() - started}ms）`);
    }
    logs.push('3. 体感核对：确认成功、警告、错误三种通知振动依次触发且存在节奏/强度区分。');
    return logs.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>使用带马达的真机（iOS / Android / HarmonyOS），并在系统设置中开启触感反馈与通知振动。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 手持设备，分别点击「成功」「警告」「错误」「默认参数」，或点击「依次测试全部」。\n2. 确认每次点击后 Result 前置校验通过并进入「待人工审核」。\n3. 感受三种通知反馈的振动节奏与强度差异。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            三种通知样式及无参默认调用均返回 undefined 且无报错，手持设备能感受到通知类触感反馈。
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="通知反馈">
        <ActionRow>
          {notificationCases.map(item => (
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
                  '默认参数 (Success)',
                  '不传参数调用 notificationAsync()，默认对应 Success 成功通知。',
                  () => Haptics.notificationAsync()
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
          expected="三种通知样式及默认调用均返回 undefined，且手持设备感受到对应通知振动。"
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

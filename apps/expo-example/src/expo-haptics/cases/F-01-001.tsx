import { CaseResult, useCaseResult } from '@/src/registry';
import * as Haptics from 'expo-haptics';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, ActionRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { HAPTICS_MANUAL_CASES } from '../probe';

const selectionCase = HAPTICS_MANUAL_CASES.find(item => item.id === 'selection')!;

export default function FeedbackCase() {
  const { state, run } = useCaseResult();

  async function triggerSelection() {
    assertResult(typeof Haptics.selectionAsync === 'function', 'selectionAsync 未导出为函数。');
    const started = Date.now();
    const ret = await Haptics.selectionAsync();
    const elapsedMs = Date.now() - started;
    assertResult(ret === undefined, `selectionAsync 应返回 undefined，实际返回 ${String(ret)}。`);

    return [
      '1. 前置校验：selectionAsync 函数导出正常',
      `2. 调用完成：Haptics.selectionAsync() 返回 undefined（耗时 ${elapsedMs}ms）`,
      `3. 体感核对：${selectionCase.detail}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>使用带线性马达/振动器的真机，并在系统设置中开启触感反馈与系统振动。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 手持设备，点击下方「选择」按钮。\n2. 查看 Result 面板日志，确认接口前置校验通过且进入「待人工审核」。\n3. 感受手部是否收到一次短促、清脆的选择切换振动脉冲。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            selectionAsync() 正常 resolve 返回 undefined（无异常），且手持设备可感受到一次短促选择脉冲。
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="选择反馈">
        <ActionRow>
          <ActionButton
            label={selectionCase.label}
            disabled={state.phase === 'running'}
            onPress={() => void run(triggerSelection)}
          />
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult
          expected="selectionAsync() 返回 undefined 且手持设备感受到短促选择脉冲。"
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

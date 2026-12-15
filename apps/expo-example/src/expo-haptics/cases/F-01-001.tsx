import { CaseResult, useCaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, ActionRow, Panel } from '../../ui';
import { HAPTICS_MANUAL_CASES } from '../probe';

const actions = HAPTICS_MANUAL_CASES.filter(item => item.id === 'selection').map(item => ({
  label: item.label,
  run: async () => {
    await item.run();
    return `${item.label}调用完成。请根据设备实际触感确认。
${item.detail}`;
  },
}));

export default function FeedbackCase() {
  const { state, run } = useCaseResult();
  const caseActions = actions;

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>设备已开启触感反馈。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>点击「选择」，感受一次选择反馈。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>记录是否感受到短促脉冲。接口结果只记录调用是否完成。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="选择反馈">
        <ActionRow>
          {caseActions.map(action => (
            <ActionButton
              key={action.label}
              label={action.label}
              disabled={state.phase === 'running'}
              onPress={() => void run(action.run)}
            />
          ))}
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult expected="记录是否感受到短促脉冲。接口结果只记录调用是否完成。" state={state} manual ready={state.phase === 'success'} />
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

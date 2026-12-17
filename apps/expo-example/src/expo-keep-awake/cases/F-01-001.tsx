import { CaseConditionError, CaseResult, useCaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, ActionRow, Panel } from '../../ui';
import { isAvailableAsync } from 'expo-keep-awake';

export default function KeepAwakeAvailabilityCase() {
  const { state, run } = useCaseResult();
  const caseActions = [{ label: '查询可用性', run: async () => {
    if (!await isAvailableAsync()) throw new CaseConditionError('isAvailableAsync() → false，设备没有报告常亮能力。');
    return 'isAvailableAsync() → true';
  } }];

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>应用已加载 KeepAwake 模块。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>点击「查询可用性」。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>结果显示 isAvailableAsync() 返回 true。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="常亮能力">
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
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="结果显示 isAvailableAsync() 返回 true。" state={state} />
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
